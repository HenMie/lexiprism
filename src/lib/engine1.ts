import { ALL_FUNCTIONS, ALL_MBTI_CODES, MBTI_PROFILES } from "@/data/mbtiProfiles";
import type {
  AxisScores,
  CognitiveFunction,
  ConfidenceLevel,
  EmotionalSensitivitySnapshot,
  LinguisticFingerprint,
  MbtiCode,
  QuestionAnalysisSnapshot,
  SentenceAttribution,
  SignalSufficiency,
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
  enTerms: string[];
}

/**
 * Deduplicated bilingual psycholinguistic feature lexicon (P0/P2 calibrated).
 * - Zero cross-rule duplicate terms (eliminates double counting across axes).
 * - Longest-match-first non-overlapping span masking (prevents "不一定" matching "一定").
 * - Single-char ambiguous triggers (e.g., bare "爱") replaced with explicit multi-char expressions.
 * - Emotional sensitivity / turbulence (Neuroticism proxy) decoupled from I and F axes.
 */
const LEXICON_RULES: LexiconRule[] = [
  // === I / E ===
  {
    key: "introspection",
    label: "向内自省",
    enLabel: "Self-Focus & Solitude",
    axis: "ie",
    sign: -1,
    weight: 1.18,
    axisHint: "I/E",
    direction: "偏向 I 内倾",
    terms: [
      "独处", "安静", "沉默", "内心深处", "内心", "自我", "独自", "一个人", "抽离",
      "旁观", "疏离", "静谧", "私密", "内在", "反思", "自省", "个人边界", "保留",
      "克制", "独立", "自己待着", "独来独往", "自我消化", "我个人", "我倾向", "对我而言",
      "回血", "充电", "慢热", "少言", "沉浸", "不爱热闹",
    ],
    enTerms: [
      "solitude", "alone", "quiet", "quietly", "introspect", "reflect", "reflection",
      "private", "recharge", "reserved", "observer", "inward", "detached", "independently",
      "personal space", "myself",
    ],
  },
  {
    key: "social_collective",
    label: "群体与互动",
    enLabel: "Social & Collective",
    axis: "ie",
    sign: 1,
    weight: 1.22,
    axisHint: "I/E",
    direction: "偏向 E 外倾",
    terms: [
      "大家", "一起", "约朋友", "交朋友", "找朋友聊", "聚会", "热闹", "交流", "分享", "互动",
      "现场", "聊天", "人群", "团队", "合作", "沟通", "表达", "讨论", "感染", "热情",
      "外放", "参与", "联结", "社交", "同行", "伙伴", "共同", "公开", "呼吁", "带动",
      "搭话", "破冰", "氛围", "倾诉",
    ],
    enTerms: [
      "together", "everyone", "friends", "party", "social", "connect", "share", "interact",
      "group", "team", "collaborate", "discuss", "outgoing", "crowd", "energetic",
      "conversation", "community", "extrovert",
    ],
  },

  // === N / S ===
  {
    key: "abstract_conceptual",
    label: "抽象思辨",
    enLabel: "Abstract & Conceptual",
    axis: "ns",
    sign: 1,
    weight: 1.22,
    axisHint: "N/S",
    direction: "偏向 N 直觉",
    terms: [
      "本质", "意义", "概念", "抽象", "隐喻", "象征", "结构", "体系", "范式", "维度",
      "宇宙", "存在", "虚无", "荒谬", "宿命", "假设", "假如", "推演", "趋势", "终局",
      "底层", "模型", "建构", "解构", "哲学", "想象", "未来", "远景", "潜意识", "视角",
      "映射", "规律", "命题", "公理", "悖论", "联想", "脉络", "意象", "格局", "可能性",
    ],
    enTerms: [
      "abstract", "concept", "conceptual", "meaning", "metaphor", "symbol", "pattern",
      "framework", "paradigm", "theoretical", "theory", "underlying", "essence", "hypothetical",
      "imagine", "vision", "future", "philosophy", "paradox", "implication", "systemic",
      "principle", "principles", "big picture",
    ],
  },
  {
    key: "concrete_sensory",
    label: "具象与感官",
    enLabel: "Concrete & Sensory",
    axis: "ns",
    sign: -1,
    weight: 1.28,
    axisHint: "N/S",
    direction: "偏向 S 实感",
    terms: [
      "具体", "实际", "事实", "细节", "经验", "亲身", "现实", "生活", "日常", "步骤",
      "操作", "实在", "靠谱", "习惯", "记得", "曾经", "眼前", "当下", "味道", "气味",
      "声音", "光线", "温度", "触感", "阳光", "咖啡", "雨声", "街道", "吃饭", "赚钱",
      "家里", "手里", "实用", "证据", "案例", "昨天", "每天", "小时", "分钟", "真实发生",
      "路线", "价格", "手感", "材质", "实物", "实操", "先例", "烟火气",
    ],
    enTerms: [
      "concrete", "practical", "fact", "facts", "detail", "details", "experience", "realistic",
      "daily", "routine", "step", "hands-on", "tangible", "sensory", "smell", "taste", "sound",
      "light", "warm", "physical", "evidence", "example", "yesterday", "minutes", "hours",
      "price", "specific", "real-world",
    ],
  },

  // === T / F ===
  {
    key: "analytical_causal",
    label: "理性与因果",
    enLabel: "Causal & Analytical",
    axis: "tf",
    sign: 1,
    weight: 1.24,
    axisHint: "T/F",
    direction: "偏向 T 思考",
    terms: [
      "前提", "因果", "推论", "逻辑", "客观上", "客观", "理性", "分析", "拆解", "效率",
      "成本", "收益", "权衡", "机制", "制度", "规则", "标准", "原则", "合理", "自洽",
      "矛盾", "证明", "验证", "变量", "概率", "系统", "博弈", "后果", "代价", "定义",
      "依据", "判断", "论据", "第一性", "可行性", "复盘", "指标", "数据", "逻辑边界", "权责",
    ],
    enTerms: [
      "logic", "logical", "objective", "rational", "analyze", "analyzing", "analysis",
      "efficiency", "cost", "benefit", "tradeoff", "mechanism", "mechanisms", "criteria",
      "consistent", "consistency", "causal", "verify", "proof", "premise", "consequence",
      "metrics", "data", "evaluate", "systematic", "reason", "reasoning",
    ],
  },
  {
    key: "empathy_value",
    label: "共情与温度",
    enLabel: "Affect & Values",
    axis: "tf",
    sign: -1,
    weight: 1.24,
    axisHint: "T/F",
    direction: "偏向 F 情感",
    terms: [
      "感受", "情绪", "温柔", "善良", "共情", "伤害", "体谅", "理解", "陪伴", "温暖",
      "真诚", "心疼", "在乎", "感动", "尊重", "包容", "尊严", "善意", "治愈", "珍惜",
      "幸福", "心动", "灵魂", "良心", "道德感", "同情", "宽容", "照顾", "情感", "真心",
      "热爱", "美好", "慈悲", "深爱", "相爱", "爱意", "爱情", "爱护", "体贴", "共鸣",
      "人情味", "体面", "情谊", "重要的人", "开心", "顾及", "善待", "体恤",
    ],
    enTerms: [
      "empathy", "compassion", "kindness", "feelings", "feeling", "emotional", "warmth",
      "sincere", "authentic", "care", "caring", "gentle", "harmony", "respect", "dignity",
      "forgive", "values", "heartfelt", "love", "cherish", "understanding", "supportive",
      "consensus",
    ],
  },

  // === P / J ===
  {
    key: "hedging_exploratory",
    label: "开放与留白",
    enLabel: "Openness & Hedging",
    axis: "pj",
    sign: -1,
    weight: 1.24,
    axisHint: "P/J",
    direction: "偏向 P 感知",
    terms: [
      "也许", "或许", "可能", "未必如此", "未必只有", "未必非要", "未必", "不一定",
      "看情况", "取决于", "或者", "顺其自然", "随性", "自由发挥", "自由安排", "向往自由",
      "探索", "流动", "弹性", "变化", "开放", "另一面", "反过来", "尝试", "即兴", "未知",
      "好玩", "好奇", "旷野", "打破", "松弛", "暂且", "如果说", "大概", "似乎",
      "某种程度上", "相对而言", "留白", "灵活", "走一步看一步",
    ],
    enTerms: [
      "maybe", "perhaps", "might", "depends", "flexible", "spontaneous", "explore",
      "open-ended", "improvise", "curious", "adapt", "flow", "uncertain", "probably",
      "possibly", "options", "play it by ear",
    ],
  },
  {
    key: "decisive_structure",
    label: "条理与决断",
    enLabel: "Structure & Closure",
    axis: "pj",
    sign: 1,
    weight: 1.24,
    axisHint: "P/J",
    direction: "偏向 J 判断",
    terms: [
      "应该", "必须", "一定", "必然", "首先", "其次", "最后", "总之", "结论", "决定",
      "明确", "秩序", "规划", "计划", "目标", "底线", "责任", "承诺", "坚持", "规范",
      "绝不", "毫不犹豫", "果断", "确定", "安排", "执行", "落地", "完成", "清晰", "掌控",
      "长远", "稳妥", "契约", "纪律", "节点", "清单", "按时", "提前", "截止", "收尾",
    ],
    enTerms: [
      "should", "must", "definitely", "certainly", "plan", "planning", "schedule", "deadline",
      "goal", "structure", "organized", "order", "commit", "commitment", "decisive", "execute",
      "deliver", "finish", "closure", "checklist", "milestone", "discipline", "predictable",
    ],
  },
];

