import { describe, expect, it } from "vitest";
import { createDemoReport } from "@/lib/demoReport";
import {
  computeDyadChemistry,
  decodeSharePayload,
  encodeSharePayload,
  reportToSharePayload,
} from "@/lib/shareCodec";

describe("Stateless Share Codec & Dual-Person Chemistry (言棱合盘)", () => {
  it("encodes and decodes a full report losslessly within compact URL hash bounds", () => {
    const demo = createDemoReport();
    const token = encodeSharePayload(demo);
    expect(token.startsWith("v1.")).toBe(true);
    expect(token.length).toBeLessThan(900);

    const decoded = decodeSharePayload(`#${token}`);
    expect(decoded).not.toBeNull();
    expect(decoded?.m).toBe(demo.topMbti);
    expect(decoded?.c).toBe(demo.consensusScore);
    expect(decoded?.a.length).toBe(4);
    expect(decoded?.j.length).toBe(8);
  });

  it("safely rejects malformed or tampered tokens", () => {
    expect(decodeSharePayload("")).toBeNull();
    expect(decodeSharePayload("v1.not-valid-base64!!!")).toBeNull();
    expect(decodeSharePayload("v1." + "A".repeat(3000))).toBeNull();
  });

  it("computes higher resonance for identical portraits than opposite portraits", () => {
    const p1 = reportToSharePayload(createDemoReport());
    const opposite = {
      ...p1,
      m: "ESFJ" as const,
      a: [75, -75, -75, 75] as [number, number, number, number],
    };

    const sameChem = computeDyadChemistry(p1, p1);
    const oppChem = computeDyadChemistry(p1, opposite);

    expect(sameChem.overallResonance).toBeGreaterThan(oppChem.overallResonance);
    expect(sameChem.axes.length).toBe(4);
    expect(oppChem.synergies.length).toBeGreaterThan(0);
    expect(oppChem.frictions.length).toBeGreaterThan(0);
  });
});
