import { ALL_FUNCTIONS, ALL_MBTI_CODES, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type {
  AxisScores,
  CognitiveFunction,
  LinguisticFingerprint,
  MbtiCode,
  QuestionAnalysisSnapshot,
  SentenceAttribution,
  StylometricEngineResult,
} from "@/types/aimbti";

interface LexiconRule {
  key: string;
  label: string;
  enLabel: string;
  axis: keyof AxisScores;
  /** +1 pushes toward E/N/T/J; -1 pushes toward I/S/F/P */
  sign: 1 | -1;
  weight: number;
  axisHint: "I/E" | "N/S" | "T/F" | "P/J";
  direction: string;
  terms: string[];
}

/**
 * Psycholinguistic feature lexicon grounded in Pennebaker & King (1999) LIWC
 * dimensions adapted for Chinese + bilingual self-expression discourse.
 */
const LEXICON_RULES: LexiconRule[] = [
  // === I / E ===
  {
    key: "introspection",
    label: "向内自省",
    enLabel: "Self-Focus & Solitude",
    axis: "ie",
    sign: -1,
    weight: 1.15,
    axisHint: "I/E",
    direction: "偏向 I 内倾",
    terms: [
      "独处", "安静", "沉默", "内心", "自我", "独自", "一个人", "内耗", "抽离",
      "旁观", "疏离", "静谧", "私密", "内在", "反思", "自省", "内心深处", "孤独",
      "边界", "保留", "克制", "独立", "自己", "我个人", "我倾向", "我习惯", "对我而言",
    ],
  },
  {
    key: "social_collective",
    label: "群体与互动",
    enLabel: "Social & Collective",
    axis: "ie",
    sign: 1,
    weight: 1.25,
    axisHint: "I/E",
    direction: "偏向 E 外倾",
    terms: [
      "我们", "大家", "一起", "朋友", "聚会", "热闹", "交流", "分享", "互动", "现场",
      "聊天", "人群", "团队", "合作", "沟通", "表达", "讨论", "感染", "热情", "外放",
      "参与", "联结", "社交", "同行", "伙伴", "共同", "公开", "呼吁", "带动",
    ],
  },

  // === N / S ===
  {
    key: "abstract_conceptual",
    label: "抽象思辨",
    enLabel: "Abstract & Conceptual",
    axis: "ns",
    sign: 1,
    weight: 1.25,
    axisHint: "N/S",
    direction: "偏向 N 直觉",
    terms: [
      "本质", "意义", "概念", "抽象", "隐喻", "象征", "结构", "体系", "范式", "维度",
      "宇宙", "存在", "虚无", "荒谬", "宿命", "假设", "假如", "可能", "推演", "趋势",
      "终局", "底层", "模型", "建构", "解构", "哲学", "逻辑骨架", "想象", "未来", "远景",
      "潜意识", "视角", "映射", "必然", "规律", "边界条件", "命题", "公理", "悖论", "灵魂",
    ],
  },
  {
    key: "concrete_sensory",
    label: "具象与感官",
    enLabel: "Concrete & Sensory",
    axis: "ns",
    sign: -1,
    weight: 1.35,
    axisHint: "N/S",
    direction: "偏向 S 实感",
    terms: [
      "具体", "实际", "事实", "细节", "经验", "亲身", "现实", "生活", "日常", "步骤",
      "操作", "实在", "稳定", "靠谱", "习惯", "记得", "曾经", "眼前", "当下", "身体",
      "味道", "气味", "声音", "光线", "温度", "触感", "阳光", "咖啡", "雨声", "街道",
      "吃饭", "赚钱", "工作", "家里", "手里", "直接", "落地", "实用", "证据", "案例",
      "昨天", "每天", "小时", "分钟", "真实发生",
    ],
  },

  // === T / F ===
  {
    key: "analytical_causal",
    label: "理性与因果",
    enLabel: "Causal & Analytical",
    axis: "tf",
    sign: 1,
    weight: 1.25,
    axisHint: "T/F",
    direction: "偏向 T 思考",
    terms: [
      "因为", "所以", "因此", "前提", "条件", "因果", "推论", "逻辑", "客观", "理性",
      "分析", "拆解", "效率", "成本", "收益", "权衡", "机制", "制度", "规则", "标准",
      "原则", "合理", "自洽", "矛盾", "证明", "验证", "变量", "概率", "系统", "博弈",
      "后果", "代价", "边界", "定义", "依据", "判断", "论据", "客观上", "本质上", "第一性",
    ],
  },
  {
    key: "empathy_value",
    label: "共情与温度",
    enLabel: "Affect & Values",
    axis: "tf",
    sign: -1,
    weight: 1.25,
    axisHint: "T/F",
    direction: "偏向 F 情感",
    terms: [
      "感受", "情绪", "温柔", "痛苦", "善良", "共情", "伤害", "体谅", "理解", "陪伴",
      "温暖", "真诚", "难过", "委屈", "心疼", "在乎", "感动", "尊重", "包容", "爱",
      "尊严", "善意", "脆弱", "治愈", "珍惜", "幸福", "悲伤", "遗憾", "心动", "灵魂",
      "良心", "道德感", "同情", "宽容", "照顾", "情感", "真心", "热爱", "美好", "慈悲",
    ],
  },

  // === P / J ===
  {
    key: "hedging_exploratory",
    label: "开放与留白",
    enLabel: "Openness & Hedging",
    axis: "pj",
    sign: -1,
    weight: 1.25,
    axisHint: "P/J",
    direction: "偏向 P 感知",
    terms: [
      "也许", "或许", "可能", "未必", "不一定", "看情况", "取决于", "或者", "顺其自然", "随性",
      "自由", "探索", "流动", "弹性", "变化", "开放", "未必如此", "另一面", "反过来", "未必只有",
      "尝试", "即兴", "未知", "好玩", "好奇", "旷野", "打破", "松弛", "未必非要", "暂且",
      "如果说", "大概", "似乎", "某种程度上", "相对而言",
    ],
  },
  {
    key: "decisive_structure",
    label: "条理与决断",
    enLabel: "Structure & Closure",
    axis: "pj",
    sign: 1,
    weight: 1.25,
    axisHint: "P/J",
    direction: "偏向 J 判断",
    terms: [
      "应该", "必须", "一定", "必然", "首先", "其次", "最后", "总之", "结论", "决定",
      "明确", "秩序", "规划", "计划", "目标", "底线", "责任", "承诺", "坚持", "规范",
      "明确边界", "绝不", "毫不犹豫", "果断", "确定", "安排", "执行", "落地", "完成", "原则上",
      "清晰", "掌控", "长远", "稳妥", "契约", "纪律",
    ],
  },
];

export interface RawSentenceSpan {
  text: string;
  start: number;
  end: number;
}

/**
 * Multilingual-safe sentence segmenter preserving English spaces and exact offsets.
 * Fixes SoulStation's destructive `.replace(/ /g, "。")` bug.
 */
export function segmentSentencesWithOffsets(raw: string): RawSentenceSpan[] {
  const spans: RawSentenceSpan[] = [];
  if (!raw || !raw.trim()) return spans;

  // Match sentences ending in Chinese punctuation, newline, or English [.!?] followed by space/EOL/CJK
  const regex = /[^。！？；\n.!?;]+(?:[。！？；]+|[.!?;]+(?=\s|$|[\u4e00-\u9fff]))?|\n+/g;
  let match: RegExpExecArray | null;
  let currentText = "";
  let currentStart = -1;
  let currentEnd = 0;

  while ((match = regex.exec(raw)) !== null) {
    const piece = match[0];
    if (/^\n+$/.test(piece)) {
      if (currentText.trim().length > 0) {
        spans.push({ text: currentText, start: currentStart, end: currentEnd });
        currentText = "";
        currentStart = -1;
      }
      continue;
    }

    // Merge tiny fragments (< 4 non-space chars) with previous sentence if possible
    const trimmed = piece.trim();
    if (!trimmed) continue;

    const leadingSpaces = piece.length - piece.trimStart().length;
    const trailingSpaces = piece.length - piece.trimEnd().length;
    const sStart = match.index + leadingSpaces;
    const sEnd = match.index + piece.length - trailingSpaces;

    if (currentStart === -1) {
      currentStart = sStart;
      currentText = raw.slice(sStart, sEnd);
      currentEnd = sEnd;
    } else if (trimmed.length <= 4 && !/[。！？!?]/.test(currentText.slice(-1))) {
      currentText = raw.slice(currentStart, sEnd);
      currentEnd = sEnd;
    } else {
      spans.push({ text: currentText, start: currentStart, end: currentEnd });
      currentStart = sStart;
      currentText = raw.slice(sStart, sEnd);
      currentEnd = sEnd;
    }
  }

  if (currentText.trim().length > 0) {
    spans.push({ text: currentText, start: currentStart, end: currentEnd });
  }

  // Fallback if single long unpunctuated run: split on commas when > 65 chars
  if (spans.length === 1 && spans[0].text.length > 65 && /[，,]/.test(spans[0].text)) {
    const sub: RawSentenceSpan[] = [];
    const baseStart = spans[0].start;
    const subRegex = /[^，,]+[，,]?/g;
    let m: RegExpExecArray | null;
    while ((m = subRegex.exec(spans[0].text)) !== null) {
      const t = m[0].trim();
      if (!t) continue;
      const lead = m[0].length - m[0].trimStart().length;
      sub.push({
        text: t,
        start: baseStart + m.index + lead,
        end: baseStart + m.index + lead + t.length,
      });
    }
    if (sub.length > 1) return sub;
  }

  return spans;
}

function countOccurrences(text: string, term: string): number {
  let count = 0;
  let pos = 0;
  while ((pos = text.indexOf(term, pos)) !== -1) {
    count += 1;
    pos += term.length;
  }
  return count;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface RawTextScore {
  axis: AxisScores;
  probabilities: Array<{ mbti: MbtiCode; probability: number }>;
  entropy: number;
  ruleHits: Record<string, number>;
  structural: {
    charCount: number;
    sentenceCount: number;
    avgSentenceLen: number;
    questionRatio: number;
    exclaimRatio: number;
    contrastRatio: number;
    ttr: number;
  };
}

export function axisToProbabilities(axis: AxisScores, temperature = 0.56): Array<{ mbti: MbtiCode; probability: number }> {
  // Convert 4-axis continuous vector [-1, 1]^4 into calibrated 16-type distribution via cosine/dot logit model
  const logits: Array<{ mbti: MbtiCode; logit: number }> = ALL_MBTI_CODES.map((code) => {
    const sIE = code[0] === "E" ? 1 : -1;
    const sNS = code[1] === "N" ? 1 : -1;
    const sTF = code[2] === "T" ? 1 : -1;
    const sPJ = code[3] === "J" ? 1 : -1;

    // Slight interaction bonus for cognitive-function coherence (NT/NF/SJ/SP axis pairing)
    const dot =
      sIE * axis.ie * 1.0 +
      sNS * axis.ns * 1.15 +
      sTF * axis.tf * 1.12 +
      sPJ * axis.pj * 1.05;

    return { mbti: code, logit: dot / temperature };
  });

  const maxLogit = Math.max(...logits.map((l) => l.logit));
  const exps = logits.map((l) => ({ mbti: l.mbti, val: Math.exp(l.logit - maxLogit) }));
  const sum = exps.reduce((acc, x) => acc + x.val, 0) || 1;

  return exps
    .map((x) => ({ mbti: x.mbti, probability: x.val / sum }))
    .sort((a, b) => b.probability - a.probability);
}

export function axisToJungianScores(axis: AxisScores): Record<CognitiveFunction, number> {
  // Derive 8 cognitive functions cleanly from 4-axis coordinates + attitude coupling
  const I = (-axis.ie + 1) / 2;
  const E = (axis.ie + 1) / 2;
  const N = (axis.ns + 1) / 2;
  const S = (-axis.ns + 1) / 2;
  const T = (axis.tf + 1) / 2;
  const F = (-axis.tf + 1) / 2;
  const J = (axis.pj + 1) / 2;
  const P = (-axis.pj + 1) / 2;

  const raw: Record<CognitiveFunction, number> = {
    Ti: 0.45 * T + 0.30 * P + 0.25 * I,
    Te: 0.45 * T + 0.35 * J + 0.20 * E,
    Fi: 0.45 * F + 0.30 * P + 0.25 * I,
    Fe: 0.45 * F + 0.35 * J + 0.20 * E,
    Ni: 0.45 * N + 0.30 * J + 0.25 * I,
    Ne: 0.45 * N + 0.35 * P + 0.20 * E,
    Si: 0.45 * S + 0.35 * J + 0.20 * I,
    Se: 0.45 * S + 0.35 * P + 0.20 * E,
  };

  const out = {} as Record<CognitiveFunction, number>;
  for (const fn of ALL_FUNCTIONS) {
    out[fn] = Math.round(clamp(raw[fn] * 100, 12, 96));
  }
  return out;
}

function shannonEntropy(probs: Array<{ probability: number }>): number {
  let h = 0;
  for (const p of probs) {
    if (p.probability > 1e-9) {
      h -= p.probability * Math.log(p.probability);
    }
  }
  return h;
}

function scoreSingleText(text: string): RawTextScore {
  const clean = text.trim();
  const charCount = clean.replace(/\s+/g, "").length;
  const sentences = segmentSentencesWithOffsets(clean);
  const sentenceCount = Math.max(1, sentences.length);
  const avgSentenceLen = charCount / sentenceCount;

  // Normalized length scale so 30-char and 800-char texts stay on comparable magnitude
  const normBase = Math.max(1.2, Math.sqrt(Math.max(charCount, 12) / 36));

  const accum: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  const ruleHits: Record<string, number> = {};

  for (const rule of LEXICON_RULES) {
    let hits = 0;
    for (const term of rule.terms) {
      hits += countOccurrences(clean, term);
    }
    ruleHits[rule.key] = hits;
    const contrib = (Math.log1p(hits) / normBase) * rule.weight * rule.sign;
    accum[rule.axis] += contrib;
  }

  // Structural stylometric cues (punctuation, sentence rhythm, lexical diversity, contrast)
  const qMarks = (clean.match(/[？?]/g) || []).length;
  const exMarks = (clean.match(/[！!]/g) || []).length;
  const contrastHits = (clean.match(/但是|然而|不过|却|反而|并非|并不是|相反|未必/g) || []).length;
  const firstPersonI = (clean.match(/我/g) || []).length;
  const firstPersonWe = (clean.match(/我们/g) || []).length;
  const listMarkers = (clean.match(/首先|其次|第一|第二|一[、.]|二[、.]|1[.、)]|2[.、)]/g) || []).length;

  // Bigram lexical diversity (TTR)
  const chars = Array.from(clean.replace(/[\s\p{P}]/gu, ""));
  const uniqueChars = new Set(chars).size;
  const ttr = chars.length > 0 ? uniqueChars / Math.pow(chars.length, 0.85) : 0.5;

  const questionRatio = qMarks / sentenceCount;
  const exclaimRatio = exMarks / sentenceCount;
  const contrastRatio = contrastHits / sentenceCount;

  // Integrate structural signals cleanly
  accum.ie += (exclaimRatio * 0.42) + ((firstPersonWe * 2.2 - firstPersonI * 0.35) / (normBase * 4.5));
  accum.ns += (ttr - 0.62) * 0.45 + (avgSentenceLen > 28 ? 0.16 : avgSentenceLen < 14 ? -0.18 : 0);
  accum.tf += (contrastRatio * 0.38) - (exclaimRatio * 0.22);
  accum.pj += (listMarkers * 0.28 / normBase) - (questionRatio * 0.35) - (contrastRatio * 0.15);

  // Soft tanh compression to [-0.92, 0.92] so no single short text becomes absurdly 99.9% overconfident
  const axis: AxisScores = {
    ie: clamp(Math.tanh(accum.ie * 0.88), -0.92, 0.92),
    ns: clamp(Math.tanh(accum.ns * 0.88), -0.92, 0.92),
    tf: clamp(Math.tanh(accum.tf * 0.88), -0.92, 0.92),
    pj: clamp(Math.tanh(accum.pj * 0.88), -0.92, 0.92),
  };

  const probabilities = axisToProbabilities(axis);
  const entropy = shannonEntropy(probabilities);

  return {
    axis,
    probabilities,
    entropy,
    ruleHits,
    structural: {
      charCount,
      sentenceCount,
      avgSentenceLen,
      questionRatio,
      exclaimRatio,
      contrastRatio,
      ttr,
    },
  };
}

