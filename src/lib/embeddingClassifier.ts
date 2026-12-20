import { ALL_MBTI_CODES } from "@/data/mbtiProfiles";
import probeWeightsRaw from "@/data/embeddingProbeWeights.json";
import {
  axisToJungianScores,
  axisToProbabilities,
  buildEmotionalSnapshot,
  type AnalyzeEntryInput,
} from "@/lib/engine1";
import type {
  AxisScores,
  CognitiveFunction,
  MbtiCode,
  QuestionAnalysisSnapshot,
  SentenceAttribution,
  StylometricEngineResult,
} from "@/types/aimbti";

interface AxisProbeSpec {
  C: number;
  bias: number;
  scale: number;
  weights: number[];
}

interface ProbeWeightsFile {
  version: string;
  model: string;
  dim: number;
  normalizeL2: boolean;
  temperature: number;
  axes: Record<"ie" | "ns" | "tf" | "pj" | "emo", AxisProbeSpec>;
}

const PROBE = probeWeightsRaw as ProbeWeightsFile;

export const EXPECTED_EMBEDDING_MODEL = PROBE.model;
export const EXPECTED_EMBEDDING_DIM = PROBE.dim;

export interface EmbeddingClientConfig {
  apiBase: string;
  apiKey: string;
  model?: string;
  timeoutMs?: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function l2Normalize(vec: number[]): Float64Array | null {
  if (vec.length !== PROBE.dim) return null;
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const x = vec[i];
    if (!Number.isFinite(x)) return null;
    sumSq += x * x;
  }
  const norm = Math.sqrt(sumSq);
  if (norm < 1e-8) return null;
  const out = new Float64Array(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

/**
 * Pure dot-product inference of the calibrated 5-axis L2 linear probe
 * on a 1024-dim L2-normalized Qwen3-Embedding-8B vector.
 */
export function scoreEmbeddingVector(rawVec: number[]): {
  axis: AxisScores;
  emotionalScore: number;
} | null {
  const unit = PROBE.normalizeL2 ? l2Normalize(rawVec) : Float64Array.from(rawVec);
  if (!unit) return null;

  const evalAxis = (spec: AxisProbeSpec): number => {
    const w = spec.weights;
    let dot = spec.bias;
    for (let i = 0; i < w.length; i++) {
      dot += w[i] * unit[i];
    }
    return clamp(Math.tanh(spec.scale * dot), -0.92, 0.92);
  };

  return {
    axis: {
      ie: evalAxis(PROBE.axes.ie),
      ns: evalAxis(PROBE.axes.ns),
      tf: evalAxis(PROBE.axes.tf),
      pj: evalAxis(PROBE.axes.pj),
    },
    emotionalScore: evalAxis(PROBE.axes.emo),
  };
}

/**
 * Detects explicit Chinese/English negation density in a text so the hybrid mixer
 * can yield extra trust to the negation-aware lexical scope engine when a speaker
 * explicitly negates dense trait nouns (e.g. "不喜欢逻辑、效率、规则").
 */
const EXPLICIT_NEGATION_RE =
  /(?:一点也不|绝不|从不|并不|不是|没有什么|没那么|不喜欢|不认同|不看重|不在乎|讨厌|反感|排斥|拒绝|厌恶|受不了|从来不|算不上|rather than|don't like|dislike|hate)/gi;

function countExplicitNegations(text: string): number {
  return (text.match(EXPLICIT_NEGATION_RE) || []).length;
}

function blendAxisValue(
  embVal: number,
  lexVal: number,
  lexHits: number,
  hasStrongNegationConflict: boolean
): number {
  // When lexical engine detected strong opposite-sign explicit negation, give it safety-valve authority
  if (hasStrongNegationConflict) {
    return clamp(embVal * 0.35 + lexVal * 0.65, -0.92, 0.92);
  }
  // When denoised & echo-masked lexical engine has a strong, unambiguous opposite-sign signal
  // (e.g. "重要的人" + "开心" while causal last-token embedding latched onto concluding "价值"), balance both
  if (Math.abs(lexVal) >= 0.45 && Math.sign(lexVal) !== Math.sign(embVal)) {
    return clamp(embVal * 0.52 + lexVal * 0.48, -0.92, 0.92);
  }
  // When lexical engine has almost zero hits (implicit semantics), rely primarily on Qwen3 embeddings
  const wEmb = lexHits === 0 ? 0.92 : Math.abs(lexVal) < 0.08 ? 0.86 : 0.76;
  return clamp(embVal * wEmb + lexVal * (1 - wEmb), -0.92, 0.92);
}

function pickFunctionFromDelta(deltas: AxisScores): { fn: CognitiveFunction; tag: string } {
  const absMag =
    Math.abs(deltas.ie) + Math.abs(deltas.ns) + Math.abs(deltas.tf) + Math.abs(deltas.pj);
  if (absMag < 0.06) {
    return { fn: "Si", tag: "中性铺陈 / 语境过渡" };
  }
  const scores: Array<{ fn: CognitiveFunction; val: number; tag: string }> = [
    { fn: "Ti", val: deltas.tf * 0.72 - deltas.pj * 0.36 - deltas.ie * 0.18, tag: "内在逻辑拆解" },
    { fn: "Te", val: deltas.tf * 0.72 + deltas.pj * 0.45 + deltas.ie * 0.18, tag: "结构效率判断" },
    { fn: "Fi", val: -deltas.tf * 0.72 - deltas.pj * 0.36 - deltas.ie * 0.22, tag: "个体价值守望" },
    { fn: "Fe", val: -deltas.tf * 0.72 + deltas.pj * 0.42 + deltas.ie * 0.32, tag: "关系共情呼应" },
    { fn: "Ni", val: deltas.ns * 0.76 + deltas.pj * 0.42 - deltas.ie * 0.18, tag: "深层本质收束" },
    { fn: "Ne", val: deltas.ns * 0.76 - deltas.pj * 0.46 + deltas.ie * 0.18, tag: "多维发散联想" },
    { fn: "Si", val: -deltas.ns * 0.76 + deltas.pj * 0.42 - deltas.ie * 0.18, tag: "经验细节锚定" },
    { fn: "Se", val: -deltas.ns * 0.76 - deltas.pj * 0.42 + deltas.ie * 0.28, tag: "当下感官直觉" },
  ];
  scores.sort((a, b) => b.val - a.val);
  return { fn: scores[0].fn, tag: scores[0].tag };
}

function shannonEntropy(probs: Array<{ probability: number }>): number {
  let h = 0;
  for (const p of probs) {
    if (p.probability > 1e-9) h -= p.probability * Math.log(p.probability);
  }
  return h;
}

async function fetchBatchEmbeddings(
  texts: string[],
  cfg: EmbeddingClientConfig
): Promise<number[][] | null> {
  const model = (cfg.model ?? PROBE.model).trim();
  // Strict model alignment guard: linear head weights ONLY apply to the exact model they were trained on
  if (model !== PROBE.model || !cfg.apiBase || !cfg.apiKey || texts.length === 0) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), cfg.timeoutMs ?? 8000);
  try {
    const res = await fetch(`${cfg.apiBase.replace(/\/+$/, "")}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({ model, input: texts }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{ index: number; embedding?: number[] }>;
    };
    if (!Array.isArray(json.data) || json.data.length !== texts.length) {
      return null;
    }
    const sorted = [...json.data].sort((a, b) => a.index - b.index);
    const out: number[][] = [];
    for (const item of sorted) {
      if (!Array.isArray(item.embedding) || item.embedding.length !== PROBE.dim) {
        return null;
      }
      out.push(item.embedding);
    }
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Enhances local Engine 1 with the calibrated Qwen3-Embedding-8B Linear Probe in ONE batched call.
 * - Encodes all answers + up to 24 unique sentences in a single /v1/embeddings request.
 * - Combines dense semantic projection with negation-aware local stylometry.
 * - Upgrades sentence-level attribution from pure lexical ablation to hybrid semantic attribution.
 * - Returns null on any error/timeout/model mismatch so callers fall back cleanly to local Engine 1.
 */
export async function runEmbeddingEnhancedEngine1(
  entries: AnalyzeEntryInput[],
  baseEngine1: StylometricEngineResult,
  cfg: EmbeddingClientConfig
): Promise<StylometricEngineResult | null> {
  const t0 = Date.now();
  const validEntries = entries.filter((e) => e.answer.trim().length > 0);
  if (validEntries.length === 0 || baseEngine1.perQuestion.length !== validEntries.length) {
    return null;
  }

  // Deduplicate texts for ONE single batched embedding request (all answers + up to 24 key sentences)
  const textToIdx = new Map<string, number>();
  const batchTexts: string[] = [];
  const registerText = (raw: string): number => {
    const clipped = raw.trim().slice(0, 1200);
    const existing = textToIdx.get(clipped);
    if (existing !== undefined) return existing;
    const idx = batchTexts.length;
    batchTexts.push(clipped);
    textToIdx.set(clipped, idx);
    return idx;
  };

  const answerIndices = validEntries.map((e) => registerText(e.answer));

  // Collect sentence indices (cap total batch at 34 texts to keep latency < 2.8s)
  const MAX_BATCH = 34;
  const sentIndexMap = new Map<string, number>();
  for (const qSnap of baseEngine1.perQuestion) {
    for (const attr of qSnap.attributions) {
      if (batchTexts.length >= MAX_BATCH) break;
      if (attr.sentence.trim().length >= 8) {
        sentIndexMap.set(attr.id, registerText(attr.sentence));
      }
    }
  }

  const rawVectors = await fetchBatchEmbeddings(batchTexts, cfg);
  if (!rawVectors) return null;

  const scoredCache = rawVectors.map((v) => scoreEmbeddingVector(v));
  if (scoredCache.some((s) => s === null)) return null;

  // Compute length-weighted normalized centroid of all answer vectors for holistic corpus scoring
  const centroid = new Float64Array(PROBE.dim);
  let totalUnitW = 0;
  for (let i = 0; i < validEntries.length; i++) {
    const u = l2Normalize(rawVectors[answerIndices[i]]);
    if (!u) return null;
    const w = Math.log1p(Math.max(12, validEntries[i].answer.trim().length));
    for (let d = 0; d < PROBE.dim; d++) {
      centroid[d] += u[d] * w;
    }
    totalUnitW += w;
  }
  if (totalUnitW <= 0) return null;
  const corpusEmbScore = scoreEmbeddingVector(Array.from(centroid));
  if (!corpusEmbScore) return null;

  // Per-question hybrid fusion (Qwen3 Linear Probe + Causal Last-Token Debiasing + Denoised LexiStat)
  const maxEntropy = Math.log(16);
  const perQBlended = baseEngine1.perQuestion.map((qSnap, idx) => {
    const rawWholeEmb = scoredCache[answerIndices[idx]]!;
    // Causal decoder embeddings (Qwen3-Embedding-8B) can over-weight the final few tokens of a paragraph.
    // Mixing 65% whole-answer vector with 35% length-weighted sentence-mean vector preserves middle-clause intent.
    const sentEmbs: Array<{ score: NonNullable<(typeof scoredCache)[number]>; w: number }> = [];
    for (const attr of qSnap.attributions) {
      const sIdx = sentIndexMap.get(attr.id);
      if (sIdx !== undefined && scoredCache[sIdx]) {
        sentEmbs.push({
          score: scoredCache[sIdx]!,
          w: Math.log1p(Math.max(6, attr.sentence.trim().length)),
        });
      }
    }
    let emb = rawWholeEmb;
    if (sentEmbs.length >= 2) {
      const sSumW = sentEmbs.reduce((acc, x) => acc + x.w, 0) || 1;
      const meanAxis: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
      let meanEmo = 0;
      for (const item of sentEmbs) {
        const nw = item.w / sSumW;
        meanAxis.ie += item.score.axis.ie * nw;
        meanAxis.ns += item.score.axis.ns * nw;
        meanAxis.tf += item.score.axis.tf * nw;
        meanAxis.pj += item.score.axis.pj * nw;
        meanEmo += item.score.emotionalScore * nw;
      }
      emb = {
        axis: {
          ie: clamp(rawWholeEmb.axis.ie * 0.65 + meanAxis.ie * 0.35, -0.92, 0.92),
          ns: clamp(rawWholeEmb.axis.ns * 0.65 + meanAxis.ns * 0.35, -0.92, 0.92),
          tf: clamp(rawWholeEmb.axis.tf * 0.65 + meanAxis.tf * 0.35, -0.92, 0.92),
          pj: clamp(rawWholeEmb.axis.pj * 0.65 + meanAxis.pj * 0.35, -0.92, 0.92),
        },
        emotionalScore: clamp(rawWholeEmb.emotionalScore * 0.65 + meanEmo * 0.35, -0.92, 0.92),
      };
    }

    const negCount = countExplicitNegations(qSnap.answer);
    const lexHits = baseEngine1.lexicalHitCount ?? 0;

    const blendOne = (axKey: keyof AxisScores): number => {
      const eVal = emb.axis[axKey];
      const lVal = qSnap.axisScores[axKey];
      const negConflict =
        negCount > 0 && Math.abs(lVal) > 0.25 && Math.sign(lVal) !== Math.sign(eVal);
      return blendAxisValue(eVal, lVal, lexHits, negConflict);
    };

    const axis: AxisScores = {
      ie: blendOne("ie"),
      ns: blendOne("ns"),
      tf: blendOne("tf"),
      pj: blendOne("pj"),
    };
    const probs = axisToProbabilities(axis, 0.62);
    const entropy = shannonEntropy(probs);
    return { qSnap, emb, axis, probs, entropy };
  });

  // Length + low-entropy fusion across questions
  const rawWeights = perQBlended.map(({ qSnap, entropy }) => {
    const lenFactor = Math.log1p(Math.max(10, qSnap.charCount));
    const confFactor = 1 - 0.5 * clamp(entropy / maxEntropy, 0, 1);
    return lenFactor * confFactor;
  });
  const sumW = rawWeights.reduce((a, b) => a + b, 0) || 1;
  const normWeights = rawWeights.map((w) => w / sumW);

  const weightedAxis: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  let weightedEmo = 0;
  perQBlended.forEach(({ axis, emb }, idx) => {
    const w = normWeights[idx];
    weightedAxis.ie += axis.ie * w;
    weightedAxis.ns += axis.ns * w;
    weightedAxis.tf += axis.tf * w;
    weightedAxis.pj += axis.pj * w;
    weightedEmo += emb.emotionalScore * w;
  });

  // Blend holistic corpus centroid + per-question weighted average, with global negation guard
  const fullText = validEntries.map((e) => e.answer).join("\n");
  const totalNegCount = countExplicitNegations(fullText);
  const totalLexHits = baseEngine1.lexicalHitCount ?? 0;

  const finalizeAxis = (k: keyof AxisScores): number => {
    const lexVal = baseEngine1.axisScores[k];
    const corpusRaw = corpusEmbScore.axis[k];
    const corpusNegConflict =
      totalNegCount > 0 && Math.abs(lexVal) > 0.25 && Math.sign(lexVal) !== Math.sign(corpusRaw);
    const corpusSafe = blendAxisValue(corpusRaw, lexVal, totalLexHits, corpusNegConflict);
    return clamp(weightedAxis[k] * 0.68 + corpusSafe * 0.32, -0.94, 0.94);
  };

  const fusedAxis: AxisScores = {
    ie: finalizeAxis("ie"),
    ns: finalizeAxis("ns"),
    tf: finalizeAxis("tf"),
    pj: finalizeAxis("pj"),
  };

  // Multi-question Spearman-Brown calibrated temperature:
  // Single short snippet uses OOF calibrated T (~0.82), 5-Q tightens to ~0.58, 10-Q to ~0.48
  const nQ = validEntries.length;
  const maxAxisMag = Math.max(
    Math.abs(fusedAxis.ie),
    Math.abs(fusedAxis.ns),
    Math.abs(fusedAxis.tf),
    Math.abs(fusedAxis.pj)
  );
  const signalWeak = maxAxisMag < 0.12 && totalLexHits < 2;
  const calibratedTemp = signalWeak
    ? 0.92
    : nQ >= 8
      ? 0.48
      : nQ >= 4
        ? 0.56
        : clamp(PROBE.temperature * 0.85, 0.64, 0.84);

  const probabilities = axisToProbabilities(fusedAxis, calibratedTemp);
  const top3 = probabilities.slice(0, 3);
  const finalTopMbti = top3[0].mbti;
  const jungianScores = axisToJungianScores(fusedAxis, probabilities);

  // Blend decoupled emotional sensitivity (Qwen3 AUC=0.897 + negation-aware local emo)
  const localEmo = baseEngine1.emotionalSensitivity?.score ?? 0;
  const embEmo = weightedEmo * 0.65 + corpusEmbScore.emotionalScore * 0.35;
  const emoNegConflict =
    totalNegCount > 0 && Math.abs(localEmo) > 0.25 && Math.sign(localEmo) !== Math.sign(embEmo);
  const finalEmo = emoNegConflict ? embEmo * 0.35 + localEmo * 0.65 : embEmo * 0.78 + localEmo * 0.22;
  const emotionalSensitivity = buildEmotionalSnapshot(finalEmo);

  // Upgrade per-sentence attributions with true semantic vectors!
  const perQuestion: QuestionAnalysisSnapshot[] = perQBlended.map(
    ({ qSnap, axis, probs, entropy }, idx) => {
      const neutralProb = 1 / 16;
      const upgradedAttrs: SentenceAttribution[] = qSnap.attributions.map((attr) => {
        const sVecIdx = sentIndexMap.get(attr.id);
        if (sVecIdx === undefined) return attr;
        const sEmb = scoredCache[sVecIdx]!;
        const sNeg = countExplicitNegations(attr.sentence);

        // Combine semantic vector signal (65%) with fixed-scale LOSO delta (35%)
        const blendDelta = (k: keyof AxisScores): number => {
          const eV = sEmb.axis[k];
          const lV = attr.axisDeltas[k];
          if (sNeg > 0 && Math.abs(lV) > 0.2 && Math.sign(lV) !== Math.sign(eV)) {
            return clamp(eV * 0.3 + lV * 0.7, -0.9, 0.9);
          }
          // Damp small noisy embedding swings on very neutral sentences
          const dampedE = Math.abs(eV) < 0.14 ? eV * 0.35 : eV * 0.75;
          return clamp(dampedE * 0.68 + lV * 0.32, -0.9, 0.9);
        };

        const dAxis: AxisScores = {
          ie: blendDelta("ie"),
          ns: blendDelta("ns"),
          tf: blendDelta("tf"),
          pj: blendDelta("pj"),
        };
        const absMag =
          Math.abs(dAxis.ie) + Math.abs(dAxis.ns) + Math.abs(dAxis.tf) + Math.abs(dAxis.pj);

        const sProbs = axisToProbabilities(dAxis, 0.74);
        const mbtiWeights = ALL_MBTI_CODES.map((code) => ({
          mbti: code,
          weight: Number(
            ((sProbs.find((p) => p.mbti === code)?.probability ?? neutralProb) - neutralProb).toFixed(
              4
            )
          ),
        })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

        const top1Weight = mbtiWeights.find((w) => w.mbti === finalTopMbti)?.weight ?? 0;
        const topPos = [...mbtiWeights].sort((a, b) => b.weight - a.weight)[0];
        const { fn, tag } = pickFunctionFromDelta(dAxis);
        const isNeutral = absMag < 0.16;

        return {
          ...attr,
          axisDeltas: dAxis,
          mbtiWeights: mbtiWeights.slice(0, 8),
          dominantFunction: fn,
          dominantMbti: isNeutral ? finalTopMbti : (topPos?.mbti ?? finalTopMbti),
          polarityTowardTop1: isNeutral
            ? "neutral"
            : top1Weight > 0.008
              ? "support"
              : top1Weight < -0.008
                ? "oppose"
                : "neutral",
          rationaleTag: isNeutral ? "中性铺陈 / 语境过渡" : tag,
          strength: Number(clamp(isNeutral ? 0.08 : absMag / 1.4, 0.08, 1).toFixed(3)),
        };
      });

      // Normalize sentence strengths within this question so heatmap contrast stays legible
      const maxStr = Math.max(0.25, ...upgradedAttrs.map((a) => a.strength));
      const normalizedAttrs = upgradedAttrs.map((a) => ({
        ...a,
        strength:
          a.polarityTowardTop1 === "neutral" && a.rationaleTag.includes("中性")
            ? 0.08
            : Number(clamp(a.strength / maxStr, 0.14, 1).toFixed(3)),
      }));

      return {
        ...qSnap,
        entropy: Number(entropy.toFixed(3)),
        weightInFusion: Number(normWeights[idx].toFixed(4)),
        topMbti: probs[0].mbti,
        topProbability: probs[0].probability,
        probabilities: probs,
        axisScores: axis,
        attributions: normalizedAttrs,
      };
    }
  );

  const embLatency = Math.max(1, Date.now() - t0);

  return {
    ...baseEngine1,
    engineName: `LexiEmbed (${PROBE.model} Probe v3) + LexiStat v2`,
    latencyMs: baseEngine1.latencyMs + embLatency,
    axisScores: fusedAxis,
    probabilities,
    top3,
    jungianScores,
    perQuestion,
    signalWeak,
    emotionalSensitivity,
    vectorEnhanced: true,
    embeddingModel: PROBE.model,
    embeddingLatencyMs: embLatency,
  };
}
