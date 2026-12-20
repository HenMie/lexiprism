import { describe, expect, it } from "vitest";
import {
  extractPartialSemanticFields,
  repairAndParseJson,
  stripThinkingBlocks,
  verifyEvidenceAgainstEntries,
} from "@/lib/streamingJson";

describe("Streaming JSON, Thinking Stripper & Evidence Verifier", () => {
  it("strips completed and in-progress <think> blocks safely", () => {
    expect(stripThinkingBlocks('<think>reasoning...</think>{"primaryMbti":"INFJ"}')).toBe(
      '{"primaryMbti":"INFJ"}'
    );
    expect(stripThinkingBlocks("<think>still thinking without close")).toBe("");
  });

  it("repairs raw newlines inside strings, trailing commas, and truncated braces", () => {
    const broken = `\`\`\`json
{
  "primaryMbti": "INTJ",
  "headline": "冷静的系统构想者",
  "deepNarrative": "第一行文字
第二行直接换行",
  "axisScores": { "ie": -0.6, "ns": 0.7, "tf": 0.5, "pj": 0.6, }
`;
    const parsed = repairAndParseJson(broken);
    expect(parsed).not.toBeNull();
    expect(parsed?.primaryMbti).toBe("INTJ");
    expect(String(parsed?.deepNarrative)).toContain("第二行直接换行");
  });

  it("incrementally extracts completed evidence & streaming prose mid-SSE", () => {
    const midStream = `<think>analyzing</think>{
      "evidence": [
        {
          "quote": "我习惯先核对前提是否成立",
          "questionIndex": 0,
          "cognitiveFunction": "Ti",
          "axis": "T/F",
          "direction": "偏向 T",
          "insight": "先检验逻辑前提再表态"
        },
        { "quote": "incomplete item
      `;
    const p1 = extractPartialSemanticFields(midStream);
    expect(p1?.evidence?.length).toBe(1);
    expect(p1?.evidence?.[0].cognitiveFunction).toBe("Ti");

    const laterStream = `{
      "evidence": [],
      "axisReasoning": { "ie": "偏好独处恢复精力", "ns": "习惯抽象推演" },
      "primaryMbti": "INTP",
      "headline": "先拆前提再定结论的安静解构者",
      "deepNarrative": "你的文字透出很清晰的内倾思考底色，面对开放议题时总是先退一步`;
    const p2 = extractPartialSemanticFields(laterStream);
    expect(p2?.axisReasoning?.ie).toBe("偏好独处恢复精力");
    expect(p2?.primaryMbti).toBe("INTP");
    expect(p2?.headline).toBe("先拆前提再定结论的安静解构者");
    expect(p2?.deepNarrative).toContain("内倾思考底色");
  });

  it("verifies genuine quotes, repairs off-by-1 questionIndex, and rejects hallucinations", () => {
    const entries = [
      { questionId: 1, questionText: "Q1", answer: "下雨的深夜独自坐在书桌前听雨声，特别安心。" },
      { questionId: 2, questionText: "Q2", answer: "我会先核对讨论的前提是不是同一个概念。" },
    ];
    const { verified, verifiedCount, filteredCount } = verifyEvidenceAgainstEntries(
      [
        {
          quote: "先核对讨论的前提是不是同一个概念",
          questionIndex: 0, // intentionally wrong index -> should auto-repair to 1
          cognitiveFunction: "Ti",
          axis: "T/F",
          direction: "偏向 T",
          insight: "重视概念对齐",
        },
        {
          quote: "我完全编造出来的根本不在原文里的句子",
          questionIndex: 0,
          cognitiveFunction: "Fe",
          axis: "T/F",
          direction: "偏向 F",
          insight: "幻觉引文",
        },
      ],
      entries
    );

    expect(verifiedCount).toBe(1);
    expect(filteredCount).toBe(1);
    expect(verified[0].questionIndex).toBe(1);
  });
});