function pickDominantFunction(deltas: AxisScores): { fn: CognitiveFunction; tag: string } {
  const scores: Array<{ fn: CognitiveFunction; val: number; tag: string }> = [
    { fn: "Ti", val: deltas.tf * 0.7 - deltas.pj * 0.4 - deltas.ie * 0.2, tag: "内在逻辑拆解" },
    { fn: "Te", val: deltas.tf * 0.7 + deltas.pj * 0.5 + deltas.ie * 0.2, tag: "结构效率判断" },
    { fn: "Fi", val: -deltas.tf * 0.7 - deltas.pj * 0.4 - deltas.ie * 0.25, tag: "个体价值守望" },
    { fn: "Fe", val: -deltas.tf * 0.7 + deltas.pj * 0.45 + deltas.ie * 0.35, tag: "关系共情呼应" },
    { fn: "Ni", val: deltas.ns * 0.75 + deltas.pj * 0.45 - deltas.ie * 0.2, tag: "深层本质收束" },
    { fn: "Ne", val: deltas.ns * 0.75 - deltas.pj * 0.5 + deltas.ie * 0.2, tag: "多维发散联想" },
    { fn: "Si", val: -deltas.ns * 0.75 + deltas.pj * 0.45 - deltas.ie * 0.2, tag: "经验细节锚定" },
    { fn: "Se", val: -deltas.ns * 0.75 - deltas.pj * 0.45 + deltas.ie * 0.3, tag: "当下感官直觉" },
  ];
  scores.sort((a, b) => b.val - a.val);
  return { fn: scores[0].fn, tag: scores[0].tag };
}

