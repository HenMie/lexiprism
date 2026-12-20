import { describe, expect, it } from "vitest";
import {
  computeVectorLosoDeltas,
  EXPECTED_EMBEDDING_DIM,
  getNeutralCalibrationShift,
  scoreEmbeddingVector,
  selectRoundRobinSentences,
} from "@/lib/embeddingClassifier";
import { runStylometricEngine } from "@/lib/engine1";

describe("Embedding Linear Probe — Neutral Calibration, Round-Robin & Vector-LOSO", () => {
  it("applies positive logit calibration on IE to counter -0.26 neutral holdout skew", () => {
    const ieShift = getNeutralCalibrationShift("ie");
    const pjShift = getNeutralCalibrationShift("pj");
    expect(ieShift).toBeGreaterThan(0.2);
    expect(Math.abs(pjShift)).toBeLessThan(0.02);

    // Monotonicity check: shifting neutral baseline increases IE score cleanly
    const vec = new Array<number>(EXPECTED_EMBEDDING_DIM).fill(0);
    vec[0] = 1;
    const uncentered = scoreEmbeddingVector(vec, { applyNeutralCentering: false })!;
    const centered = scoreEmbeddingVector(vec, { applyNeutralCentering: true })!;
    expect(centered.axis.ie).toBeGreaterThan(uncentered.axis.ie);
  });

  it("distributes sentence embedding budget round-robin across ALL 10 questions", () => {
    const entries = Array.from({ length: 10 }, (_, idx) => ({
      questionId: idx,
      questionText: `题目 ${idx + 1}`,
      answer: `这是第 ${idx + 1} 题的第一句较长回答内容。这是第 ${idx + 1} 题的第二句补充说明内容。这是第 ${idx + 1} 题的第三句额外细节内容。这是第 ${idx + 1} 题的第四句总结看法内容。`,
    }));
    const base = runStylometricEngine(entries);
    const picked = selectRoundRobinSentences(base.perQuestion, 20);
    expect(picked.length).toBe(20);

    // Every single question (q0..q9) MUST receive exactly 2 sentences under round-robin!
    const perQCounts = new Map<number, number>();
    for (const item of picked) {
      const m = item.attrId.match(/^q(\d+)-/);
      const qIdx = Number(m?.[1] ?? -1);
      perQCounts.set(qIdx, (perQCounts.get(qIdx) ?? 0) + 1);
    }
    expect(perQCounts.size).toBe(10);
    for (let q = 0; q < 10; q++) {
      expect(perQCounts.get(q)).toBe(2);
    }
  });

  it("computes valid Vector-LOSO marginal deltas where identical sentences have zero marginal divergence", () => {
    const v1 = new Array<number>(EXPECTED_EMBEDDING_DIM).fill(0);
    v1[1] = 1;
    const v2 = new Array<number>(EXPECTED_EMBEDDING_DIM).fill(0);
    v2[1] = 1;
    const sameDeltas = computeVectorLosoDeltas([
      { id: "q0-s0", rawVec: v1, weight: 2 },
      { id: "q0-s1", rawVec: v2, weight: 2 },
    ]);
    // Removing one of two identical vectors leaves centroid direction unchanged -> delta = 0
    expect(Math.abs(sameDeltas.get("q0-s0")!.ie)).toBeLessThan(1e-6);
    expect(Math.abs(sameDeltas.get("q0-s0")!.ns)).toBeLessThan(1e-6);

    // Two distinct vectors yield opposite marginal pulls
    const vA = new Array<number>(EXPECTED_EMBEDDING_DIM).fill(0);
    vA[10] = 1;
    const vB = new Array<number>(EXPECTED_EMBEDDING_DIM).fill(0);
    vB[138] = 1;
    const diffDeltas = computeVectorLosoDeltas([
      { id: "q0-s0", rawVec: vA, weight: 2 },
      { id: "q0-s1", rawVec: vB, weight: 2 },
    ]);
    const dA = diffDeltas.get("q0-s0")!;
    const dB = diffDeltas.get("q0-s1")!;
    expect(Math.sign(dA.ie)).toBe(-Math.sign(dB.ie));
  });
});
