import { ALL_FUNCTIONS, ALL_MBTI_CODES } from "@/data/mbtiProfiles";
import type { AnalyzeEntryInput } from "@/lib/engine1";
import type {
  AxisScores,
  CognitiveFunction,
  MbtiCode,
  PartialSemanticStream,
  SemanticEvidenceItem,
} from "@/types/aimbti";

function normalizeForQuoteMatch(s: string): string {
  return s
    .replace(/[\s\u3000]+/g, "")
    .replace(/[“”"'「」『』《》]/g, "")
    .toLowerCase();
}

/**
 * Verifies LLM-cited quotes against actual user answers to filter hallucinations
 * and repair off-by-one questionIndex mistakes.
 */
export function verifyEvidenceAgainstEntries(
  rawEvidence: unknown[],
  entries: AnalyzeEntryInput[]
): { verified: SemanticEvidenceItem[]; verifiedCount: number; filteredCount: number } {
  const normalizedAnswers = entries.map((e) => ({
    raw: e.answer,
    norm: normalizeForQuoteMatch(e.answer),
  }));

  const verified: SemanticEvidenceItem[] = [];
  let filteredCount = 0;

  for (const item of rawEvidence.slice(0, 6)) {
    const obj = (item ?? {}) as Record<string, unknown>;
    const rawQuote = String(obj.quote ?? "")
      .replace(/^[“"'「『]+|[”"'」』]+$/g, "")
      .trim()
      .slice(0, 120);
    if (rawQuote.length < 4) {
      filteredCount += 1;
      continue;
    }

    const normQuote = normalizeForQuoteMatch(rawQuote);
    let qIdx = Number(obj.questionIndex ?? 0);
    if (!Number.isInteger(qIdx) || qIdx < 0 || qIdx >= entries.length) {
      qIdx = 0;
    }

    let matchedIdx = -1;
    if (normalizedAnswers[qIdx]?.norm.includes(normQuote)) {
      matchedIdx = qIdx;
    } else {
      for (let i = 0; i < normalizedAnswers.length; i++) {
        if (normalizedAnswers[i].norm.includes(normQuote)) {
          matchedIdx = i;
          break;
        }
      }
    }

    if (matchedIdx === -1 && normQuote.length >= 12) {
      const core = normQuote.slice(1, Math.min(normQuote.length - 1, 18));
      for (let i = 0; i < normalizedAnswers.length; i++) {
        if (normalizedAnswers[i].norm.includes(core)) {
          matchedIdx = i;
          break;
        }
      }
    }

    if (matchedIdx === -1) {
      filteredCount += 1;
      continue;
    }

    const fn = String(obj.cognitiveFunction ?? "Ti") as CognitiveFunction;
    const axis = String(obj.axis ?? "T/F") as "I/E" | "N/S" | "T/F" | "P/J";
    verified.push({
      quote: rawQuote,
      questionIndex: matchedIdx,
      cognitiveFunction: ALL_FUNCTIONS.includes(fn) ? fn : "Ti",
      axis: ["I/E", "N/S", "T/F", "P/J"].includes(axis) ? axis : "T/F",
      direction: String(obj.direction ?? "").slice(0, 32),
      insight: String(obj.insight ?? "").slice(0, 180),
      verified: true,
    });
  }

  return {
    verified,
    verifiedCount: verified.length,
    filteredCount,
  };
}

/**
 * Strips completed and in-progress reasoning blocks emitted by thinking models
 * (e.g., DeepSeek-R1, Qwen3-Thinking, Gemini Thinking proxies).
 */
export function stripThinkingBlocks(raw: string): string {
  if (!raw) return "";
  // Remove completed <think>...</think> and <reasoning>...</reasoning>
  let cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "");
  // If an unclosed <think> or <reasoning> is currently streaming, ignore its unfinished body
  const openThink = cleaned.search(/<(?:think|reasoning)>/i);
  if (openThink !== -1) {
    cleaned = cleaned.slice(0, openThink);
  }
  return cleaned;
}

/**
 * Escapes raw unescaped newlines / tabs inside JSON string literals,
 * a common formatting fault in long Chinese LLM prose outputs.
 */
function escapeRawNewlinesInStrings(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === "\\") {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

/**
 * Closes any truncated string / array / object delimiters at the end of a clipped JSON stream.
 */
function closeTruncatedJson(input: string): string {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      stack.push("}");
    } else if (ch === "[") {
      stack.push("]");
    } else if (ch === "}" || ch === "]") {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }

  let fixed = input;
  if (inString) {
    if (escaped) fixed = fixed.slice(0, -1);
    fixed += '"';
  }
  fixed = fixed.replace(/,\s*$/, "");
  while (stack.length > 0) {
    fixed += stack.pop();
  }
  return fixed;
}

/**
 * Extracts and parses a JSON object from raw LLM output with multi-stage repair:
 * 1) Thinking block removal + markdown fence stripping
 * 2) Direct JSON.parse
 * 3) String-safe newline escaping + trailing comma cleanup
 * 4) Truncation bracket-closing recovery
 */
export function repairAndParseJson(raw: string): Record<string, unknown> | null {
  const noThink = stripThinkingBlocks(raw).trim();
  if (!noThink) return null;

  const fenced = noThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1].trim() : noThink;

  const start = body.indexOf("{");
  if (start === -1) return null;
  const end = body.lastIndexOf("}");
  const slice = end > start ? body.slice(start, end + 1) : body.slice(start);

  const candidates = [
    slice,
    escapeRawNewlinesInStrings(slice).replace(/,\s*([}\]])/g, "$1"),
    closeTruncatedJson(
      escapeRawNewlinesInStrings(body.slice(start)).replace(/,\s*([}\]])/g, "$1")
    ),
  ];

  for (const cand of candidates) {
    try {
      const parsed = JSON.parse(cand);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // try next repair stage
    }
  }
  return null;
}

