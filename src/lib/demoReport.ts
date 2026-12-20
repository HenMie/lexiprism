import {
  axisToProbabilities,
  fuseDualEngines,
  runStylometricEngine,
  type AnalyzeEntryInput,
} from "./engine1";
import type { FusedReport, SemanticEngineResult } from "@/types/aimbti";

const DEMO_ENTRIES: AnalyzeEntryInput[] = [
  {
    questionId: 0,
    questionText: "你觉得人性本善还是本恶？",
    answer:
      "如果必须给一个判断，我觉得「本善」和「本恶」都是拿后天的道德标尺去倒推生物本能，问题本身的前提就有点错位。人性最初更像一套为了在不确定环境里存活下来的动态算法：在资源稀缺时自保，在长期重复博弈里演化出共情与合作。所以与其争论出厂设置是善还是恶，不如看制度和边界条件究竟在奖励哪一种行为。不过换个角度看，人们之所以反复追问这个问题，大概也是因为心里还留着对「无条件善意」的隐秘期待。",
  },
  {
    questionId: 5,
    questionText: "你对「特修斯之船」问题的观点是什么？",
    answer:
      "我倾向于认为，所谓「同一艘船」从来不是指木板分子集合不变，而是指它在时间轴上的结构连续性与功能映射没有断裂。哪怕所有零件都被替换，只要它的航行记录、维护谱系与社会契约仍然延续，它就是同一艘船；至于用旧木板重新拼出来的那艘，充其量是一次怀旧拷贝。人其实也一样，五年前的我几乎和今天换了一遍细胞与观念，但我依然认领那个连续的自我模型。",
  },
  {
    questionId: 9,
    questionText: "描述一个能让你感到安心或充满能量的具体场景，写出至少三个感官细节。",
    answer:
      "下雨的深夜独自坐在书桌前，窗外隔着双层玻璃传来低频而均匀的雨声，台灯只照亮笔记本和一小块桌面，其余房间都沉在安静的阴影里。手里握着一杯微烫的乌龙茶，空气里有纸张和微微潮湿的尘土气息。那种时刻不需要应付任何寒暄，也不必立刻给出结论，白天的信息碎片可以在脑子里慢下来，自己慢慢归档成清晰的骨架。",
  },
];

const DEMO_SEMANTIC_AXIS = {
  ie: -0.62,
  ns: 0.72,
  tf: 0.56,
  pj: -0.44,
};

const DEMO_ENGINE2: SemanticEngineResult = {
  status: "ready",
  modelUsed: "lexiprism-demo-preview",
  latencyMs: 1420,
  primaryMbti: "INTP",
  axisScores: DEMO_SEMANTIC_AXIS,
  probabilities: axisToProbabilities(DEMO_SEMANTIC_AXIS, 0.48),
  jungianScores: {
    Ti: 89,
    Ne: 82,
    Ni: 64,
    Te: 58,
    Si: 52,
    Fi: 46,
    Fe: 34,
    Se: 29,
  },
  headline: "先拆前提再给结论的安静系统解构者",
  summary: undefined,
  deepNarrative:
    "你的文字透出很清晰的内倾思考（Ti）底色：面对开放议题时，你不急着选边站队，而是习惯先退一步看清问题本身的前提是否合理（「问题本身的前提就有点错位」「不是指木板不变，而是结构连续性」）。外倾直觉（Ne）紧随其后为你补上第二视角，让观点既锋利又留有余地。而在恢复精力的方式上，你很需要安静无打扰的独处时刻，让白天吸收的零散信息在脑海里慢慢沉淀、理顺。",
  surfaceVsCoreAnalysis:
    "你的行文条理清晰、判断边界明确，因此在字面文风上带有几分 INTJ 的笃定感；但回到观点本身，你更在意先追问前提是否成立、为结论留出开放的余地——这正是典型的 INTP 思维底色。外在表达显得干脆，内在思考却始终保持松弛与好奇。",
  blindSpotReflection:
    "习惯先核对前提，加上外倾情感（Fe）相对慢热，容易让你在需要立刻共情或快速表态的对话里显得有些抽离——当对方只是想被听见、被安抚时，你可能会下意识开始拆解这件事的因果。试着在给出理性分析之前，先轻轻接住对方的感受。",
  evidence: [
    {
      quote: "问题本身的前提就有点错位",
      questionIndex: 0,
      cognitiveFunction: "Ti",
      axis: "T/F",
      direction: "偏向 T 逻辑拆解",
      insight: "典型的 Ti 习惯：先质疑问题本身的定义是否准确，而不是顺着既定选项直接站队。",
    },
    {
      quote: "不过换个角度看，人们之所以反复追问这个问题，大概也是因为心里还留着对「无条件善意」的隐秘期待",
      questionIndex: 0,
      cognitiveFunction: "Ne",
      axis: "N/S",
      direction: "偏向 N 多维视角",
      insight: "在冷静拆解之外主动换个角度看人的心理动机，体现出 Ne 的开放与发散。",
    },
    {
      quote: "所谓「同一艘船」从来不是指木板分子集合不变，而是指它在时间轴上的结构连续性与功能映射没有断裂",
      questionIndex: 1,
      cognitiveFunction: "Ti",
      axis: "N/S",
      direction: "偏向 N 抽象提炼",
      insight: "迅速把经典悖论提炼成「结构连续性」这一核心概念，很看重底层逻辑是否自洽。",
    },
    {
      quote: "那种时刻不需要应付任何寒暄，也不必立刻给出结论，白天的信息碎片可以在脑子里慢下来",
      questionIndex: 2,
      cognitiveFunction: "Si",
      axis: "I/E",
      direction: "偏向 I 独处充电",
      insight: "独处对你来说不只是躲开社交消耗，更是让思绪慢下来、自行整理归位的重要空间。",
    },
  ],
} as SemanticEngineResult;

export function createDemoReport(): FusedReport {
  const engine1 = runStylometricEngine(DEMO_ENTRIES);
  const fusion = fuseDualEngines(
    engine1,
    DEMO_ENGINE2.axisScores,
    DEMO_ENGINE2.probabilities,
    DEMO_ENGINE2.jungianScores
  );

  return {
    id: "demo-intp-lexiprism",
    createdAt: Date.now(),
    mode: "qa",
    qaLength: 5,
    isDemo: true,
    topMbti: fusion.fusedProbabilities[0].mbti,
    top3: fusion.fusedProbabilities.slice(0, 3),
    fusedProbabilities: fusion.fusedProbabilities,
    fusedAxis: fusion.fusedAxis,
    fusedJungian: fusion.fusedJungian,
    consensusScore: fusion.consensusScore,
    divergenceNote: fusion.divergenceNote,
    engine1,
    engine2: DEMO_ENGINE2,
  };
}
