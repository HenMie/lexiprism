import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoReport, isDemoSeededAnswer } from "@/lib/demoReport";
import {
  clearPendingRun,
  createEmptyDraft,
  getReportById,
  listReports,
  loadDraft,
  loadPendingRun,
  sanitizeDemoPoisonedDraft,
  saveDraft,
  savePendingRun,
  saveReport,
  seedDraftFromReport,
} from "@/lib/storage";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

describe("Draft Isolation, Pending Run Persistence & Demo-Poisoning Guards", () => {
  let sessionStore: MemoryStorage;
  let localStore: MemoryStorage;

  beforeEach(() => {
    sessionStore = new MemoryStorage();
    localStore = new MemoryStorage();
    vi.stubGlobal("window", {
      sessionStorage: sessionStore,
      localStorage: localStore,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses to overwrite a user's QA draft when seedDraftFromReport is called on the demo report", async () => {
    const userDraft = createEmptyDraft("qa", 5);
    userDraft.answersByQuestion[102] = "这是我自己写下的真实回答，用来验证不会被示例报告覆盖。";
    await saveDraft(userDraft);

    const demo = createDemoReport();
    await seedDraftFromReport(demo);

    const loaded = await loadDraft("qa");
    expect(loaded?.answersByQuestion[102]).toBe(
      "这是我自己写下的真实回答，用来验证不会被示例报告覆盖。"
    );
    expect(loaded?.answersByQuestion[0]).toBeUndefined();
  });

  it("self-heals a QA draft previously poisoned with verbatim demo answers while preserving real answers", () => {
    const demo = createDemoReport();
    const demoQ0 = demo.engine1.perQuestion[0].answer;
    expect(isDemoSeededAnswer(0, demoQ0)).toBe(true);
    expect(isDemoSeededAnswer(0, "我觉得人性既有善也有恶，取决于环境。")).toBe(false);

    const poisoned = createEmptyDraft("qa", 5);
    poisoned.answersByQuestion[0] = demoQ0;
    poisoned.answersByQuestion[102] = "我独处时更喜欢散步和听音乐。";

    const { draft: healed, cleaned } = sanitizeDemoPoisonedDraft(poisoned);
    expect(cleaned).toBe(true);
    expect(healed.answersByQuestion[0]).toBeUndefined();
    expect(healed.answersByQuestion[102]).toBe("我独处时更喜欢散步和听音乐。");
  });

  it("recovers pending run from localStorage backup if mobile browser evicts sessionStorage", () => {
    const runId = savePendingRun({
      mode: "qa",
      qaLength: 5,
      entries: [
        {
          questionId: 102,
          questionText: "忙碌了一整周之后，你更习惯怎么恢复精力？",
          answer: "周末下午独自在阳台晒太阳、煮咖啡，安静看半本小说。",
        },
      ],
    });

    // Simulate mobile Safari/Edge losing sessionStorage across app switch / tab reload
    sessionStore.clear();

    const recovered = loadPendingRun(runId);
    expect(recovered).not.toBeNull();
    expect(recovered?.runId).toBe(runId);
    expect(recovered?.entries[0]?.answer).toContain("独自在阳台晒太阳");

    clearPendingRun(runId);
    expect(loadPendingRun(runId)).toBeNull();
  });

  it("falls back to localStorage for reports when IndexedDB is unavailable", async () => {
    const demo = createDemoReport();
    const realReport = {
      ...demo,
      id: "lp-real-test-1",
      isDemo: false,
    };
    await saveReport(realReport);
    const found = await getReportById("lp-real-test-1");
    expect(found?.id).toBe("lp-real-test-1");
    const all = await listReports();
    expect(all.some((r) => r.id === "lp-real-test-1")).toBe(true);
  });
});