/**
 * Extracts an in-progress or complete JSON string literal starting at `quoteStart` (index of opening `"`).
 * Decodes standard JSON escape sequences safely even when the closing quote hasn't arrived yet.
 */
function readStreamingJsonString(src: string, quoteStart: number): { value: string; closed: boolean; endIdx: number } {
  let out = "";
  let i = quoteStart + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"') {
      return { value: out, closed: true, endIdx: i + 1 };
    }
    if (ch === "\\") {
      if (i + 1 >= src.length) {
        // Incomplete escape sequence at end of stream; pause before trailing backslash
        return { value: out, closed: false, endIdx: src.length };
      }
      const next = src[i + 1];
      if (next === '"') out += '"';
      else if (next === "\\") out += "\\";
      else if (next === "/") out += "/";
      else if (next === "n") out += "\n";
      else if (next === "r") out += "\r";
      else if (next === "t") out += "\t";
      else if (next === "b") out += "\b";
      else if (next === "f") out += "\f";
      else if (next === "u") {
        const hex = src.slice(i + 2, i + 6);
        if (hex.length < 4) return { value: out, closed: false, endIdx: src.length };
        const code = Number.parseInt(hex, 16);
        if (Number.isFinite(code)) out += String.fromCharCode(code);
        i += 4;
      } else {
        out += next;
      }
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return { value: out, closed: false, endIdx: src.length };
}

/**
 * Finds the end index of a balanced JSON `{...}` or `[...]` block starting at `startIdx`,
 * or returns -1 if still streaming/unclosed.
 */
function findBalancedBlockEnd(src: string, startIdx: number): number {
  const open = src[startIdx];
  const close = open === "{" ? "}" : open === "[" ? "]" : "";
  if (!close) return -1;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === open) {
      depth += 1;
    } else if (ch === close) {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function findTopLevelKeyValueStart(jsonSlice: string, targetKey: string): number {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < jsonSlice.length; i++) {
    const ch = jsonSlice[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
    } else if (ch === "[") {
      depth += 1;
    } else if (ch === "]") {
      depth -= 1;
    } else if (ch === '"' && depth === 1) {
      const strRes = readStreamingJsonString(jsonSlice, i);
      if (!strRes.closed) return -1;
      let j = strRes.endIdx;
      while (j < jsonSlice.length && /\s/.test(jsonSlice[j])) j++;
      if (jsonSlice[j] === ":") {
        j++;
        while (j < jsonSlice.length && /\s/.test(jsonSlice[j])) j++;
        if (strRes.value === targetKey) {
          return j < jsonSlice.length ? j : -1;
        }
      }
      i = strRes.endIdx - 1;
    }
  }
  return -1;
}

function extractCompletedObjectsFromPartialArray(arrSlice: string): Array<Record<string, unknown>> {
  const results: Array<Record<string, unknown>> = [];
  let i = 1; // skip '['
  while (i < arrSlice.length) {
    while (i < arrSlice.length && /[\s,]/.test(arrSlice[i])) i++;
    if (i >= arrSlice.length || arrSlice[i] === "]") break;
    if (arrSlice[i] !== "{") break;
    const end = findBalancedBlockEnd(arrSlice, i);
    if (end === -1) break;
    const objRaw = arrSlice.slice(i, end);
    const parsed = repairAndParseJson(objRaw);
    if (parsed) results.push(parsed);
    i = end;
  }
  return results;
}

/**
 * Incrementally extracts ready & streaming fields from an in-progress Engine 2 JSON SSE stream,
 * enabling real-time progressive rendering of evidence cards, axis reasoning, headline, and prose.
 */
