import { ALL_FUNCTIONS, ALL_MBTI_CODES, FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type { AxisScores, CognitiveFunction, FusedReport, MbtiCode } from "@/types/aimbti";

export interface ShareablePortraitPayload {
  v: 1;
  m: MbtiCode;
  t3: Array<[MbtiCode, number]>;
  /** [ie, ns, tf, pj] in -95..95 */
  a: [number, number, number, number];
  /** [Ti, Te, Fi, Fe, Ni, Ne, Si, Se] in 10..98 */
  j: [number, number, number, number, number, number, number, number];
  c: number;
  e?: ["A" | "M" | "T", number];
  h: string;
  q: string;
  d: number;
  md: "qa" | "style";
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const padLen = (4 - (input.length % 4)) % 4;
    const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
    if (typeof atob === "function") {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(b64, "base64"));
  } catch {
    return null;
  }
}

export function reportToSharePayload(report: FusedReport): ShareablePortraitPayload {
  const profile = MBTI_PROFILES[report.topMbti];
  const bestQuote =
    report.engine2.evidence?.[0]?.quote ||
    report.engine1.perQuestion[0]?.attributions
      ?.slice()
      .sort((a, b) => b.strength - a.strength)[0]?.sentence ||
    profile.oneLiner;

  const jTuple = ALL_FUNCTIONS.map((fn) =>
    Math.round(clamp(report.fusedJungian[fn] ?? 50, 10, 98))
  ) as [number, number, number, number, number, number, number, number];

  return {
    v: 1,
    m: report.topMbti,
    t3: report.top3.slice(0, 3).map((x) => [x.mbti, Math.round(clamp(x.probability, 0, 1) * 1000)]),
    a: [
      Math.round(clamp(report.fusedAxis.ie, -0.95, 0.95) * 100),
      Math.round(clamp(report.fusedAxis.ns, -0.95, 0.95) * 100),
      Math.round(clamp(report.fusedAxis.tf, -0.95, 0.95) * 100),
      Math.round(clamp(report.fusedAxis.pj, -0.95, 0.95) * 100),
    ],
    j: jTuple,
    c: Math.round(clamp(report.consensusScore, 0, 100)),
    e: report.emotionalSensitivity
      ? [
          report.emotionalSensitivity.tag,
          Math.round(clamp(report.emotionalSensitivity.score, -0.95, 0.95) * 100),
        ]
      : undefined,
    h: (report.engine2.headline || profile.oneLiner).slice(0, 64),
    q: bestQuote.slice(0, 90),
    d: report.createdAt,
    md: report.mode,
  };
}

export function encodeSharePayload(report: FusedReport): string {
  const payload = reportToSharePayload(report);
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return `v1.${bytesToBase64Url(bytes)}`;
}

export function decodeSharePayload(rawHashOrToken: string): ShareablePortraitPayload | null {
  const cleaned = rawHashOrToken.trim().replace(/^#/, "");
  const token = cleaned.startsWith("v1.") ? cleaned.slice(3) : cleaned;
  if (!token || token.length > 2400) return null;

  const bytes = base64UrlToBytes(token);
  if (!bytes) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }

  if (parsed.v !== 1) return null;
  const code = String(parsed.m ?? "").toUpperCase() as MbtiCode;
  if (!ALL_MBTI_CODES.includes(code)) return null;

  if (!Array.isArray(parsed.a) || parsed.a.length !== 4) return null;
  const aNums = parsed.a.map((x) => Number(x));
  if (!aNums.every(Number.isFinite)) return null;

  if (!Array.isArray(parsed.j) || parsed.j.length !== 8) return null;
  const jNums = parsed.j.map((x) => Number(x));
  if (!jNums.every(Number.isFinite)) return null;

  const rawT3 = Array.isArray(parsed.t3) ? parsed.t3 : [[code, 500]];
  const t3: Array<[MbtiCode, number]> = [];
  for (const row of rawT3.slice(0, 3)) {
    if (!Array.isArray(row) || row.length < 2) continue;
    const rc = String(row[0] ?? "").toUpperCase() as MbtiCode;
    const rp = Number(row[1]);
    if (ALL_MBTI_CODES.includes(rc) && Number.isFinite(rp)) {
      t3.push([rc, Math.round(clamp(rp, 0, 1000))]);
    }
  }
  if (t3.length === 0) t3.push([code, 500]);

  let emo: ["A" | "M" | "T", number] | undefined;
  if (Array.isArray(parsed.e) && parsed.e.length === 2) {
    const tag = String(parsed.e[0]);
    const sc = Number(parsed.e[1]);
    if ((tag === "A" || tag === "M" || tag === "T") && Number.isFinite(sc)) {
      emo = [tag, Math.round(clamp(sc, -95, 95))];
    }
  }

  return {
    v: 1,
    m: code,
    t3,
    a: aNums.map((x) => Math.round(clamp(x, -95, 95))) as [number, number, number, number],
    j: jNums.map((x) => Math.round(clamp(x, 10, 98))) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ],
    c: Math.round(clamp(Number(parsed.c ?? 80) || 80, 0, 100)),
    e: emo,
    h: String(parsed.h ?? MBTI_PROFILES[code].oneLiner).slice(0, 64),
    q: String(parsed.q ?? "").slice(0, 90),
    d: Number.isFinite(Number(parsed.d)) ? Number(parsed.d) : Date.now(),
    md: parsed.md === "style" ? "style" : "qa",
  };
}