/**
 * Decoupled Emotional Sensitivity / Turbulence (Big Five Neuroticism proxy, A vs T).
 * Separates anxiety/self-doubt/rumination from I (Introversion) and F (Feeling).
 */
const EMOTIONAL_TURBULENT_ZH = [
  "内耗", "焦虑", "不安", "自责", "崩溃", "疲惫", "失眠", "敏感", "脆弱", "纠结",
  "害怕", "担心", "恐慌", "压力", "压抑", "无力", "迷茫", "难过", "委屈", "痛苦",
  "悲伤", "后悔", "孤独", "怀疑自己", "患得患失", "反复回想", "提心吊胆",
];
const EMOTIONAL_TURBULENT_EN = [
  "anxious", "anxiety", "overthinking", "stressed", "overwhelmed", "insecure", "worried",
  "doubt", "exhausted", "vulnerable", "guilty", "regret", "nervous", "uneasy", "lonely",
];
const EMOTIONAL_ASSERTIVE_ZH = [
  "淡定", "从容", "踏实", "稳住", "坦然", "笃定", "安心", "释怀", "平常心", "不慌",
  "底气", "镇定", "轻松", "无所谓", "接纳", "稳健", "松弛感", "坦荡",
];
const EMOTIONAL_ASSERTIVE_EN = [
  "calm", "confident", "steady", "grounded", "composed", "relaxed", "assured", "resilient",
  "peaceful", "unbothered",
];

/**
 * Direct micro-markers for 8 cognitive functions used ONLY as a gentle bounded nuance (±5 pts)
 * layered on top of the mathematically coherent 16-type Bayesian function stack expectation.
 */
const DIRECT_FUNCTION_MARKERS: Record<CognitiveFunction, string[]> = {
  Ti: ["前提", "定义", "自洽", "逻辑", "推论", "第一性", "拆解", "consistent", "premise"],
  Te: ["效率", "指标", "执行", "落地", "清单", "截止", "成本", "收益", "metrics", "deadline"],
  Fi: ["底线", "本真", "真诚", "违心", "尊严", "良心", "自我", "authentic", "values"],
  Fe: ["共情", "氛围", "体谅", "照顾", "和谐", "大家", "关系", "empathy", "harmony"],
  Ni: ["本质", "终局", "趋势", "宿命", "脉络", "长远", "底层", "essence", "vision"],
  Ne: ["假如", "另一种", "另一面", "反过来", "联想", "跨界", "可能性", "hypothetical", "paradox"],
  Si: ["经验", "习惯", "记得", "曾经", "先例", "稳妥", "日常", "routine", "yesterday"],
  Se: ["现场", "当下", "光线", "气味", "温度", "味道", "触感", "手感", "sensory", "tangible"],
};

interface CompiledZhTerm {
  term: string;
  rule: LexiconRule;
  inherentlyNegated: boolean;
}

interface CompiledEnTerm {
  term: string;
  regex: RegExp;
  rule: LexiconRule;
}

const INHERENT_ZH_NEG_PREFIX = /^(?:不|没|无|未|绝不|毫不|并非)/;

const COMPILED_ZH_TERMS: CompiledZhTerm[] = LEXICON_RULES.flatMap((rule) =>
  rule.terms.map((term) => ({
    term,
    rule,
    inherentlyNegated: INHERENT_ZH_NEG_PREFIX.test(term),
  }))
).sort((a, b) => b.term.length - a.term.length);

const COMPILED_EN_TERMS: CompiledEnTerm[] = LEXICON_RULES.flatMap((rule) =>
  rule.enTerms.map((term) => ({
    term,
    regex: new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"),
    rule,
  }))
).sort((a, b) => b.term.length - a.term.length);

const ZH_NEGATION_REGEX =
  /(?:一点也不|绝不|毫不|从不|并不|不是|不再|不能|不会|不想|不爱|不喜欢|不认同|不看重|不在乎|不追求|讨厌|反感|排斥|拒绝|厌恶|没有|没那么|无需|不必|算不上|谈不上|不太|不是很|而非|而不是|非但不是)/g;
const ZH_SCOPE_RESET_REGEX = /(?:而是|但是|不过|然而|反而|却|倒更|更喜欢|更倾向|偏爱|偏好|只看重|只在乎)/g;

