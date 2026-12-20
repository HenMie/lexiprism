export type MbtiCode =
  | "INTJ" | "INTP" | "ENTJ" | "ENTP"
  | "INFJ" | "INFP" | "ENFJ" | "ENFP"
  | "ISTJ" | "ISFJ" | "ESTJ" | "ESFJ"
  | "ISTP" | "ISFP" | "ESTP" | "ESFP";

export type Temperament = "NT" | "NF" | "SJ" | "SP";

export type CognitiveFunction = "Ti" | "Te" | "Fi" | "Fe" | "Ni" | "Ne" | "Si" | "Se";

export type AnalysisMode = "qa" | "style";

export type QuestionCategory =
  | "价值伦理"
  | "存在思辨"
  | "关系边界"
  | "感官叙事"
  | "自我镜映";

export interface QuestionItem {
  id: number;
  text: string;
  desc?: string;
  category: QuestionCategory;
  isStandard?: boolean;
  quickPreset?: boolean;
}

export interface AxisScores {
  /** -1 = strong I, +1 = strong E */
  ie: number;
  /** -1 = strong S, +1 = strong N */
  ns: number;
  /** -1 = strong F, +1 = strong T */
  tf: number;
  /** -1 = strong P, +1 = strong J */
  pj: number;
}

export interface LinguisticFingerprint {
  key: string;
  label: string;
  enLabel: string;
  value: number; // 0..100 normalized
  rawDisplay: string;
  axisHint: "I/E" | "N/S" | "T/F" | "P/J";
  direction: string;
}

export interface SentenceAttribution {
  id: string;
  sentence: string;
  start: number;
  end: number;
  /** Shift caused by removing this sentence (positive = pushes toward E/N/T/J, negative = pushes toward I/S/F/P) */
  axisDeltas: AxisScores;
  /** Per-type LIME/LOSO linear weight deltas */
  mbtiWeights: Array<{ mbti: MbtiCode; weight: number }>;
  dominantFunction: CognitiveFunction;
  dominantMbti: MbtiCode;
  /** Magnitude 0..1 for heatmap opacity */
  strength: number;
  /** Positive pushes toward final top-1 type, negative pulls away */
  polarityTowardTop1: "support" | "oppose" | "neutral";
  rationaleTag: string;
}

export interface QuestionAnalysisSnapshot {
  questionId: number;
  questionText: string;
  answer: string;
  charCount: number;
  entropy: number;
  weightInFusion: number;
  topMbti: MbtiCode;
  topProbability: number;
  probabilities: Array<{ mbti: MbtiCode; probability: number }>;
  axisScores: AxisScores;
  attributions: SentenceAttribution[];
}

export interface StylometricEngineResult {
  engineName: string;
  latencyMs: number;
  totalChars: number;
  sentenceCount: number;
  axisScores: AxisScores;
  probabilities: Array<{ mbti: MbtiCode; probability: number }>;
  top3: Array<{ mbti: MbtiCode; probability: number }>;
  jungianScores: Record<CognitiveFunction, number>;
  fingerprints: LinguisticFingerprint[];
  perQuestion: QuestionAnalysisSnapshot[];
}

export interface SemanticEvidenceItem {
  quote: string;
  questionIndex: number;
  cognitiveFunction: CognitiveFunction;
  axis: "I/E" | "N/S" | "T/F" | "P/J";
  direction: string;
  insight: string;
}

export interface SemanticEngineResult {
  status: "ready" | "skipped" | "error";
  modelUsed?: string;
  latencyMs?: number;
  errorMessage?: string;
  primaryMbti?: MbtiCode;
  axisScores?: AxisScores;
  probabilities?: Array<{ mbti: MbtiCode; probability: number }>;
  jungianScores?: Record<CognitiveFunction, number>;
  headline?: string;
  deepNarrative?: string;
  surfaceVsCoreAnalysis?: string;
  blindSpotReflection?: string;
  evidence?: SemanticEvidenceItem[];
}

export interface FusedReport {
  id: string;
  createdAt: number;
  mode: AnalysisMode;
  qaLength?: 5 | 10;
  isDemo?: boolean;
  topMbti: MbtiCode;
  top3: Array<{ mbti: MbtiCode; probability: number }>;
  fusedProbabilities: Array<{ mbti: MbtiCode; probability: number }>;
  fusedAxis: AxisScores;
  fusedJungian: Record<CognitiveFunction, number>;
  /** 0..100 agreement between Engine 1 and Engine 2 */
  consensusScore: number;
  divergenceNote: string;
  engine1: StylometricEngineResult;
  engine2: SemanticEngineResult;
  selfReportMbti?: MbtiCode;
}

export interface LlmClientConfig {
  enabled: boolean;
  useCustomKey: boolean;
  apiBase: string;
  apiKey: string;
  model: string;
}

export interface DraftState {
  v: 3;
  mode: AnalysisMode;
  qaLength: 5 | 10;
  order: number[];
  answersByQuestion: Record<number, string>;
  current: number;
  styleText: string;
  updatedAt: number;
}