export function sharePayloadToAxis(p: ShareablePortraitPayload): AxisScores {
  return {
    ie: p.a[0] / 100,
    ns: p.a[1] / 100,
    tf: p.a[2] / 100,
    pj: p.a[3] / 100,
  };
}

export function sharePayloadToJungian(
  p: ShareablePortraitPayload
): Record<CognitiveFunction, number> {
  const out = {} as Record<CognitiveFunction, number>;
  ALL_FUNCTIONS.forEach((fn, idx) => {
    out[fn] = p.j[idx] ?? 50;
  });
  return out;
}

export interface DyadAxisComparison {
  key: keyof AxisScores;
  label: string;
  left: string;
  right: string;
  aPct: number;
  bPct: number;
  gap: number;
  relation: "同频共振" | "温和微差" | "极性互补";
  note: string;
}

export interface DyadChemistryResult {
  overallResonance: number;
  archetypeLabel: string;
  summary: string;
  axes: DyadAxisComparison[];
  cognitiveBridge: string;
  synergies: string[];
  frictions: string[];
}

const FUNCTION_BASE: Record<CognitiveFunction, "T" | "F" | "N" | "S"> = {
  Ti: "T",
  Te: "T",
  Fi: "F",
  Fe: "F",
  Ni: "N",
  Ne: "N",
  Si: "S",
  Se: "S",
};

/**
 * Deterministic Jungian & 4-axis dyad chemistry analysis for dual-person「言棱合盘」.
 */