const EN_NEGATION_REGEX =
  /\b(?:rather than|instead of|don't|doesn't|didn't|cannot|can't|won't|never|hardly|rarely|dislike|hate|avoid|without|not|no)\b/gi;
const EN_SCOPE_RESET_REGEX = /\b(?:but|however|yet|instead|prefer|rather)\b/gi;

const SHADOW_MAP: Record<CognitiveFunction, CognitiveFunction> = {
  Ti: "Te",
  Te: "Ti",
  Fi: "Fe",
  Fe: "Fi",
  Ni: "Ne",
  Ne: "Ni",
  Si: "Se",
  Se: "Si",
};

const CANONICAL_CONSCIOUS_WEIGHTS = [92, 78, 62, 48] as const;
const CANONICAL_SHADOW_WEIGHTS = [40, 34, 24, 18] as const;

export interface RawSentenceSpan {
  text: string;
  start: number;
  end: number;
}

/**
 * Multilingual-safe sentence segmenter preserving English spaces and exact offsets.
 */
export function segmentSentencesWithOffsets(raw: string): RawSentenceSpan[] {
  const spans: RawSentenceSpan[] = [];
  if (!raw || !raw.trim()) return spans;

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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function axisToQuadrantMbti(axis: AxisScores): MbtiCode {
  return ((axis.ie >= 0 ? "E" : "I") +
    (axis.ns >= 0 ? "N" : "S") +
    (axis.tf >= 0 ? "T" : "F") +
    (axis.pj >= 0 ? "J" : "P")) as MbtiCode;
}

export function buildEmotionalSnapshot(
  score: number,
  customNote?: string
): EmotionalSensitivitySnapshot {
  const clamped = Number(clamp(score, -0.95, 0.95).toFixed(3));
  if (clamped >= 0.25) {
    return {
      score: clamped,
      tag: "T",
      label: "敏感高觉察",
      note:
        customNote ||
        "文字中流露出较高的情绪觉察、自省张力或当下压力；这一维度独立于 MBTI 四轴统计，避免把一时内耗误判为内倾或情感型。",
    };
  }
  if (clamped <= -0.25) {
    return {
      score: clamped,
      tag: "A",
      label: "笃定稳态",
      note:
        customNote ||
        "文字整体语气平稳、自我接纳度较高，较少出现反复内耗或情绪波动信号。",
    };
  }
  return {
    score: clamped,
    tag: "M",
    label: "平衡感知",
    note:
      customNote ||
      "当下表达的情绪张力处于温和均衡区间，既有正常的情感起伏，也能保持基本稳定。",
  };
}

/**
 * Computes length-invariant Moving-Average Type-Token Ratio (MATTR).
 * Uses 40-char sliding window for CJK-dominant text, 25-word window for Latin text.
 */
function computeMattr(clean: string, cjkRatio: number): number {
  if (cjkRatio >= 0.35) {
    const chars = Array.from(clean.replace(/[\s\p{P}\p{S}0-9]/gu, ""));
    if (chars.length === 0) return 0.8;
    const W = 40;
    if (chars.length <= W) {
      // Normalize slightly for short spans so 15 chars isn't artificially pinned at 1.0
      const raw = new Set(chars).size / chars.length;
      return clamp(raw * (0.84 + 0.16 * (chars.length / W)), 0.35, 0.98);
    }
    let sum = 0;
    const count = chars.length - W + 1;
    for (let i = 0; i < count; i++) {
      sum += new Set(chars.slice(i, i + W)).size / W;
    }
    return clamp(sum / count, 0.35, 0.98);
  } else {
    const words = clean
      .toLowerCase()
      .split(/[^a-z']+/)
      .filter((w) => w.length > 0);
    if (words.length === 0) return 0.72;
    const W = 25;
    if (words.length <= W) {
      return clamp(new Set(words).size / words.length, 0.35, 0.98);
    }
    let sum = 0;
    const count = words.length - W + 1;
    for (let i = 0; i < count; i++) {
      sum += new Set(words.slice(i, i + W)).size / W;
    }
    return clamp(sum / count, 0.35, 0.98);
  }
}

interface ClauseSegment {
  text: string;
  start: number;
  end: number;
  weight: number;
}

/**
 * Splits text into clauses and assigns discourse weight:
 * - Concessive clause ("虽然/尽管/哪怕...，但是/不过/然而...") gets 0.65x; main contrasting clause gets 1.25x.
 * - Preference framing ("与其 A，不如 B") weights A at 0.50x and B at 1.30x.
 */
function segmentClausesWithWeights(text: string): ClauseSegment[] {
  const segments: ClauseSegment[] = [];
  const regex = /[^，。！？；,.!?;：\n]+(?:[，。！？；,.!?;：\n]+)?/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    segments.push({
      text: m[0],
      start: m.index,
      end: m.index + m[0].length,
      weight: 1.0,
    });
  }

  const concessiveRe = /^\s*(?:虽然|尽管|固然|哪怕|即便|即使|although|though|while\b)/i;
  const contrastRe = /^\s*(?:但是|但|不过|然而|却|反而|可是|可|but\b|however\b|yet\b)/i;
  const ratherThanLeadRe = /^\s*(?:与其|宁愿不)/;
  const preferFollowRe = /^\s*(?:不如|倒不如|宁可)/;

  for (let i = 0; i < segments.length; i++) {
    const cur = segments[i];
    if (concessiveRe.test(cur.text) && i + 1 < segments.length) {
      cur.weight = 0.65;
      if (contrastRe.test(segments[i + 1].text)) {
        segments[i + 1].weight = 1.25;
      }
    } else if (ratherThanLeadRe.test(cur.text) && i + 1 < segments.length && preferFollowRe.test(segments[i + 1].text)) {
      cur.weight = 0.5;
      segments[i + 1].weight = 1.3;
    }
  }
  return segments;
}

/**
 * Evaluates local negation scope inside a single clause prior to a matched term offset.
 * - Handles coordinated Chinese noun lists ("不喜欢逻辑、效率、成本和规则" -> all negated!).
 * - Resets scope when a positive pivot ("而是/但/却/更喜欢/instead/prefer") appears in between.
 * - Handles double negation (even count -> positive).
 */
function getZhNegationMultiplier(clausePrefix: string, inherentlyNegated: boolean): number {
  if (inherentlyNegated) return 1.0;
  // Find the latest scope-reset pivot before the term
  let scopeStart = 0;
  ZH_SCOPE_RESET_REGEX.lastIndex = 0;
  let rm: RegExpExecArray | null;
  while ((rm = ZH_SCOPE_RESET_REGEX.exec(clausePrefix)) !== null) {
    scopeStart = rm.index + rm[0].length;
  }
  const activeSlice = clausePrefix.slice(scopeStart);
  ZH_NEGATION_REGEX.lastIndex = 0;
  const negMatches = activeSlice.match(ZH_NEGATION_REGEX);
  if (!negMatches || negMatches.length === 0) return 1.0;
  // Odd number of negations flips & attenuates polarity toward the opposite pole
  return negMatches.length % 2 === 1 ? -0.72 : 1.0;
}

function getEnNegationMultiplier(clausePrefix: string): number {
  let scopeStart = 0;
  EN_SCOPE_RESET_REGEX.lastIndex = 0;
  let rm: RegExpExecArray | null;
  while ((rm = EN_SCOPE_RESET_REGEX.exec(clausePrefix)) !== null) {
    // "rather than" is a negation trigger, NOT a reset
    if (/^rather$/i.test(rm[0]) && /^\s+than\b/i.test(clausePrefix.slice(rm.index + rm[0].length))) {
      continue;
    }
    scopeStart = rm.index + rm[0].length;
  }
  const activeSlice = clausePrefix.slice(scopeStart);
  EN_NEGATION_REGEX.lastIndex = 0;
  const negMatches = activeSlice.match(EN_NEGATION_REGEX);
  if (!negMatches || negMatches.length === 0) return 1.0;
  return negMatches.length % 2 === 1 ? -0.72 : 1.0;
}

interface RawTextScore {
  axis: AxisScores;
  probabilities: Array<{ mbti: MbtiCode; probability: number }>;
  entropy: number;
  ruleHits: Record<string, number>;
  ruleSignedEvidence: Record<string, number>;
  totalLexicalHits: number;
  signalWeak: boolean;
  directFunctionBias: Record<CognitiveFunction, number>;
  emotionalScore: number;
  structural: {
    charCount: number;
    cjkRatio: number;
    sentenceCount: number;
    avgSentenceLen: number;
    questionRatio: number;
    exclaimRatio: number;
    contrastRatio: number;
    mattr: number;
    normBase: number;
  };
}

export function axisToProbabilities(
  axis: AxisScores,
  temperature = 0.56
): Array<{ mbti: MbtiCode; probability: number }> {
  const logits: Array<{ mbti: MbtiCode; logit: number }> = ALL_MBTI_CODES.map((code) => {
    const sIE = code[0] === "E" ? 1 : -1;
    const sNS = code[1] === "N" ? 1 : -1;
    const sTF = code[2] === "T" ? 1 : -1;
    const sPJ = code[3] === "J" ? 1 : -1;

    const dot =
      sIE * axis.ie * 1.0 +
      sNS * axis.ns * 1.15 +
      sTF * axis.tf * 1.12 +
      sPJ * axis.pj * 1.05;

    return { mbti: code, logit: dot / Math.max(0.25, temperature) };
  });

  const maxLogit = Math.max(...logits.map((l) => l.logit));
  const exps = logits.map((l) => ({ mbti: l.mbti, val: Math.exp(l.logit - maxLogit) }));
  const sum = exps.reduce((acc, x) => acc + x.val, 0) || 1;

  return exps
    .map((x) => ({ mbti: x.mbti, probability: x.val / sum }))
    .sort((a, b) => b.probability - a.probability);
}

/**
 * Derives mathematically coherent Jungian 8-function scores via Bayesian expectation
 * over the 16 canonical cognitive-function stacks, plus an optional bounded discourse nuance.
 * Guarantees 16/16 exact 4-function conscious stack alignment on canonical vertices.
 */
export function axisToJungianScores(
  axis: AxisScores,
  probabilities?: Array<{ mbti: MbtiCode; probability: number }>,
  directFunctionBias?: Partial<Record<CognitiveFunction, number>>
): Record<CognitiveFunction, number> {
  const probs = probabilities ?? axisToProbabilities(axis, 0.52);
  const expected: Record<CognitiveFunction, number> = {
    Ti: 0,
    Te: 0,
    Fi: 0,
    Fe: 0,
    Ni: 0,
    Ne: 0,
    Si: 0,
    Se: 0,
  };

  for (const { mbti, probability } of probs) {
    const stack = MBTI_PROFILES[mbti].stack;
    for (let i = 0; i < 4; i++) {
      const fn = stack[i];
      expected[fn] += probability * CANONICAL_CONSCIOUS_WEIGHTS[i];
      expected[SHADOW_MAP[fn]] += probability * CANONICAL_SHADOW_WEIGHTS[i];
    }
  }

  const out = {} as Record<CognitiveFunction, number>;
  for (const fn of ALL_FUNCTIONS) {
    const nuance = clamp(directFunctionBias?.[fn] ?? 0, -5, 5);
    out[fn] = Math.round(clamp(expected[fn] + nuance, 12, 96));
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

interface ScoreOptions {
  /** Lock normBase & sentenceCount during LOSO ablation to eliminate length-rescaling artifacts */
  fixedNormBase?: number;
  fixedSentenceCount?: number;
  omitStructuralDrift?: boolean;
  /** Prompt text for Question-Echo Masking (attenuates lexicon words echoed directly from the question) */
  questionText?: string;
}

function buildEchoTermSets(questionText?: string): { zh: Set<string>; en: Set<string> } {
  const zh = new Set<string>();
  const en = new Set<string>();
  const q = (questionText ?? "").trim();
  if (!q || q.includes("自由原创文风")) return { zh, en };
  for (const entry of COMPILED_ZH_TERMS) {
    if (q.includes(entry.term)) zh.add(entry.term);
  }
  for (const entry of COMPILED_EN_TERMS) {
    entry.regex.lastIndex = 0;
    if (entry.regex.test(q)) en.add(entry.term);
  }
  return { zh, en };
}

function scoreSingleText(text: string, opts: ScoreOptions = {}): RawTextScore {
  const clean = text.trim();
  const echoSets = buildEchoTermSets(opts.questionText);
  const nonSpaceChars = clean.replace(/\s+/g, "");
  const charCount = nonSpaceChars.length;
  const cjkCount = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
  const cjkRatio = charCount > 0 ? cjkCount / charCount : 0;

  const sentences = segmentSentencesWithOffsets(clean);
  const sentenceCount = opts.fixedSentenceCount ?? Math.max(1, sentences.length);
  const avgSentenceLen = charCount / Math.max(1, sentences.length);

  // Length scale handles both Chinese chars and English words comparably
  const wordCountEn = (clean.match(/[a-zA-Z]+/g) || []).length;
  const effectiveUnits = cjkCount + wordCountEn * 1.45;
  const computedNormBase = Math.max(1.25, Math.sqrt(Math.max(effectiveUnits, 12) / 36));
  const normBase = opts.fixedNormBase ?? computedNormBase;

  const clauses = segmentClausesWithWeights(clean);

  // Per-rule raw positive counts (for UI fingerprint display) & signed effective evidence
  const ruleHits: Record<string, number> = {};
  const ruleSignedEvidence: Record<string, number> = {};
  for (const rule of LEXICON_RULES) {
    ruleHits[rule.key] = 0;
    ruleSignedEvidence[rule.key] = 0;
  }

  const accum: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  let totalLexicalHits = 0;

  // Scan each clause with longest-match-first non-overlapping span masking + negation scope
  for (const clause of clauses) {
    const cText = clause.text;
    const usedZh = new Uint8Array(cText.length);

    for (const entry of COMPILED_ZH_TERMS) {
      let pos = 0;
      const tLen = entry.term.length;
      while ((pos = cText.indexOf(entry.term, pos)) !== -1) {
        let overlap = false;
        for (let k = pos; k < pos + tLen; k++) {
          if (usedZh[k]) {
            overlap = true;
            break;
          }
        }
        if (!overlap) {
          for (let k = pos; k < pos + tLen; k++) usedZh[k] = 1;
          const prefix = cText.slice(0, pos);
          const negMult = getZhNegationMultiplier(prefix, entry.inherentlyNegated);
          // Question-Echo Masking: attenuate lexicon words echoed straight from the prompt
          const isEcho = echoSets.zh.has(entry.term);
          const echoMult = isEcho ? 0.2 : 1.0;
          const eff = clause.weight * negMult * echoMult;
          ruleSignedEvidence[entry.rule.key] += eff;
          if (negMult > 0 && !isEcho) {
            ruleHits[entry.rule.key] += 1;
          }
          if (!isEcho) {
            totalLexicalHits += 1;
          }
        }
        pos += tLen;
      }
    }

    // English word-boundary matching with non-overlapping mask
    const usedEn = new Uint8Array(cText.length);
    for (const entry of COMPILED_EN_TERMS) {
      entry.regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = entry.regex.exec(cText)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        let overlap = false;
        for (let k = start; k < end; k++) {
          if (usedEn[k]) {
            overlap = true;
            break;
          }
        }
        if (!overlap) {
          for (let k = start; k < end; k++) usedEn[k] = 1;
          const prefix = cText.slice(0, start);
          const negMult = getEnNegationMultiplier(prefix);
          const isEcho = echoSets.en.has(entry.term);
          const echoMult = isEcho ? 0.2 : 1.0;
          const eff = clause.weight * negMult * echoMult;
          ruleSignedEvidence[entry.rule.key] += eff;
          if (negMult > 0 && !isEcho) {
            ruleHits[entry.rule.key] += 1;
          }
          if (!isEcho) {
            totalLexicalHits += 1;
          }
        }
      }
    }
  }

  for (const rule of LEXICON_RULES) {
    const signed = ruleSignedEvidence[rule.key];
    if (signed !== 0) {
      const mag = Math.log1p(Math.abs(signed)) / normBase;
      const contrib = Math.sign(signed) * mag * rule.weight * rule.sign;
      accum[rule.axis] += contrib;
    }
  }

  // Emotional sensitivity / turbulence (decoupled from I and F!)
  let turbEvidence = 0;
  let assertEvidence = 0;
  for (const clause of clauses) {
    const cText = clause.text;
    for (const t of EMOTIONAL_TURBULENT_ZH) {
      let pos = 0;
      while ((pos = cText.indexOf(t, pos)) !== -1) {
        const mult = getZhNegationMultiplier(cText.slice(0, pos), false);
        turbEvidence += clause.weight * mult;
        pos += t.length;
      }
    }
    for (const t of EMOTIONAL_ASSERTIVE_ZH) {
      let pos = 0;
      while ((pos = cText.indexOf(t, pos)) !== -1) {
        const mult = getZhNegationMultiplier(cText.slice(0, pos), INHERENT_ZH_NEG_PREFIX.test(t));
        assertEvidence += clause.weight * mult;
        pos += t.length;
      }
    }
    for (const t of EMOTIONAL_TURBULENT_EN) {
      const re = new RegExp(`\\b${t}\\b`, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(cText)) !== null) {
        turbEvidence += clause.weight * getEnNegationMultiplier(cText.slice(0, m.index));
      }
    }
    for (const t of EMOTIONAL_ASSERTIVE_EN) {
      const re = new RegExp(`\\b${t}\\b`, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(cText)) !== null) {
        assertEvidence += clause.weight * getEnNegationMultiplier(cText.slice(0, m.index));
      }
    }
  }
  const rawEmo =
    (Math.sign(turbEvidence) * Math.log1p(Math.abs(turbEvidence)) -
      Math.sign(assertEvidence) * Math.log1p(Math.abs(assertEvidence))) /
    normBase;
  const emotionalScore = clamp(Math.tanh(rawEmo * 0.9), -0.92, 0.92);

  // Direct cognitive function nuance (±5 pts max)
  const directFunctionBias: Record<CognitiveFunction, number> = {
    Ti: 0,
    Te: 0,
    Fi: 0,
    Fe: 0,
    Ni: 0,
    Ne: 0,
    Si: 0,
    Se: 0,
  };
  const lowerClean = clean.toLowerCase();
  for (const fn of ALL_FUNCTIONS) {
    let hits = 0;
    for (const marker of DIRECT_FUNCTION_MARKERS[fn]) {
      if (/[a-z]/.test(marker)) {
        const re = new RegExp(`\\b${marker}\\b`, "g");
        hits += (lowerClean.match(re) || []).length;
      } else {
        let p = 0;
        while ((p = clean.indexOf(marker, p)) !== -1) {
          hits += 1;
          p += marker.length;
        }
      }
    }
    directFunctionBias[fn] = clamp((Math.log1p(hits) / normBase) * 3.8, 0, 5);
  }

  // Structural stylometric cues (calibrated so neutral everyday Chinese prose stays near 0!)
  const qMarks = (clean.match(/[？?]/g) || []).length;
  const exMarks = (clean.match(/[！!]/g) || []).length;
  const contrastHits = (clean.match(/但是|然而|不过|却|反而|并非|并不是|相反|\b(?:however|although|whereas)\b/gi) || []).length;
  const listMarkers = (clean.match(/第一|第二|第三|一[、.]|二[、.]|三[、.]|(?:^|\s)[1-3][.、)]/gm) || []).length;

  const mattr = computeMattr(clean, cjkRatio);
  const questionRatio = qMarks / Math.max(1, sentenceCount);
  const exclaimRatio = exMarks / Math.max(1, sentenceCount);
  const contrastRatio = contrastHits / Math.max(1, sentenceCount);

  if (!opts.omitStructuralDrift) {
    // Bounded, modest structural signals (no uncalibrated Chinese TTR/sentence-length N-bias!)
    accum.ie += clamp(exclaimRatio * 0.24, 0, 0.28);
    accum.tf += clamp(contrastRatio * 0.16, 0, 0.22) - clamp(exclaimRatio * 0.14, 0, 0.18);
    accum.pj +=
      clamp((listMarkers * 0.24) / normBase, 0, 0.32) -
      clamp(questionRatio * 0.22, 0, 0.26) -
      clamp(contrastRatio * 0.08, 0, 0.12);
  } else {
    // In fixed-scale LOSO ablation, include additive count cues scaled by fixed normBase/sentenceCount
    accum.ie += clamp((exMarks / Math.max(1, sentenceCount)) * 0.24, 0, 0.28);
    accum.tf +=
      clamp((contrastHits / Math.max(1, sentenceCount)) * 0.16, 0, 0.22) -
      clamp((exMarks / Math.max(1, sentenceCount)) * 0.14, 0, 0.18);
    accum.pj +=
      clamp((listMarkers * 0.24) / normBase, 0, 0.32) -
      clamp((qMarks / Math.max(1, sentenceCount)) * 0.22, 0, 0.26) -
      clamp((contrastHits / Math.max(1, sentenceCount)) * 0.08, 0, 0.12);
  }

  const axis: AxisScores = {
    ie: clamp(Math.tanh(accum.ie * 0.85), -0.92, 0.92),
    ns: clamp(Math.tanh(accum.ns * 0.85), -0.92, 0.92),
    tf: clamp(Math.tanh(accum.tf * 0.85), -0.92, 0.92),
    pj: clamp(Math.tanh(accum.pj * 0.85), -0.92, 0.92),
  };

  const maxAxisMag = Math.max(
    Math.abs(axis.ie),
    Math.abs(axis.ns),
    Math.abs(axis.tf),
    Math.abs(axis.pj)
  );
  const signalWeak = maxAxisMag < 0.08 || (totalLexicalHits === 0 && maxAxisMag < 0.14);

  // Calibrate temperature: weak signals yield appropriately flatter probabilities
  const temp = signalWeak ? 0.88 : 0.56;
  const probabilities = axisToProbabilities(axis, temp);
  const entropy = shannonEntropy(probabilities);

  return {
    axis,
    probabilities,
    entropy,
    ruleHits,
    ruleSignedEvidence,
    totalLexicalHits,
    signalWeak,
    directFunctionBias,
    emotionalScore,
    structural: {
      charCount,
      cjkRatio,
      sentenceCount,
      avgSentenceLen,
      questionRatio,
      exclaimRatio,
      contrastRatio,
      mattr,
      normBase,
    },
  };
}

function pickDominantFunction(deltas: AxisScores): { fn: CognitiveFunction; tag: string } {
  const absMag =
    Math.abs(deltas.ie) + Math.abs(deltas.ns) + Math.abs(deltas.tf) + Math.abs(deltas.pj);
  if (absMag < 0.025) {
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

/**
 * Computes fixed-denominator Leave-One-Sentence-Out (LOSO) attribution.
 * Locking normBase and sentenceCount eliminates length-rescaling artifacts on neutral sentences.
 */
function computeSentenceAttributions(
  answer: string,
  baseScore: RawTextScore,
  finalTopMbti: MbtiCode,
  qIdx: number,
  questionText?: string
): SentenceAttribution[] {
  const spans = segmentSentencesWithOffsets(answer);
  if (spans.length === 0) return [];

  const fixedBase = scoreSingleText(answer, {
    fixedNormBase: baseScore.structural.normBase,
    fixedSentenceCount: spans.length,
    omitStructuralDrift: true,
    questionText,
  });
  const baseProbMap = new Map(fixedBase.probabilities.map((p) => [p.mbti, p.probability]));

  const rawItems = spans.map((span, sIdx) => {
    let deltaAxis: AxisScores;
    let mbtiWeights: Array<{ mbti: MbtiCode; weight: number }>;

    if (spans.length > 1) {
      const without = (answer.slice(0, span.start) + " " + answer.slice(span.end)).trim();
      const perturbed = scoreSingleText(without, {
        fixedNormBase: baseScore.structural.normBase,
        fixedSentenceCount: spans.length,
        omitStructuralDrift: true,
        questionText,
      });
      const pertMap = new Map(perturbed.probabilities.map((p) => [p.mbti, p.probability]));

      deltaAxis = {
        ie: fixedBase.axis.ie - perturbed.axis.ie,
        ns: fixedBase.axis.ns - perturbed.axis.ns,
        tf: fixedBase.axis.tf - perturbed.axis.tf,
        pj: fixedBase.axis.pj - perturbed.axis.pj,
      };
      mbtiWeights = ALL_MBTI_CODES.map((code) => ({
        mbti: code,
        weight: Number(((baseProbMap.get(code) ?? 0) - (pertMap.get(code) ?? 0)).toFixed(4)),
      })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
    } else {
      deltaAxis = { ...fixedBase.axis };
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
      dominantMbti: absAxisMag < 0.025 ? finalTopMbti : (topPositive?.mbti ?? finalTopMbti),
      rawMag: absAxisMag,
      top1Weight,
      rationaleTag: tag,
    };
  });

  const maxMag = Math.max(0.1, ...rawItems.map((r) => r.rawMag));

  return rawItems.map((item) => {
    const isNeutral = item.rawMag < 0.025;
    const strength = isNeutral ? 0.08 : clamp(item.rawMag / maxMag, 0.12, 1);
    const polarityTowardTop1: "support" | "oppose" | "neutral" = isNeutral
      ? "neutral"
      : item.top1Weight > 0.008
        ? "support"
        : item.top1Weight < -0.008
          ? "oppose"
          : "neutral";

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

function buildSufficiency(
  charCount: number,
  answeredCount: number,
  lexicalHitCount: number,
  cjkRatio: number,
  signalWeak: boolean
): SignalSufficiency {
  let level: ConfidenceLevel;
  let label: string;
  let note: string;

  if (charCount < 80 || (lexicalHitCount < 3 && answeredCount <= 1)) {
    level = "low";
    label = "样本较短 · 初步倾向";
    note =
      "当前字数或有效表达线索较少，概率分布已自动拉平以防过度自信；补充更多具体经历或改用多题作答会更稳定。";
  } else if (charCount < 280 || (answeredCount === 1 && lexicalHitCount < 8)) {
    level = "medium";
    label = "样本适中 · 中等参考";
    note = signalWeak
      ? "字数已达到中等水平，但各维表达较为均衡，偏向可能随具体场景小幅浮动。"
      : "已捕捉到一定数量的表达与决策线索，足以勾勒大致轮廓，结合多情境问答会更完整。";
  } else {
    level = "high";
    label = "样本充分 · 较稳定";
    note =
      answeredCount >= 4
        ? "覆盖多道独立情景且文本量充足，结果对单一题目的偶然情绪波动更不敏感。"
        : "单篇长文本提供了较丰富的语义与行文线索，可较好反映你在该表达场景下的稳定偏好。";
  }

  return {
    level,
    label,
    charCount,
    answeredCount,
    lexicalHitCount,
    cjkRatio: Number(cjkRatio.toFixed(2)),
    note,
  };
}

export interface AnalyzeEntryInput {
  questionId: number;
  questionText: string;
  answer: string;
}

/**
 * Runs Engine 1 (Calibrated Bilingual Psycholinguistic Stylometry + Fixed-Scale LOSO Attribution).
 */
export function runStylometricEngine(entries: AnalyzeEntryInput[]): StylometricEngineResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const validEntries = entries.filter((e) => e.answer.trim().length > 0);
  const scored = validEntries.map((entry) => ({
    entry,
    raw: scoreSingleText(entry.answer, { questionText: entry.questionText }),
  }));

  const maxEntropy = Math.log(16);

  // Length + low-entropy information weighting
  const rawWeights = scored.map(({ raw }) => {
    const lenFactor = Math.log1p(Math.max(10, raw.structural.charCount));
    const confidenceFactor = 1 - 0.55 * clamp(raw.entropy / maxEntropy, 0, 1);
    return lenFactor * confidenceFactor;
  });
  const totalWeight = rawWeights.reduce((a, b) => a + b, 0) || 1;
  const normWeights = rawWeights.map((w) => w / totalWeight);

  const fullCorpus = validEntries.map((e) => e.answer.trim()).join("\n");
  // Compute holistic structural/MATTR/emotional metrics without cross-question prompt concatenation
  const corpusScore = scoreSingleText(fullCorpus);
  // Aggregate strictly per-question echo-masked lexical hits & signed evidence (prevents Q1 prompt masking Q8 spontaneous words)
  const aggRuleHits: Record<string, number> = {};
  const aggRuleSigned: Record<string, number> = {};
  let aggTotalLexicalHits = 0;
  for (const rule of LEXICON_RULES) {
    aggRuleHits[rule.key] = 0;
    aggRuleSigned[rule.key] = 0;
  }
  for (const { raw } of scored) {
    aggTotalLexicalHits += raw.totalLexicalHits;
    for (const rule of LEXICON_RULES) {
      aggRuleHits[rule.key] += raw.ruleHits[rule.key] ?? 0;
      aggRuleSigned[rule.key] += raw.ruleSignedEvidence[rule.key] ?? 0;
    }
  }

  // Reconstruct echo-clean holistic corpus axis using per-question echo-masked evidence + corpus structural cues
  const corpusNormBase = corpusScore.structural.normBase;
  const corpusAccum: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  for (const rule of LEXICON_RULES) {
    const signed = aggRuleSigned[rule.key];
    if (signed !== 0) {
      const mag = Math.log1p(Math.abs(signed)) / corpusNormBase;
      corpusAccum[rule.axis] += Math.sign(signed) * mag * rule.weight * rule.sign;
    }
  }
  const corpusListMarkers = (
    fullCorpus.match(/第一|第二|第三|一[、.]|二[、.]|三[、.]|(?:^|\s)[1-3][.、)]/gm) || []
  ).length;
  corpusAccum.ie += clamp(corpusScore.structural.exclaimRatio * 0.24, 0, 0.28);
  corpusAccum.tf +=
    clamp(corpusScore.structural.contrastRatio * 0.16, 0, 0.22) -
    clamp(corpusScore.structural.exclaimRatio * 0.14, 0, 0.18);
  corpusAccum.pj +=
    clamp((corpusListMarkers * 0.24) / corpusNormBase, 0, 0.32) -
    clamp(corpusScore.structural.questionRatio * 0.22, 0, 0.26) -
    clamp(corpusScore.structural.contrastRatio * 0.08, 0, 0.12);

  const cleanCorpusAxis: AxisScores = {
    ie: clamp(Math.tanh(corpusAccum.ie * 0.85), -0.92, 0.92),
    ns: clamp(Math.tanh(corpusAccum.ns * 0.85), -0.92, 0.92),
    tf: clamp(Math.tanh(corpusAccum.tf * 0.85), -0.92, 0.92),
    pj: clamp(Math.tanh(corpusAccum.pj * 0.85), -0.92, 0.92),
  };

  const weightedAxis: AxisScores = { ie: 0, ns: 0, tf: 0, pj: 0 };
  let weightedEmo = 0;
  scored.forEach(({ raw }, idx) => {
    const w = normWeights[idx];
    weightedAxis.ie += raw.axis.ie * w;
    weightedAxis.ns += raw.axis.ns * w;
    weightedAxis.tf += raw.axis.tf * w;
    weightedAxis.pj += raw.axis.pj * w;
    weightedEmo += raw.emotionalScore * w;
  });

  const fusedAxis: AxisScores = {
    ie: clamp(weightedAxis.ie * 0.65 + cleanCorpusAxis.ie * 0.35, -0.94, 0.94),
    ns: clamp(weightedAxis.ns * 0.65 + cleanCorpusAxis.ns * 0.35, -0.94, 0.94),
    tf: clamp(weightedAxis.tf * 0.65 + cleanCorpusAxis.tf * 0.35, -0.94, 0.94),
    pj: clamp(weightedAxis.pj * 0.65 + cleanCorpusAxis.pj * 0.35, -0.94, 0.94),
  };

  const maxAxisMag = Math.max(
    Math.abs(fusedAxis.ie),
    Math.abs(fusedAxis.ns),
    Math.abs(fusedAxis.tf),
    Math.abs(fusedAxis.pj)
  );
  const totalChars = Math.max(1, corpusScore.structural.charCount);
  const signalWeak =
    maxAxisMag < 0.08 || (aggTotalLexicalHits === 0 && maxAxisMag < 0.14);

  const sufficiency = buildSufficiency(
    totalChars,
    validEntries.length,
    aggTotalLexicalHits,
    corpusScore.structural.cjkRatio,
    signalWeak
  );

  // Calibrated temperature: low-sufficiency or weak signals get flatter, humbler distributions
  const finalTemp =
    signalWeak ? 0.92 : sufficiency.level === "low" ? 0.74 : sufficiency.level === "medium" ? 0.58 : 0.5;
  const probabilities = axisToProbabilities(fusedAxis, finalTemp);
  const top3 = probabilities.slice(0, 3);
  const finalTopMbti = top3[0].mbti;
  const jungianScores = axisToJungianScores(fusedAxis, probabilities, corpusScore.directFunctionBias);

  const emotionalSensitivity = buildEmotionalSnapshot(
    weightedEmo * 0.6 + corpusScore.emotionalScore * 0.4
  );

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
    lexicalHitCount: raw.totalLexicalHits,
    attributions: computeSentenceAttributions(
      entry.answer,
      raw,
      finalTopMbti,
      idx,
      entry.questionText
    ),
  }));

  const fingerprints: LinguisticFingerprint[] = LEXICON_RULES.map((rule) => {
    const hits = aggRuleHits[rule.key] ?? 0;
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

  fingerprints.push(
    {
      key: "lexical_diversity",
      label: "用词变化度",
      enLabel: "Lexical Variety (MATTR)",
      value: Math.round(clamp(corpusScore.structural.mattr * 100, 20, 96)),
      rawDisplay: `MATTR ${Math.round(corpusScore.structural.mattr * 100)}%`,
      axisHint: "N/S",
      direction: corpusScore.structural.mattr > 0.84 ? "词汇跨度丰富" : "用词凝练集中",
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
    engineName: "LexiStat-Calibrated v2 (Negation + MATTR + Fixed-LOSO)",
    latencyMs: Math.max(4, Math.round(t1 - t0)),
    totalChars,
    sentenceCount: totalSentences,
    axisScores: fusedAxis,
    probabilities,
    top3,
    jungianScores,
    fingerprints,
    perQuestion,
    signalWeak,
    lexicalHitCount: aggTotalLexicalHits,
    cjkRatio: Number(corpusScore.structural.cjkRatio.toFixed(2)),
    sufficiency,
    emotionalSensitivity,
  };
}

/**
 * Adaptive fusion between Engine 1 (Stylometry) and Engine 2 (Independent Blind LLM Semantics).
 * - Dynamically gates Engine 1 weight [0.08, 0.34] based on sample length, lexical hit density, and signal strength.
 * - Derives fusedProbabilities strictly from fusedAxis to guarantee 100% Axis-Quadrant <-> Top-1 coherence.
 * - Computes an honest 0..100% inter-engine consensus combining Euclidean proximity and directional cosine similarity.
 */
export function fuseDualEngines(
  engine1: StylometricEngineResult,
  semanticAxis?: AxisScores,
  semanticProbs?: Array<{ mbti: MbtiCode; probability: number }>,
  semanticJungian?: Record<CognitiveFunction, number>,
  semanticEmotion?: EmotionalSensitivitySnapshot
): {
  fusedAxis: AxisScores;
  fusedProbabilities: Array<{ mbti: MbtiCode; probability: number }>;
  fusedJungian: Record<CognitiveFunction, number>;
  consensusScore: number;
  divergenceNote: string;
  fusionWeights: { engine1: number; engine2: number };
  axisFusionWeights: Record<keyof AxisScores, { engine1: number; engine2: number }>;
  sufficiency: SignalSufficiency;
  emotionalSensitivity: EmotionalSensitivitySnapshot;
  signalWeak: boolean;
  borderlineAxes: Array<keyof AxisScores>;
} {
  const defaultSufficiency =
    engine1.sufficiency ??
    buildSufficiency(
      engine1.totalChars,
      engine1.perQuestion.length,
      engine1.lexicalHitCount ?? 4,
      engine1.cjkRatio ?? 1,
      Boolean(engine1.signalWeak)
    );
  const defaultEmotion = engine1.emotionalSensitivity ?? buildEmotionalSnapshot(0);

  if (!semanticAxis || !semanticProbs || semanticProbs.length === 0) {
    const borderlineOnly1 = (["ie", "ns", "tf", "pj"] as Array<keyof AxisScores>).filter(
      (k) => Math.abs(engine1.axisScores[k]) < 0.2
    );
    return {
      fusedAxis: engine1.axisScores,
      fusedProbabilities: engine1.probabilities,
      fusedJungian: engine1.jungianScores,
      consensusScore: 100,
      divergenceNote: engine1.signalWeak
        ? "当前文本的字面偏好信号较均衡；补充更多日常决策细节或在「AI 深度解读设置」开启深度语义分析后，可获得更清晰的判断。"
        : "当前展示即时文风分析结果；在左下角「AI 深度解读设置」开启 AI 服务后，可解锁独立双盲的深层语义互验与表里对照。",
      fusionWeights: { engine1: 1, engine2: 0 },
      axisFusionWeights: {
        ie: { engine1: 1, engine2: 0 },
        ns: { engine1: 1, engine2: 0 },
        tf: { engine1: 1, engine2: 0 },
        pj: { engine1: 1, engine2: 0 },
      },
      sufficiency: defaultSufficiency,
      emotionalSensitivity: defaultEmotion,
      signalWeak: Boolean(engine1.signalWeak),
      borderlineAxes: borderlineOnly1,
    };
  }

  // Per-axis reliability-calibrated gating:
  // Calibrated to real-human Essays held-out AUC (NS strongest, IE/TF moderate, PJ noisiest on linear probe)
  // so Engine 1 serves as an honest calibrated prior & style mirror without overriding frontier LLM reasoning on noisy axes.
  const lenFactor = clamp(Math.log1p(engine1.totalChars) / Math.log1p(360), 0.48, 1.08);
  const hits = engine1.lexicalHitCount ?? 0;

  const axisFusionWeights = {} as Record<keyof AxisScores, { engine1: number; engine2: number }>;
  if (engine1.vectorEnhanced) {
    const qFactor = clamp(Math.log1p(engine1.perQuestion.length) / Math.log1p(8), 0.72, 1.1);
    const weakDamp = engine1.signalWeak ? 0.65 : 1.0;
    const perAxisCap: Record<keyof AxisScores, { base: number; min: number; max: number }> = {
      ns: { base: 0.28, min: 0.14, max: 0.32 },
      tf: { base: 0.22, min: 0.11, max: 0.26 },
      ie: { base: 0.20, min: 0.10, max: 0.24 },
      pj: { base: 0.12, min: 0.06, max: 0.15 },
    };
    for (const k of ["ie", "ns", "tf", "pj"] as const) {
      const spec = perAxisCap[k];
      const e1w = Number(clamp(spec.base * lenFactor * qFactor * weakDamp, spec.min, spec.max).toFixed(3));
      axisFusionWeights[k] = { engine1: e1w, engine2: Number((1 - e1w).toFixed(3)) };
    }
  } else {
    const hitFactor = engine1.signalWeak
      ? 0.35
      : clamp(Math.log1p(hits) / Math.log1p(12), 0.35, 1.05);
    const perAxisLexBase: Record<keyof AxisScores, number> = {
      ns: 0.24,
      tf: 0.24,
      ie: 0.21,
      pj: 0.18,
    };
    for (const k of ["ie", "ns", "tf", "pj"] as const) {
      const e1w = Number(clamp(perAxisLexBase[k] * lenFactor * hitFactor, 0.07, 0.28).toFixed(3));
      axisFusionWeights[k] = { engine1: e1w, engine2: Number((1 - e1w).toFixed(3)) };
    }
  }

  const w1 = Number(
    (
      (axisFusionWeights.ie.engine1 +
        axisFusionWeights.ns.engine1 +
        axisFusionWeights.tf.engine1 +
        axisFusionWeights.pj.engine1) /
      4
    ).toFixed(3)
  );
  const w2 = Number((1 - w1).toFixed(3));

  const fusedAxis: AxisScores = {
    ie: clamp(
      engine1.axisScores.ie * axisFusionWeights.ie.engine1 +
        semanticAxis.ie * axisFusionWeights.ie.engine2,
      -0.95,
      0.95
    ),
    ns: clamp(
      engine1.axisScores.ns * axisFusionWeights.ns.engine1 +
        semanticAxis.ns * axisFusionWeights.ns.engine2,
      -0.95,
      0.95
    ),
    tf: clamp(
      engine1.axisScores.tf * axisFusionWeights.tf.engine1 +
        semanticAxis.tf * axisFusionWeights.tf.engine2,
      -0.95,
      0.95
    ),
    pj: clamp(
      engine1.axisScores.pj * axisFusionWeights.pj.engine1 +
        semanticAxis.pj * axisFusionWeights.pj.engine2,
      -0.95,
      0.95
    ),
  };

  const maxFusedMag = Math.max(
    Math.abs(fusedAxis.ie),
    Math.abs(fusedAxis.ns),
    Math.abs(fusedAxis.tf),
    Math.abs(fusedAxis.pj)
  );
  const signalWeak = maxFusedMag < 0.09;

  // Derive fusedProbabilities directly from fusedAxis so Top-1 NEVER contradicts the 4-axis spectrum
  const temp =
    signalWeak
      ? 0.86
      : defaultSufficiency.level === "low"
        ? 0.66
        : defaultSufficiency.level === "medium"
          ? 0.54
          : 0.48;
  const fusedProbabilities = axisToProbabilities(fusedAxis, temp);

  // Structured Residual Jungian Fusion:
  // Anchor on Bayesian canonical stack expectation of fusedAxis, then apply mean-centered bounded residuals
  // from Engine 2 (±14) and Engine 1 (±4). Eliminates LLM global score inflation while preserving individual nuances.
  const stackBaseline = axisToJungianScores(fusedAxis, fusedProbabilities);
  const e2Baseline = axisToJungianScores(semanticAxis, semanticProbs);
  const e1Baseline = axisToJungianScores(engine1.axisScores, engine1.probabilities);
  const e2MeanShift = semanticJungian
    ? ALL_FUNCTIONS.reduce((acc, fn) => acc + ((semanticJungian[fn] ?? e2Baseline[fn]) - e2Baseline[fn]), 0) /
      ALL_FUNCTIONS.length
    : 0;

  const fusedJungian = {} as Record<CognitiveFunction, number>;
  for (const fn of ALL_FUNCTIONS) {
    const v1 = engine1.jungianScores[fn] ?? e1Baseline[fn];
    const v2Raw = semanticJungian?.[fn] ?? e2Baseline[fn];
    const v2Centered = v2Raw - e2MeanShift;
    const e2Residual = clamp((v2Centered - e2Baseline[fn]) * 0.65, -14, 14);
    const e1Residual = clamp((v1 - e1Baseline[fn]) * 0.25, -4, 4);
    fusedJungian[fn] = Math.round(clamp(stackBaseline[fn] + e2Residual + e1Residual, 12, 96));
  }

  const borderlineAxes = (["ie", "ns", "tf", "pj"] as Array<keyof AxisScores>).filter(
    (k) => Math.abs(fusedAxis[k]) < 0.2
  );

  // Honest 0..100% inter-engine consensus (proximity + directional cosine + per-axis polarity agreement, damped when multiple axes hover near zero)
  const v1Arr = [engine1.axisScores.ie, engine1.axisScores.ns, engine1.axisScores.tf, engine1.axisScores.pj];
  const v2Arr = [semanticAxis.ie, semanticAxis.ns, semanticAxis.tf, semanticAxis.pj];
  const dist = Math.sqrt(
    v1Arr.reduce((acc, val, i) => acc + Math.pow(val - v2Arr[i], 2), 0)
  );
  const proxScore = clamp(1 - dist / 3.4, 0, 1);

  let signAgreeSum = 0;
  for (let i = 0; i < 4; i++) {
    const a = v1Arr[i];
    const b = v2Arr[i];
    if (Math.abs(a) < 0.08 || Math.abs(b) < 0.08) {
      // One or both engines lacked directional certainty on this axis -> neutral 0.5 instead of artificial 1.0 agreement
      signAgreeSum += 0.5;
    } else if (Math.sign(a) === Math.sign(b)) {
      signAgreeSum += 1.0;
    }
  }
  const signAgreement = signAgreeSum / 4;

  const norm1 = Math.sqrt(v1Arr.reduce((acc, x) => acc + x * x, 0));
  const norm2 = Math.sqrt(v2Arr.reduce((acc, x) => acc + x * x, 0));
  let consensusRaw: number;
  if (norm1 > 0.12 && norm2 > 0.12) {
    const dot = v1Arr.reduce((acc, val, i) => acc + val * v2Arr[i], 0);
    const cosSim = clamp((dot / (norm1 * norm2) + 1) / 2, 0, 1);
    consensusRaw = 0.45 * proxScore + 0.35 * cosSim + 0.2 * signAgreement;
  } else {
    consensusRaw = 0.65 * proxScore + 0.35 * signAgreement;
  }
  if (borderlineAxes.length >= 2) {
    consensusRaw *= 1 - 0.06 * (borderlineAxes.length - 1);
  }
  const consensusScore = Math.round(clamp(consensusRaw * 100, 0, 99));

  const e1Top = engine1.top3[0].mbti;
  const e2Top = axisToQuadrantMbti(semanticAxis);
  const fusedTop = fusedProbabilities[0].mbti;

  const axisNameMap: Record<keyof AxisScores, string> = {
    ie: "内倾/外倾",
    ns: "实感/直觉",
    tf: "情感/思考",
    pj: "感知/判断",
  };
  const gaps: Array<{ label: string; gap: number }> = [
    { label: axisNameMap.ie, gap: Math.abs(engine1.axisScores.ie - semanticAxis.ie) },
    { label: axisNameMap.ns, gap: Math.abs(engine1.axisScores.ns - semanticAxis.ns) },
    { label: axisNameMap.tf, gap: Math.abs(engine1.axisScores.tf - semanticAxis.tf) },
    { label: axisNameMap.pj, gap: Math.abs(engine1.axisScores.pj - semanticAxis.pj) },
  ].sort((a, b) => b.gap - a.gap);

  let divergenceNote: string;
  const verifyLabel = engine1.vectorEnhanced
    ? "语义向量 × 深度推理独立双盲互验"
    : "独立双盲互验";
  if (engine1.signalWeak && !engine1.vectorEnhanced) {
    divergenceNote = `字面用词整体偏克制中性，本次判断主要依据你观点背后的深层思考路径，综合指向 ${fusedTop}（${MBTI_PROFILES[fusedTop].title}）。`;
  } else if (e1Top === e2Top) {
    divergenceNote = `表里一致（${verifyLabel}）：你的表达风格与观点背后的深层思路不约而同指向 ${e1Top}（${MBTI_PROFILES[e1Top].title}），外在表达与内在取向高度合拍。`;
  } else {
    divergenceNote = `有趣的表里反差（${verifyLabel}）：表达特征更接近 ${e1Top}，而观点背后的核心思路更像 ${e2Top}（主要分歧在「${gaps[0].label}」），综合加权后落点为 ${fusedTop}。`;
  }

  if (borderlineAxes.length >= 2 && !signalWeak) {
    const borderNames = borderlineAxes.map((k) => axisNameMap[k]).join("、");
    divergenceNote += ` 其中「${borderNames}」处于近中轴弹性区，Top-3 及同象限近邻类型均具较高参考价值。`;
  }

  const emotionalSensitivity = semanticEmotion
    ? buildEmotionalSnapshot(
        defaultEmotion.score * w1 + semanticEmotion.score * w2,
        semanticEmotion.note
      )
    : defaultEmotion;

  return {
    fusedAxis,
    fusedProbabilities,
    fusedJungian,
    consensusScore,
    divergenceNote,
    fusionWeights: { engine1: w1, engine2: w2 },
    axisFusionWeights,
    sufficiency: defaultSufficiency,
    emotionalSensitivity,
    signalWeak,
    borderlineAxes,
  };
}