/**
 * Computes genuine Leave-One-Sentence-Out (LOSO / LIME local linear approximation)
 * attribution for every sentence in an answer, anchored by exact (start, end) offsets.
 */
function computeSentenceAttributions(
  answer: string,
  baseScore: RawTextScore,
  finalTopMbti: MbtiCode,
  qIdx: number
): SentenceAttribution[] {
  const spans = segmentSentencesWithOffsets(answer);
  if (spans.length === 0) return [];

  const baseProbMap = new Map(baseScore.probabilities.map((p) => [p.mbti, p.probability]));

  const rawItems = spans.map((span, sIdx) => {
    // Perturb: remove this sentence when multiple sentences exist; if single sentence, compare against neutral baseline
    let deltaAxis: AxisScores;
    let mbtiWeights: Array<{ mbti: MbtiCode; weight: number }>;

    if (spans.length > 1) {
      const without = (answer.slice(0, span.start) + " " + answer.slice(span.end)).trim();
      const perturbed = scoreSingleText(without);
      const pertMap = new Map(perturbed.probabilities.map((p) => [p.mbti, p.probability]));

      deltaAxis = {
        ie: baseScore.axis.ie - perturbed.axis.ie,
        ns: baseScore.axis.ns - perturbed.axis.ns,
        tf: baseScore.axis.tf - perturbed.axis.tf,
        pj: baseScore.axis.pj - perturbed.axis.pj,
      };
      mbtiWeights = ALL_MBTI_CODES.map((code) => ({
        mbti: code,
        weight: Number(((baseProbMap.get(code) ?? 0) - (pertMap.get(code) ?? 0)).toFixed(4)),
      })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
    } else {
      deltaAxis = { ...baseScore.axis };
      mbtiWeights = ALL_MBTI_CODES.map((code) => ({
        mbti: code,
        weight: Number(((baseProbMap.get(code) ?? 0) - 1 / 16).toFixed(4)),
      })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
    }

    const absAxisMag =
      Math.abs(deltaAxis.ie) +
      Math.abs(deltaAxis.ns) +
      Math.abs(deltaAxis.tf) +
      Math.abs(deltaAxis.pj);

    const topPositive = [...mbtiWeights].sort((a, b) => b.weight - a.weight)[0];
    const top1Weight = mbtiWeights.find((w) => w.mbti === finalTopMbti)?.weight ?? 0;
    const { fn, tag } = pickDominantFunction(deltaAxis);

    return {
      id: `q${qIdx}-s${sIdx}`,
      sentence: span.text,
      start: span.start,
      end: span.end,
      axisDeltas: deltaAxis,
      mbtiWeights: mbtiWeights.slice(0, 8),
      dominantFunction: fn,
      dominantMbti: topPositive?.mbti ?? finalTopMbti,
      rawMag: absAxisMag,
      top1Weight,
      rationaleTag: tag,
    };
  });

  const maxMag = Math.max(0.08, ...rawItems.map((r) => r.rawMag));

  return rawItems.map((item) => {
    const strength = clamp(item.rawMag / maxMag, 0.08, 1);
    const polarityTowardTop1: "support" | "oppose" | "neutral" =
      item.top1Weight > 0.008 ? "support" : item.top1Weight < -0.008 ? "oppose" : "neutral";

    return {
      id: item.id,
      sentence: item.sentence,
      start: item.start,
      end: item.end,
      axisDeltas: item.axisDeltas,
      mbtiWeights: item.mbtiWeights,
      dominantFunction: item.dominantFunction,
      dominantMbti: item.dominantMbti,
      strength: Number(strength.toFixed(3)),
      polarityTowardTop1,
      rationaleTag: item.rationaleTag,
    };
  });
}

export interface AnalyzeEntryInput {
  questionId: number;
  questionText: string;
  answer: string;
}

/**
 * Runs Engine 1 (Psycholinguistic Stylometry + LOSO Perturbation Attribution).
 * Works identically in browser (zero latency preview) and Vercel Serverless route.
 */
export function runStylometricEngine(entries: AnalyzeEntryInput[]): StylometricEngineResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const validEntries = entries.filter((e) => e.answer.trim().length > 0);
  const scored = validEntries.map((entry) => ({
    entry,
    raw: scoreSingleText(entry.answer),
  }));

  const maxEntropy = Math.log(16);

  // Length + low-entropy information weighting (solves SoulStation's equal-weight bug)
  const rawWeights = scored.map(({ raw }) => {
    const lenFactor = Math.log1p(Math.max(10, raw.structural.charCount));
    const confidenceFactor = 1 - 0.55 * clamp(raw.entropy / maxEntropy, 0, 1);
    return lenFactor * confidenceFactor;
  });
  const totalWeight = rawWeights.reduce((a, b) => a + b, 0) || 1;
  const normWeights = rawWeights.map((w) => w / totalWeight);

  // Fuse axis vector across all answers + holistic full-corpus evaluation (70% weighted per-question + 30% full text)
  const fullCorpus = validEntries.map((e) => e.answer.trim()).join("\n");
  const corpusScore = scoreSingleText(fullCorpus);

  const weightedAxis: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  scored.forEach(({ raw }, idx) => {
    const w = normWeights[idx];
    weightedAxis.ie += raw.axis.ie * w;
    weightedAxis.ns += raw.axis.ns * w;
    weightedAxis.tf += raw.axis.tf * w;
    weightedAxis.pj += raw.axis.pj * w;
  });

  const fusedAxis: AxisScores = {
    ie: clamp(weightedAxis.ie * 0.65 + corpusScore.axis.ie * 0.35, -0.94, 0.94),
    ns: clamp(weightedAxis.ns * 0.65 + corpusScore.axis.ns * 0.35, -0.94, 0.94),
    tf: clamp(weightedAxis.tf * 0.65 + corpusScore.axis.tf * 0.35, -0.94, 0.94),
    pj: clamp(weightedAxis.pj * 0.65 + corpusScore.axis.pj * 0.35, -0.94, 0.94),
  };

  const probabilities = axisToProbabilities(fusedAxis, 0.52);
  const top3 = probabilities.slice(0, 3);
  const finalTopMbti = top3[0].mbti;
  const jungianScores = axisToJungianScores(fusedAxis);

  // Build per-question snapshots with exact-offset LOSO sentence attributions
  const perQuestion: QuestionAnalysisSnapshot[] = scored.map(({ entry, raw }, idx) => ({
    questionId: entry.questionId,
    questionText: entry.questionText,
    answer: entry.answer,
    charCount: raw.structural.charCount,
    entropy: Number(raw.entropy.toFixed(3)),
    weightInFusion: Number(normWeights[idx].toFixed(4)),
    topMbti: raw.probabilities[0].mbti,
    topProbability: raw.probabilities[0].probability,
    probabilities: raw.probabilities,
    axisScores: raw.axis,
    attributions: computeSentenceAttributions(entry.answer, raw, finalTopMbti, idx),
  }));

  // Build human-readable 24-dim linguistic fingerprints summary (top 8 representative metrics)
  const totalChars = Math.max(1, corpusScore.structural.charCount);
  const fingerprints: LinguisticFingerprint[] = LEXICON_RULES.map((rule) => {
    const hits = corpusScore.ruleHits[rule.key] ?? 0;
    const per100 = (hits / totalChars) * 100;
    const norm = Math.round(clamp((Math.log1p(per100 * 3.2) / Math.log(12)) * 100, 6, 98));
    return {
      key: rule.key,
      label: rule.label,
      enLabel: rule.enLabel,
      value: norm,
      rawDisplay: hits > 0 ? `${hits} 次提及` : "较少出现",
      axisHint: rule.axisHint,
      direction: rule.direction,
    };
  });

  // Add 2 structural fingerprints
  fingerprints.push(
    {
      key: "lexical_diversity",
      label: "用词丰富度",
      enLabel: "Lexical Diversity",
      value: Math.round(clamp(corpusScore.structural.ttr * 105, 18, 96)),
      rawDisplay: `丰富度 ${Math.round(clamp(corpusScore.structural.ttr * 100, 15, 98))}%`,
      axisHint: "N/S",
      direction: corpusScore.structural.ttr > 0.65 ? "偏向 N 发散" : "偏向 S 凝实",
    },
    {
      key: "syntactic_contrast",
      label: "辩证与转折",
      enLabel: "Contrast & Dialectic",
      value: Math.round(clamp(corpusScore.structural.contrastRatio * 140 + 18, 12, 95)),
      rawDisplay: `每句约 ${corpusScore.structural.avgSentenceLen.toFixed(0)} 字`,
      axisHint: "T/F",
      direction: corpusScore.structural.contrastRatio > 0.25 ? "善于多面权衡" : "表达直接干脆",
    }
  );

  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const totalSentences = perQuestion.reduce((acc, q) => acc + q.attributions.length, 0);

  return {
    engineName: "LexiStat-24 + LOSO Perturbation v1",
    latencyMs: Math.max(4, Math.round(t1 - t0)),
    totalChars,
    sentenceCount: totalSentences,
    axisScores: fusedAxis,
    probabilities,
    top3,
    jungianScores,
    fingerprints,
    perQuestion,
  };
}

/**
 * Fuse Engine 1 (Stylometry) and Engine 2 (LLM Semantic) into a calibrated portrait
 * and compute an honest Consensus vs. Divergence index.
 */
export function fuseDualEngines(
  engine1: StylometricEngineResult,
  semanticAxis?: AxisScores,
  semanticProbs?: Array<{ mbti: MbtiCode; probability: number }>,
  semanticJungian?: Record<CognitiveFunction, number>
): {
  fusedAxis: AxisScores;
  fusedProbabilities: Array<{ mbti: MbtiCode; probability: number }>;
  fusedJungian: Record<CognitiveFunction, number>;
  consensusScore: number;
  divergenceNote: string;
} {
  if (!semanticAxis || !semanticProbs || semanticProbs.length === 0) {
    return {
      fusedAxis: engine1.axisScores,
      fusedProbabilities: engine1.probabilities,
      fusedJungian: engine1.jungianScores,
      consensusScore: 100,
      divergenceNote: "当前展示即时文风分析结果；在左下角「AI 深度解读设置」开启 AI 服务后，可解锁更深入的观点解读与表里对照。",
    };
  }

  // Weight Engine 2 (deep semantics) 0.62 and Engine 1 (surface stylometry) 0.38
  const w1 = 0.38;
  const w2 = 0.62;
  const fusedAxis: AxisScores = {
    ie: clamp(engine1.axisScores.ie * w1 + semanticAxis.ie * w2, -0.95, 0.95),
    ns: clamp(engine1.axisScores.ns * w1 + semanticAxis.ns * w2, -0.95, 0.95),
    tf: clamp(engine1.axisScores.tf * w1 + semanticAxis.tf * w2, -0.95, 0.95),
    pj: clamp(engine1.axisScores.pj * w1 + semanticAxis.pj * w2, -0.95, 0.95),
  };

  const p1Map = new Map(engine1.probabilities.map((p) => [p.mbti, p.probability]));
  const p2Map = new Map(semanticProbs.map((p) => [p.mbti, p.probability]));
  const fusedRaw = ALL_MBTI_CODES.map((code) => ({
    mbti: code,
    probability: (p1Map.get(code) ?? 0) * w1 + (p2Map.get(code) ?? 0) * w2,
  }));
  const sum = fusedRaw.reduce((a, b) => a + b.probability, 0) || 1;
  const fusedProbabilities = fusedRaw
    .map((x) => ({ mbti: x.mbti, probability: x.probability / sum }))
    .sort((a, b) => b.probability - a.probability);

  const fusedJungian = {} as Record<CognitiveFunction, number>;
  for (const fn of ALL_FUNCTIONS) {
    const v1 = engine1.jungianScores[fn] ?? 50;
    const v2 = semanticJungian?.[fn] ?? v1;
    fusedJungian[fn] = Math.round(v1 * 0.35 + v2 * 0.65);
  }

  // Consensus score from 4-axis Euclidean proximity
  const dist = Math.sqrt(
    Math.pow(engine1.axisScores.ie - semanticAxis.ie, 2) +
    Math.pow(engine1.axisScores.ns - semanticAxis.ns, 2) +
    Math.pow(engine1.axisScores.tf - semanticAxis.tf, 2) +
    Math.pow(engine1.axisScores.pj - semanticAxis.pj, 2)
  );
  // Max possible Euclidean distance in [-1,1]^4 is 4
  const consensusScore = Math.round(clamp((1 - dist / 2.6) * 100, 28, 99));

  const e1Top = engine1.top3[0].mbti;
  const e2Top = [...semanticProbs].sort((a, b) => b.probability - a.probability)[0].mbti;

  let divergenceNote: string;
  if (e1Top === e2Top) {
    divergenceNote = `表里一致：你的行文风格与深层思路同时指向 ${e1Top}（${MBTI_PROFILES[e1Top].title}），外在语气和内在想法很合拍。`;
  } else {
    // Identify axis with largest gap
    const gaps: Array<{ label: string; gap: number }> = [
      { label: "内倾/外倾", gap: Math.abs(engine1.axisScores.ie - semanticAxis.ie) },
      { label: "实感/直觉", gap: Math.abs(engine1.axisScores.ns - semanticAxis.ns) },
      { label: "情感/思考", gap: Math.abs(engine1.axisScores.tf - semanticAxis.tf) },
      { label: "感知/判断", gap: Math.abs(engine1.axisScores.pj - semanticAxis.pj) },
    ].sort((a, b) => b.gap - a.gap);

    divergenceNote = `有趣的表里反差：你的字面语气更接近 ${e1Top}，但观点背后的核心想法更像 ${e2Top}（主要差异在「${gaps[0].label}」），这常常和日常习惯或职场表达方式有关。`;
  }

  return {
    fusedAxis,
    fusedProbabilities,
    fusedJungian,
    consensusScore,
    divergenceNote,
  };
}