export function extractPartialSemanticFields(raw: string): PartialSemanticStream | null {
  const noThink = stripThinkingBlocks(raw);
  const start = noThink.indexOf("{");
  if (start === -1) return null;
  const slice = noThink.slice(start);

  const partial: PartialSemanticStream = {};
  let hasAny = false;

  // 1. Evidence items (even while the evidence array is still streaming)
  const evStart = findTopLevelKeyValueStart(slice, "evidence");
  if (evStart !== -1 && slice[evStart] === "[") {
    const rawObjs = extractCompletedObjectsFromPartialArray(slice.slice(evStart));
    const items: SemanticEvidenceItem[] = [];
    for (const obj of rawObjs.slice(0, 6)) {
      const quote = String(obj.quote ?? "").trim();
      const insight = String(obj.insight ?? "").trim();
      if (quote.length >= 4 && insight.length >= 4) {
        const fn = String(obj.cognitiveFunction ?? "Ti") as CognitiveFunction;
        const axis = String(obj.axis ?? "T/F") as "I/E" | "N/S" | "T/F" | "P/J";
        items.push({
          quote: quote.slice(0, 120),
          questionIndex: Number.isInteger(Number(obj.questionIndex)) ? Number(obj.questionIndex) : 0,
          cognitiveFunction: ALL_FUNCTIONS.includes(fn) ? fn : "Ti",
          axis: ["I/E", "N/S", "T/F", "P/J"].includes(axis) ? axis : "T/F",
          direction: String(obj.direction ?? "").slice(0, 32),
          insight: insight.slice(0, 180),
        });
      }
    }
    if (items.length > 0) {
      partial.evidence = items;
      hasAny = true;
    }
  }

  // 2. Axis reasoning (supports both complete & partially populated object)
  const arStart = findTopLevelKeyValueStart(slice, "axisReasoning");
  if (arStart !== -1 && slice[arStart] === "{") {
    const arEnd = findBalancedBlockEnd(slice, arStart);
    const arSlice = arEnd !== -1 ? slice.slice(arStart, arEnd) : slice.slice(arStart);
    const reasoning: Partial<Record<keyof AxisScores, string>> = {};
    for (const key of ["ie", "ns", "tf", "pj"] as const) {
      const kValStart = findTopLevelKeyValueStart(arSlice, key);
      if (kValStart !== -1 && arSlice[kValStart] === '"') {
        const s = readStreamingJsonString(arSlice, kValStart);
        if (s.value.trim().length >= 4) {
          reasoning[key] = s.value.trim().slice(0, 220);
        }
      }
    }
    if (Object.keys(reasoning).length > 0) {
      partial.axisReasoning = reasoning;
      hasAny = true;
    }
  }

  // 3. Axis scores (only emit once complete)
  const axStart = findTopLevelKeyValueStart(slice, "axisScores");
  if (axStart !== -1 && slice[axStart] === "{") {
    const axEnd = findBalancedBlockEnd(slice, axStart);
    if (axEnd !== -1) {
      const parsedAx = repairAndParseJson(slice.slice(axStart, axEnd));
      if (parsedAx) {
        const ie = Number(parsedAx.ie);
        const ns = Number(parsedAx.ns);
        const tf = Number(parsedAx.tf);
        const pj = Number(parsedAx.pj);
        if ([ie, ns, tf, pj].every(Number.isFinite)) {
          partial.axisScores = {
            ie: Math.max(-0.95, Math.min(0.95, ie)),
            ns: Math.max(-0.95, Math.min(0.95, ns)),
            tf: Math.max(-0.95, Math.min(0.95, tf)),
            pj: Math.max(-0.95, Math.min(0.95, pj)),
          };
          hasAny = true;
        }
      }
    }
  }

  // 4. Primary MBTI (only emit once closed)
  const mbtiStart = findTopLevelKeyValueStart(slice, "primaryMbti");
  if (mbtiStart !== -1 && slice[mbtiStart] === '"') {
    const s = readStreamingJsonString(slice, mbtiStart);
    const code = s.value.trim().toUpperCase() as MbtiCode;
    if (s.closed && ALL_MBTI_CODES.includes(code)) {
      partial.primaryMbti = code;
      hasAny = true;
    }
  }

  // 5. Progressive streaming narrative fields (render word-by-word as tokens arrive!)
  for (const field of [
    "headline",
    "deepNarrative",
    "surfaceVsCoreAnalysis",
    "blindSpotReflection",
  ] as const) {
    const fStart = findTopLevelKeyValueStart(slice, field);
    if (fStart !== -1 && slice[fStart] === '"') {
      const s = readStreamingJsonString(slice, fStart);
      if (s.value.trim().length > 0) {
        partial[field] = s.value;
        hasAny = true;
      }
    }
  }

  return hasAny ? partial : null;
}
