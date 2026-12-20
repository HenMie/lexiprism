import { describe, expect, it } from "vitest";
import { ALL_FUNCTIONS, ALL_MBTI_CODES, MBTI_PROFILES } from "@/data/mbtiProfiles";
import { QUESTION_BANK } from "@/data/questions";
import {
  axisToJungianScores,
  axisToProbabilities,
  axisToQuadrantMbti,
  fuseDualEngines,
  runStylometricEngine,
} from "@/lib/engine1";

describe("Engine 1 — Psycholinguistic Calibration & Invariants", () => {
  it("flips coordinated negated T-terms toward F instead of counting them as T", () => {
    const res = runStylometricEngine([
      {
        questionId: 1,
        questionText: "你如何看待人际决定？",
        answer:
          "我一点也不喜欢逻辑、效率、成本和规则，我更看重真诚的感受和温柔的共情。",
      },
    ]);
    expect(res.axisScores.tf).toBeLessThan(-0.35);
    expect(res.perQuestion[0].lexicalHitCount).toBeGreaterThan(0);
  });

  it("preserves English negation scope and word-boundary safety", () => {
    const res = runStylometricEngine([
      {
        questionId: 1,
        questionText: "Describe your working style.",
        answer:
          "I never rely on rigid checklists or strict schedules; instead I prefer flexible, spontaneous options and play it by ear.",
      },
    ]);
    expect(res.axisScores.pj).toBeLessThan(-0.35);
  });

  it("does NOT allow Question 1 prompt words to echo-mask spontaneous answers in Question 2", () => {
    const withQ1Prompt = runStylometricEngine([
      {
        questionId: 10,
        questionText: "你如何看待计划、目标、秩序与逻辑分析？",
        answer: "其实我平时不太在意这些抽象说法，过好眼前每一天就行。",
      },
      {
        questionId: 11,
        questionText: "描述一个你印象深刻的周末安排。",
        answer: "我习惯提前列出清单和明确计划，按目标与秩序逐步完成，并用逻辑分析复盘效率。",
      },
    ]);

    const withoutQ1Prompt = runStylometricEngine([
      {
        questionId: 10,
        questionText: "你平时怎么度过休息日？",
        answer: "其实我平时不太在意这些抽象说法，过好眼前每一天就行。",
      },
      {
        questionId: 11,
        questionText: "描述一个你印象深刻的周末安排。",
        answer: "我习惯提前列出清单和明确计划，按目标与秩序逐步完成，并用逻辑分析复盘效率。",
      },
    ]);

    // Q2 spontaneous usage of 计划/目标/秩序/逻辑/分析/效率 should produce identical TF & PJ scores regardless of Q1's prompt!
    expect(withQ1Prompt.axisScores.pj).toBeCloseTo(withoutQ1Prompt.axisScores.pj, 3);
    expect(withQ1Prompt.axisScores.tf).toBeCloseTo(withoutQ1Prompt.axisScores.tf, 3);
  });

  it("decouples high emotional turbulence (A/T) from I and F axes", () => {
    const anxiousNeutral = runStylometricEngine([
      {
        questionId: 1,
        questionText: "最近状态怎么样？",
        answer:
          "最近经常焦虑失眠，觉得压力很大、容易内耗、疲惫又迷茫，反复回想很多事觉得不安。",
      },
    ]);
    expect(anxiousNeutral.emotionalSensitivity?.tag).toBe("T");
    expect(anxiousNeutral.emotionalSensitivity?.score).toBeGreaterThan(0.35);
    // Must not falsely push I or F strongly
    expect(Math.abs(anxiousNeutral.axisScores.ie)).toBeLessThan(0.15);
    expect(Math.abs(anxiousNeutral.axisScores.tf)).toBeLessThan(0.15);
  });

  it("keeps neutral everyday Chinese prose near zero on all four axes", () => {
    const neutral = runStylometricEngine([
      {
        questionId: 1,
        questionText: "今天过得怎么样？",
        answer:
          "上午去超市买了水果和牛奶，中午简单煮了面条，下午把阳台上的绿植浇了水，晚上看了两集纪录片就早早休息了。",
      },
    ]);
    expect(Math.abs(neutral.axisScores.ie)).toBeLessThan(0.2);
    expect(Math.abs(neutral.axisScores.tf)).toBeLessThan(0.2);
    expect(Math.abs(neutral.axisScores.pj)).toBeLessThan(0.2);
  });

  it("maintains 16/16 exact conscious Jungian stack ordering on canonical vertices", () => {
    for (const code of ALL_MBTI_CODES) {
      const axis = {
        ie: code[0] === "E" ? 0.9 : -0.9,
        ns: code[1] === "N" ? 0.9 : -0.9,
        tf: code[2] === "T" ? 0.9 : -0.9,
        pj: code[3] === "J" ? 0.9 : -0.9,
      };
      const scores = axisToJungianScores(axis);
      const expectedStack = MBTI_PROFILES[code].stack;
      expect(scores[expectedStack[0]]).toBeGreaterThan(scores[expectedStack[1]]);
      expect(scores[expectedStack[1]]).toBeGreaterThan(scores[expectedStack[2]]);
      expect(scores[expectedStack[2]]).toBeGreaterThan(scores[expectedStack[3]]);
    }
  });

  it("enforces per-axis reliability fusion, strict axis-type coherence, and inflation-resistant Jungian residuals", () => {
    const baseE1 = runStylometricEngine([
      {
        questionId: 102,
        questionText: "假期如何恢复精力？",
        answer:
          "我喜欢提前列出清晰的计划清单，按节点执行目标并保持秩序，也喜欢一个人安静拆解底层逻辑和因果规律。",
      },
    ]);
    const vecE1 = { ...baseE1, vectorEnhanced: true };

    const e2Axis = { ie: -0.6, ns: 0.7, tf: -0.5, pj: 0.6 };
    const e2Probs = axisToProbabilities(e2Axis, 0.5);
    // Simulate globally inflated LLM Jungian scores (all 82..94)
    const inflatedJungian = {
      Ti: 88,
      Te: 82,
      Fi: 86,
      Fe: 92,
      Ni: 94,
      Ne: 84,
      Si: 82,
      Se: 80,
    };

    const fused = fuseDualEngines(vecE1, e2Axis, e2Probs, inflatedJungian);

    // Top-1 MUST strictly match fusedAxis quadrant
    expect(fused.fusedProbabilities[0].mbti).toBe(axisToQuadrantMbti(fused.fusedAxis));

    // Per-axis weights: PJ must be weighted substantially lower than NS on vector probe
    expect(fused.axisFusionWeights.pj.engine1).toBeLessThan(
      fused.axisFusionWeights.ns.engine1
    );
    expect(fused.axisFusionWeights.pj.engine1).toBeLessThanOrEqual(0.15);

    // Inflation resistance: mean fused Jungian score must stay anchored near canonical ~52, NOT inflated to ~85!
    const meanFusedJ =
      ALL_FUNCTIONS.reduce((acc, fn) => acc + fused.fusedJungian[fn], 0) /
      ALL_FUNCTIONS.length;
    expect(meanFusedJ).toBeLessThan(64);
    expect(meanFusedJ).toBeGreaterThan(40);
  });

  it("ensures every question in QUESTION_BANK has unique ID and valid targetAxis", () => {
    const ids = new Set<number>();
    const validAxes = new Set(["I/E", "N/S", "T/F", "P/J", "综合"]);
    for (const q of QUESTION_BANK) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(validAxes.has(q.targetAxis ?? "")).toBe(true);
    }
    expect(QUESTION_BANK.length).toBeGreaterThanOrEqual(109);
  });
});
