import type {
  AnalysisMode,
  ChatMessageItem,
  DraftState,
  FusedReport,
  LlmClientConfig,
} from "@/types/aimbti";
import { BATTERY_VERSION, DEFAULT_10_IDS, QUICK_5_IDS } from "@/data/questions";
import { isDemoSeededAnswer } from "@/lib/demoReport";

const DB_NAME = "lexiprism-aimbti-db";
const DB_VERSION = 2;
const STORE_REPORTS = "reports";
const STORE_DRAFTS = "drafts";
const STORE_CHATS = "chats";
const LLM_CONFIG_KEY = "lexiprism:llm-config:v1";
const PENDING_RUN_SESSION_KEY = "lexiprism:pending-run";
const PENDING_RUN_BACKUP_KEY = "lexiprism:pending-run-backup";
const PENDING_RUN_MAX_AGE_MS = 2 * 60 * 60 * 1000;

export interface PendingRunPayload {
  runId: string;
  createdAt: number;
  mode: AnalysisMode;
  qaLength?: 5 | 10;
  entries: Array<{ questionId: number; questionText: string; answer: string }>;
}

export const DEFAULT_LLM_CONFIG: LlmClientConfig = {
  enabled: true,
  useCustomKey: false,
  apiBase: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
};

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_CHATS)) {
        db.createObjectStore(STORE_CHATS, { keyPath: "reportId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function createEmptyDraft(mode: AnalysisMode, qaLength: 5 | 10 = 10): DraftState {
  return {
    v: 3,
    batteryVersion: BATTERY_VERSION,
    mode,
    qaLength,
    order: mode === "qa" ? (qaLength === 5 ? [...QUICK_5_IDS] : [...DEFAULT_10_IDS]) : [],
    answersByQuestion: {},
    questionTextSnapshots: {},
    current: 0,
    styleText: "",
    updatedAt: 0,
  };
}

function loadDraftFromLocalStorage(mode: AnalysisMode): DraftState | null {
  try {
    const raw = window.localStorage.getItem(`lexiprism:draft:${mode}`);
    return raw ? (JSON.parse(raw) as DraftState) : null;
  } catch {
    return null;
  }
}

export async function loadDraft(mode: AnalysisMode): Promise<DraftState | null> {
  try {
    const db = await openDB();
    if (!db) return loadDraftFromLocalStorage(mode);
    const fromIdb = await new Promise<DraftState | null>((resolve) => {
      const tx = db.transaction(STORE_DRAFTS, "readonly");
      const req = tx.objectStore(STORE_DRAFTS).get(mode);
      req.onsuccess = () => resolve((req.result?.data as DraftState) ?? null);
      req.onerror = () => resolve(null);
    });
    return fromIdb ?? loadDraftFromLocalStorage(mode);
  } catch {
    return loadDraftFromLocalStorage(mode);
  }
}

export async function saveDraft(draft: DraftState): Promise<void> {
  const stamped: DraftState = { ...draft, updatedAt: Date.now() };
  try {
    const db = await openDB();
    if (!db) {
      window.localStorage.setItem(`lexiprism:draft:${draft.mode}`, JSON.stringify(stamped));
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).put({ key: draft.mode, data: stamped });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
    try {
      window.localStorage.setItem(`lexiprism:draft:${draft.mode}`, JSON.stringify(stamped));
    } catch {
      // ignore quota error
    }
  }
}

export async function clearDraft(mode: AnalysisMode): Promise<void> {
  try {
    window.localStorage.removeItem(`lexiprism:draft:${mode}`);
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).delete(mode);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

/**
 * Strip verbatim built-in demo answers that could have contaminated a user's
 * QA draft if they previously clicked "修改重测" while previewing the demo report.
 */
export function sanitizeDemoPoisonedDraft(draft: DraftState): {
  draft: DraftState;
  cleaned: boolean;
} {
  if (draft.mode !== "qa") return { draft, cleaned: false };
  let cleaned = false;
  const nextAnswers: Record<number, string> = {};
  for (const [k, v] of Object.entries(draft.answersByQuestion ?? {})) {
    const qId = Number(k);
    if (typeof v === "string" && isDemoSeededAnswer(qId, v)) {
      cleaned = true;
      continue;
    }
    nextAnswers[qId] = v;
  }
  if (!cleaned) return { draft, cleaned: false };

  const hasRemainingAnswer = Object.values(nextAnswers).some(
    (ans) => typeof ans === "string" && ans.trim().length > 0
  );
  const isDemoOrder =
    draft.order.length === 3 &&
    draft.order[0] === 0 &&
    draft.order[1] === 5 &&
    draft.order[2] === 9;

  if (!hasRemainingAnswer || isDemoOrder) {
    const qaLength = draft.qaLength === 5 ? 5 : 10;
    return {
      cleaned: true,
      draft: {
        ...draft,
        batteryVersion: BATTERY_VERSION,
        qaLength,
        order: qaLength === 5 ? [...QUICK_5_IDS] : [...DEFAULT_10_IDS],
        answersByQuestion: nextAnswers,
        questionTextSnapshots: {},
        current: 0,
      },
    };
  }

  return {
    cleaned: true,
    draft: {
      ...draft,
      answersByQuestion: nextAnswers,
    },
  };
}

/**
 * Directly overwrite DraftV3 when user clicks "修改重测" on a REAL report page.
 * Never seeds a user's real draft with built-in demo answers.
 */
export async function seedDraftFromReport(report: FusedReport): Promise<void> {
  if (report.isDemo || report.id === "demo-intp-lexiprism") {
    return;
  }
  if (report.mode === "style") {
    const first = report.engine1.perQuestion[0]?.answer ?? "";
    await saveDraft({
      v: 3,
      mode: "style",
      qaLength: 10,
      order: [],
      answersByQuestion: {},
      current: 0,
      styleText: first,
      updatedAt: Date.now(),
    });
  } else {
    const order = report.engine1.perQuestion.map((q) => q.questionId);
    const answersByQuestion: Record<number, string> = {};
    const questionTextSnapshots: Record<number, string> = {};
    for (const q of report.engine1.perQuestion) {
      answersByQuestion[q.questionId] = q.answer;
      if (q.questionText) {
        questionTextSnapshots[q.questionId] = q.questionText;
      }
    }
    const usesBalancedPrompts = order.some((id) => id >= 102);
    await saveDraft({
      v: 3,
      batteryVersion: usesBalancedPrompts ? BATTERY_VERSION : 1,
      mode: "qa",
      qaLength: order.length <= 5 ? 5 : 10,
      order,
      answersByQuestion,
      questionTextSnapshots,
      current: 0,
      styleText: "",
      updatedAt: Date.now(),
    });
  }
}

function listReportsFromLocalStorage(): FusedReport[] {
  try {
    const raw = window.localStorage.getItem("lexiprism:reports");
    if (!raw) return [];
    const arr = JSON.parse(raw) as FusedReport[];
    return Array.isArray(arr) ? arr.sort((a, b) => b.createdAt - a.createdAt) : [];
  } catch {
    return [];
  }
}

function saveReportToLocalStorage(report: FusedReport): void {
  try {
    const list = listReportsFromLocalStorage();
    const merged = [report, ...list.filter((r) => r.id !== report.id)].slice(0, 40);
    window.localStorage.setItem("lexiprism:reports", JSON.stringify(merged));
  } catch {
    // ignore quota error
  }
}

export async function saveReport(report: FusedReport): Promise<void> {
  try {
    const db = await openDB();
    if (!db) {
      saveReportToLocalStorage(report);
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, "readwrite");
      tx.objectStore(STORE_REPORTS).put(report);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    saveReportToLocalStorage(report);
  }
}

export async function getReportById(id: string): Promise<FusedReport | null> {
  try {
    const db = await openDB();
    if (!db) {
      return listReportsFromLocalStorage().find((r) => r.id === id) ?? null;
    }
    const found = await new Promise<FusedReport | null>((resolve) => {
      const tx = db.transaction(STORE_REPORTS, "readonly");
      const req = tx.objectStore(STORE_REPORTS).get(id);
      req.onsuccess = () => resolve((req.result as FusedReport) ?? null);
      req.onerror = () => resolve(null);
    });
    return found ?? listReportsFromLocalStorage().find((r) => r.id === id) ?? null;
  } catch {
    return listReportsFromLocalStorage().find((r) => r.id === id) ?? null;
  }
}

export async function listReports(): Promise<FusedReport[]> {
  try {
    const db = await openDB();
    if (!db) return listReportsFromLocalStorage();
    const fromIdb = await new Promise<FusedReport[]>((resolve) => {
      const tx = db.transaction(STORE_REPORTS, "readonly");
      const req = tx.objectStore(STORE_REPORTS).getAll();
      req.onsuccess = () => resolve((req.result as FusedReport[]) ?? []);
      req.onerror = () => resolve([]);
    });
    const fallback = listReportsFromLocalStorage();
    if (fallback.length === 0) {
      fromIdb.sort((a, b) => b.createdAt - a.createdAt);
      return fromIdb;
    }
    const byId = new Map<string, FusedReport>();
    for (const r of fallback) byId.set(r.id, r);
    for (const r of fromIdb) byId.set(r.id, r);
    return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return listReportsFromLocalStorage();
  }
}

export async function deleteReport(id: string): Promise<void> {
  try {
    const remaining = listReportsFromLocalStorage().filter((r) => r.id !== id);
    window.localStorage.setItem("lexiprism:reports", JSON.stringify(remaining));
    window.localStorage.removeItem(`lexiprism:chat:${id}`);
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const stores = db.objectStoreNames.contains(STORE_CHATS)
        ? [STORE_REPORTS, STORE_CHATS]
        : [STORE_REPORTS];
      const tx = db.transaction(stores, "readwrite");
      tx.objectStore(STORE_REPORTS).delete(id);
      if (db.objectStoreNames.contains(STORE_CHATS)) {
        tx.objectStore(STORE_CHATS).delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

/**
 * Persist a pending submission across both sessionStorage and localStorage so
 * mobile Safari/Edge tab reloads or app switches never drop the user's answers.
 */
export function savePendingRun(
  input: Omit<PendingRunPayload, "runId" | "createdAt">
): string {
  const runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const payload: PendingRunPayload = {
    ...input,
    runId,
    createdAt: Date.now(),
  };
  if (typeof window === "undefined") return runId;
  const serialized = JSON.stringify(payload);
  try {
    window.sessionStorage.setItem(PENDING_RUN_SESSION_KEY, serialized);
  } catch {
    // ignore storage quota/privacy restriction
  }
  try {
    window.localStorage.setItem(PENDING_RUN_BACKUP_KEY, serialized);
  } catch {
    // ignore storage quota/privacy restriction
  }
  return runId;
}

function parsePendingRun(raw: string | null): PendingRunPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingRunPayload>;
    if (!parsed || !Array.isArray(parsed.entries) || parsed.entries.length === 0) {
      return null;
    }
    const mode: AnalysisMode = parsed.mode === "style" ? "style" : "qa";
    return {
      runId: typeof parsed.runId === "string" && parsed.runId ? parsed.runId : "legacy",
      createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : Date.now(),
      mode,
      qaLength: parsed.qaLength === 5 ? 5 : parsed.qaLength === 10 ? 10 : undefined,
      entries: parsed.entries,
    };
  } catch {
    return null;
  }
}

export function loadPendingRun(expectedRunId?: string | null): PendingRunPayload | null {
  if (typeof window === "undefined") return null;
  const candidates: Array<PendingRunPayload | null> = [];
  try {
    candidates.push(parsePendingRun(window.sessionStorage.getItem(PENDING_RUN_SESSION_KEY)));
  } catch {
    // ignore
  }
  try {
    candidates.push(parsePendingRun(window.localStorage.getItem(PENDING_RUN_BACKUP_KEY)));
  } catch {
    // ignore
  }

  const now = Date.now();
  const valid = candidates.filter(
    (c): c is PendingRunPayload =>
      Boolean(c) && now - c!.createdAt <= PENDING_RUN_MAX_AGE_MS
  );
  if (valid.length === 0) return null;
  if (expectedRunId) {
    const exact = valid.find((c) => c.runId === expectedRunId);
    if (exact) return exact;
  }
  return valid[0];
}

export function clearPendingRun(runId?: string): void {
  if (typeof window === "undefined") return;
  for (const [storage, key] of [
    [window.sessionStorage, PENDING_RUN_SESSION_KEY],
    [window.localStorage, PENDING_RUN_BACKUP_KEY],
  ] as const) {
    try {
      if (!runId) {
        storage.removeItem(key);
        continue;
      }
      const existing = parsePendingRun(storage.getItem(key));
      if (!existing || existing.runId === runId || existing.runId === "legacy") {
        storage.removeItem(key);
      }
    } catch {
      // ignore
    }
  }
}

export async function loadChatHistory(reportId: string): Promise<ChatMessageItem[]> {
  if (!reportId) return [];
  try {
    const db = await openDB();
    if (!db || !db.objectStoreNames.contains(STORE_CHATS)) {
      const raw = window.localStorage.getItem(`lexiprism:chat:${reportId}`);
      return raw ? (JSON.parse(raw) as ChatMessageItem[]) : [];
    }
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_CHATS, "readonly");
      const req = tx.objectStore(STORE_CHATS).get(reportId);
      req.onsuccess = () => resolve((req.result?.messages as ChatMessageItem[]) ?? []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveChatHistory(
  reportId: string,
  messages: ChatMessageItem[]
): Promise<void> {
  if (!reportId) return;
  const trimmed = messages.slice(-40);
  try {
    const db = await openDB();
    if (!db || !db.objectStoreNames.contains(STORE_CHATS)) {
      window.localStorage.setItem(`lexiprism:chat:${reportId}`, JSON.stringify(trimmed));
      return;
    }
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CHATS, "readwrite");
      tx.objectStore(STORE_CHATS).put({
        reportId,
        messages: trimmed,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    try {
      window.localStorage.setItem(`lexiprism:chat:${reportId}`, JSON.stringify(trimmed));
    } catch {
      // ignore quota error
    }
  }
}

export async function clearChatHistory(reportId: string): Promise<void> {
  if (!reportId) return;
  try {
    const db = await openDB();
    if (!db || !db.objectStoreNames.contains(STORE_CHATS)) {
      window.localStorage.removeItem(`lexiprism:chat:${reportId}`);
      return;
    }
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CHATS, "readwrite");
      tx.objectStore(STORE_CHATS).delete(reportId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export function loadLlmConfig(): LlmClientConfig {
  if (typeof window === "undefined") return DEFAULT_LLM_CONFIG;
  try {
    const raw = window.localStorage.getItem(LLM_CONFIG_KEY);
    if (!raw) return DEFAULT_LLM_CONFIG;
    return { ...DEFAULT_LLM_CONFIG, ...(JSON.parse(raw) as Partial<LlmClientConfig>) };
  } catch {
    return DEFAULT_LLM_CONFIG;
  }
}

export function saveLlmConfig(cfg: LlmClientConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}
