import type {
  AnalysisMode,
  ChatMessageItem,
  DraftState,
  FusedReport,
  LlmClientConfig,
} from "@/types/aimbti";
import { BATTERY_VERSION, DEFAULT_10_IDS, QUICK_5_IDS } from "@/data/questions";

const DB_NAME = "lexiprism-aimbti-db";
const DB_VERSION = 2;
const STORE_REPORTS = "reports";
const STORE_DRAFTS = "drafts";
const STORE_CHATS = "chats";
const LLM_CONFIG_KEY = "lexiprism:llm-config:v1";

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

export async function loadDraft(mode: AnalysisMode): Promise<DraftState | null> {
  try {
    const db = await openDB();
    if (!db) {
      const raw = window.localStorage.getItem(`lexiprism:draft:${mode}`);
      return raw ? (JSON.parse(raw) as DraftState) : null;
    }
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_DRAFTS, "readonly");
      const req = tx.objectStore(STORE_DRAFTS).get(mode);
      req.onsuccess = () => resolve(req.result?.data ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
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
    const db = await openDB();
    if (!db) {
      window.localStorage.removeItem(`lexiprism:draft:${mode}`);
      return;
    }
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
 * Directly overwrite DraftV3 when user clicks "基于本次作答重新编辑" on result page.
 * Fixes SoulStation's V1/V2 draft mismatch bug cleanly!
 */
export async function seedDraftFromReport(report: FusedReport): Promise<void> {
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

export async function saveReport(report: FusedReport): Promise<void> {
  try {
    const db = await openDB();
    if (!db) {
      const list = await listReports();
      const merged = [report, ...list.filter((r) => r.id !== report.id)].slice(0, 40);
      window.localStorage.setItem("lexiprism:reports", JSON.stringify(merged));
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, "readwrite");
      tx.objectStore(STORE_REPORTS).put(report);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getReportById(id: string): Promise<FusedReport | null> {
  try {
    const db = await openDB();
    if (!db) {
      const raw = window.localStorage.getItem("lexiprism:reports");
      if (!raw) return null;
      const list = JSON.parse(raw) as FusedReport[];
      return list.find((r) => r.id === id) ?? null;
    }
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_REPORTS, "readonly");
      const req = tx.objectStore(STORE_REPORTS).get(id);
      req.onsuccess = () => resolve((req.result as FusedReport) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function listReports(): Promise<FusedReport[]> {
  try {
    const db = await openDB();
    if (!db) {
      const raw = window.localStorage.getItem("lexiprism:reports");
      return raw ? (JSON.parse(raw) as FusedReport[]) : [];
    }
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_REPORTS, "readonly");
      const req = tx.objectStore(STORE_REPORTS).getAll();
      req.onsuccess = () => {
        const arr = (req.result as FusedReport[]) ?? [];
        arr.sort((a, b) => b.createdAt - a.createdAt);
        resolve(arr);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteReport(id: string): Promise<void> {
  try {
    const db = await openDB();
    if (!db) {
      const list = (await listReports()).filter((r) => r.id !== id);
      window.localStorage.setItem("lexiprism:reports", JSON.stringify(list));
      window.localStorage.removeItem(`lexiprism:chat:${id}`);
      return;
    }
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