export function computeDyadChemistry(
  guest: ShareablePortraitPayload,
  mine: ShareablePortraitPayload
): DyadChemistryResult {
  const axisMeta: Array<{
    key: keyof AxisScores;
    idx: number;
    label: string;
    left: string;
    right: string;
    sameNote: string;
    compNote: string;
  }> = [
    {
      key: "ie",
      idx: 0,
      label: "精力节律",
      left: "I 内倾",
      right: "E 外倾",
      sameNote: "双方对社交密度与独处边界的体感相近，相处节奏不易彼此透支。",
      compNote: "一静一动形成天然张力：外倾侧带动破冰与表达，内倾侧提供沉淀与留白。",
    },
    {
      key: "ns",
      idx: 1,
      label: "观察视角",
      left: "S 实感",
      right: "N 直觉",
      sameNote: "聊天频道高度对齐——对抽象推演或具体细节的关注颗粒度天然合拍。",
      compNote: "一个习惯看远景与隐喻，一个锚定事实与落地，讨论大事时尤其需要对齐语境。",
    },
    {
      key: "tf",
      idx: 2,
      label: "决策判准",
      left: "F 情感",
      right: "T 思考",
      sameNote: "处理分歧时的底层标尺接近，较少出现「一个讲道理、一个要安抚」的错频。",
      compNote: "理性框架与情感温度并存：关键时刻能彼此补位，但争执时需先确认对方需要「解法」还是「共鸣」。",
    },
    {
      key: "pj",
      idx: 3,
      label: "行动节奏",
      left: "P 感知",
      right: "J 判断",
      sameNote: "对时间规划、确定性与临场变动的容忍度一致，协作或出行磨合成本低。",
      compNote: "计划推进与即兴弹性互补：提前约定「哪些必须定死、哪些留白即兴」就能化摩擦为默契。",
    },
  ];

  const axes: DyadAxisComparison[] = axisMeta.map((m) => {
    const aPct = Math.round(((guest.a[m.idx] / 100 + 1) / 2) * 100);
    const bPct = Math.round(((mine.a[m.idx] / 100 + 1) / 2) * 100);
    const gap = Math.abs(aPct - bPct);
    const sameSide = (guest.a[m.idx] >= 0) === (mine.a[m.idx] >= 0);
    const relation: DyadAxisComparison["relation"] =
      gap <= 18 ? "同频共振" : sameSide || gap <= 34 ? "温和微差" : "极性互补";

    return {
      key: m.key,
      label: m.label,
      left: m.left,
      right: m.right,
      aPct,
      bPct,
      gap,
      relation,
      note: relation === "极性互补" ? m.compNote : m.sameNote,
    };
  });

  const avgGap = axes.reduce((acc, x) => acc + x.gap, 0) / 4;
  // Balanced score: rewards NS/TF alignment slightly more for conversational flow
  const nsAligned = axes[1].relation !== "极性互补";
  const tfAligned = axes[2].relation !== "极性互补";
  const rawRes = 100 - avgGap * 0.92 + (nsAligned ? 4 : -2) + (tfAligned ? 3 : -1);
  const overallResonance = Math.round(clamp(rawRes, 32, 98));

  const guestStack = MBTI_PROFILES[guest.m].stack;
  const mineStack = MBTI_PROFILES[mine.m].stack;
  const gDom = guestStack[0];
  const mDom = mineStack[0];
  const gAux = guestStack[1];
  const mAux = mineStack[1];

  let cognitiveBridge: string;
  if (gDom === mDom) {
    cognitiveBridge = `双方共享核心主导功能 ${gDom}（${FUNCTION_META[gDom].cnName}），对世界的首要观察与反应路径几乎不需翻译。`;
  } else if (FUNCTION_BASE[gDom] === FUNCTION_BASE[mDom]) {
    cognitiveBridge = `主导功能构成同核镜像（${gDom} ↔ ${mDom}）：关注同一类核心命题，但一个向内深挖、一个向外展开，极易激发出高密度对话。`;
  } else if (gDom === mAux || mDom === gAux) {
    cognitiveBridge = `一方的主导功能正好落入另一方的辅助功能区（${gDom}/${gAux} × ${mDom}/${mAux}），既听得懂彼此的语言，又能自然拉宽对方视野。`;
  } else {
    cognitiveBridge = `主导功能跨维度交汇（${gDom} ${FUNCTION_META[gDom].cnName} × ${mDom} ${FUNCTION_META[mDom].cnName}），彼此自带对方较少动用的认知视角，适合长期互补。`;
  }

  const resonanceCount = axes.filter((x) => x.relation === "同频共振").length;
  const compCount = axes.filter((x) => x.relation === "极性互补").length;

  let archetypeLabel: string;
  if (resonanceCount >= 3) archetypeLabel = "同频镜像 · 默契共振型";
  else if (compCount >= 3) archetypeLabel = "异极拼图 · 张力互补型";
  else if (nsAligned) archetypeLabel = "频道互通 · 视野互映型";
  else archetypeLabel = "远近交错 · 视界拓宽型";

  const synergies: string[] = [];
  const frictions: string[] = [];

  for (const ax of axes) {
    if (ax.relation === "同频共振") {
      synergies.push(`「${ax.label}」高度一致（差值仅 ${ax.gap}%），${ax.note}`);
    } else if (ax.relation === "极性互补") {
      frictions.push(`「${ax.label}」跨度明显（差值 ${ax.gap}%）：${ax.note}`);
    }
  }

  if (synergies.length === 0) {
    synergies.push(`虽然四维各有偏移，但你们在「${axes.slice().sort((a, b) => a.gap - b.gap)[0].label}」上最容易快速建立信任与共同语言。`);
  }
  if (synergies.length < 2) {
    synergies.push(cognitiveBridge);
  }
  if (frictions.length === 0) {
    const largest = axes.slice().sort((a, b) => b.gap - a.gap)[0];
    frictions.push(`整体分歧较小，偶尔的盲区反而是双方共同习惯忽略「${MBTI_PROFILES[guest.m].stack[3]} / ${MBTI_PROFILES[mine.m].stack[3]}」劣势功能，容易在「${largest.label}」细节上形成同温层。`);
  }
  if (frictions.length < 2) {
    frictions.push(`当对话出现卡顿，试着先说出彼此正在使用的视角（事实细节 vs 长远判断、客观解法 vs 情绪接住），能省去大半误解。`);
  }

  const summary = `${guest.m}（${MBTI_PROFILES[guest.m].title}）与 ${mine.m}（${MBTI_PROFILES[mine.m].title}）属于「${archetypeLabel}」，四维共振度 ${overallResonance}%。${cognitiveBridge}`;

  return {
    overallResonance,
    archetypeLabel,
    summary,
    axes,
    cognitiveBridge,
    synergies: synergies.slice(0, 2),
    frictions: frictions.slice(0, 2),
  };
}
