import { getCache, ipAddress } from "@vercel/functions";
import type { NextRequest } from "next/server";

export type RateLimitedEndpoint = "analyze" | "chat";

export interface RateLimitCheckResult {
  allowed: boolean;
  scope?: "ip" | "global";
  retryAfterSec?: number;
  message?: string;
}

interface BucketSpec {
  id: string;
  limit: number;
  windowMs: number;
  scope: "ip" | "global";
}

const TEN_MINUTES_MS = 10 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// In-memory floor so cold/transient cache issues never leave upstream unprotected
const memoryCounts = new Map<string, { count: number; expiresAt: number }>();

let cachedRuntimeCache: ReturnType<typeof getCache> | null | undefined;

function getSharedCache(): ReturnType<typeof getCache> | null {
  if (cachedRuntimeCache !== undefined) return cachedRuntimeCache;
  try {
    cachedRuntimeCache = getCache({ namespace: "lexiprism-rl" });
  } catch {
    cachedRuntimeCache = null;
  }
  return cachedRuntimeCache;
}

function readEnvInt(name: string, fallback: number, min = 1): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= min ? parsed : fallback;
}

function pruneMemoryMap(now: number): void {
  if (memoryCounts.size < 512) return;
  for (const [k, v] of memoryCounts) {
    if (v.expiresAt <= now) memoryCounts.delete(k);
  }
}

export function resolveClientIp(req: NextRequest): string {
  const verified = ipAddress(req);
  if (verified) return verified;
  const vercelFwd = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelFwd) return vercelFwd;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || "local";
}

function hashIpForKey(ip: string): string {
  // Compact non-reversible FNV-1a fingerprint so raw client IPs are not stored as cache keys
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < ip.length; i++) {
    const c = ip.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

function buildBuckets(endpoint: RateLimitedEndpoint, ipHash: string): BucketSpec[] {
  const ipWindowMs = readEnvInt("RATE_LIMIT_WINDOW_MS", TEN_MINUTES_MS, 10_000);
  const analyzeIpLimit = readEnvInt("RATE_LIMIT_MAX_REQUESTS", 5);
  const chatIpLimit = readEnvInt("RATE_LIMIT_CHAT_MAX_REQUESTS", 15);

  const globalAnalyze10m = readEnvInt("RATE_LIMIT_GLOBAL_ANALYZE_10M", 30);
  const globalAnalyze1h = readEnvInt("RATE_LIMIT_GLOBAL_ANALYZE_1H", 120);
  const globalChat10m = readEnvInt("RATE_LIMIT_GLOBAL_CHAT_10M", 80);
  const globalChat1h = readEnvInt("RATE_LIMIT_GLOBAL_CHAT_1H", 300);

  const globalAll1h = readEnvInt("RATE_LIMIT_GLOBAL_LLM_1H", 360);
  const globalAll24h = readEnvInt("RATE_LIMIT_GLOBAL_LLM_24H", 1200);

  if (endpoint === "analyze") {
    return [
      { id: `ip:analyze:${ipHash}`, limit: analyzeIpLimit, windowMs: ipWindowMs, scope: "ip" },
      { id: "global:analyze:10m", limit: globalAnalyze10m, windowMs: TEN_MINUTES_MS, scope: "global" },
      { id: "global:analyze:1h", limit: globalAnalyze1h, windowMs: ONE_HOUR_MS, scope: "global" },
      { id: "global:all:1h", limit: globalAll1h, windowMs: ONE_HOUR_MS, scope: "global" },
      { id: "global:all:24h", limit: globalAll24h, windowMs: ONE_DAY_MS, scope: "global" },
    ];
  }

  return [
    { id: `ip:chat:${ipHash}`, limit: chatIpLimit, windowMs: ipWindowMs, scope: "ip" },
    { id: "global:chat:10m", limit: globalChat10m, windowMs: TEN_MINUTES_MS, scope: "global" },
    { id: "global:chat:1h", limit: globalChat1h, windowMs: ONE_HOUR_MS, scope: "global" },
    { id: "global:all:1h", limit: globalAll1h, windowMs: ONE_HOUR_MS, scope: "global" },
    { id: "global:all:24h", limit: globalAll24h, windowMs: ONE_DAY_MS, scope: "global" },
  ];
}

function formatWaitHint(retryAfterSec: number): string {
  if (retryAfterSec < 90) return "1 分钟";
  const mins = Math.ceil(retryAfterSec / 60);
  if (mins < 60) return `${mins} 分钟`;
  const hours = Math.ceil(mins / 60);
  return `${hours} 小时`;
}

function buildLimitMessage(
  endpoint: RateLimitedEndpoint,
  scope: "ip" | "global",
  retryAfterSec: number
): string {
  const wait = formatWaitHint(retryAfterSec);
  if (endpoint === "analyze") {
    if (scope === "ip") {
      return `你最近生成深度报告比较频繁，请约 ${wait}后再试；已为你保留完整的即时文风分析与逐句拆解，也可在「AI 深度解读设置」中填入自己的密钥继续使用。`;
    }
    return `当前公共 AI 体验人数较多，已达到本时段配额上限，请约 ${wait}后再试；已为你保留完整的即时文风分析与逐句拆解，也可在「AI 深度解读设置」中填入自己的密钥免排队体验。`;
  }

  if (scope === "ip") {
    return `你的追问频率有点高，请约 ${wait}后再试，或在「AI 深度解读设置」中填入自己的密钥继续对话。`;
  }
  return `当前公共 AI 追问人数较多，已达到本时段配额上限，请约 ${wait}后再试，或在「AI 深度解读设置」中填入自己的密钥免排队对话。`;
}

async function readBucketCount(
  cache: ReturnType<typeof getCache> | null,
  slotKey: string,
  now: number
): Promise<number> {
  const mem = memoryCounts.get(slotKey);
  const memCount = mem && mem.expiresAt > now ? mem.count : 0;

  if (!cache) return memCount;
  try {
    const raw = await cache.get(slotKey);
    const remoteCount =
      typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
    return Math.max(memCount, remoteCount);
  } catch {
    return memCount;
  }
}

async function writeBucketCount(
  cache: ReturnType<typeof getCache> | null,
  slotKey: string,
  nextCount: number,
  expiresAt: number,
  now: number
): Promise<void> {
  memoryCounts.set(slotKey, { count: nextCount, expiresAt });
  if (!cache) return;
  const ttlSec = Math.max(15, Math.ceil((expiresAt - now) / 1000) + 10);
  try {
    await cache.set(slotKey, nextCount, { ttl: ttlSec });
  } catch {
    // Keep in-memory floor active even if runtime cache write transiently fails
  }
}

/**
 * Enforce both per-IP and global hosted-LLM rate limits.
 * Shared across Serverless instances in the region via Vercel Runtime Cache,
 * with automatic in-memory fallback for local development.
 */
export async function consumeHostedLlmQuota(
  req: NextRequest,
  endpoint: RateLimitedEndpoint
): Promise<RateLimitCheckResult> {
  const now = Date.now();
  pruneMemoryMap(now);

  const ip = resolveClientIp(req);
  const ipHash = hashIpForKey(ip);
  const buckets = buildBuckets(endpoint, ipHash);
  const cache = getSharedCache();

  const resolved = await Promise.all(
    buckets.map(async (bucket) => {
      const slot = Math.floor(now / bucket.windowMs);
      const expiresAt = (slot + 1) * bucket.windowMs;
      const slotKey = `${bucket.id}:${slot}`;
      const count = await readBucketCount(cache, slotKey, now);
      return { bucket, slotKey, expiresAt, count };
    })
  );

  // Check every bucket BEFORE consuming any quota so rejected requests don't burn sibling buckets
  for (const item of resolved) {
    if (item.count >= item.bucket.limit) {
      const retryAfterSec = Math.max(10, Math.ceil((item.expiresAt - now) / 1000));
      return {
        allowed: false,
        scope: item.bucket.scope,
        retryAfterSec,
        message: buildLimitMessage(endpoint, item.bucket.scope, retryAfterSec),
      };
    }
  }

  await Promise.all(
    resolved.map((item) =>
      writeBucketCount(cache, item.slotKey, item.count + 1, item.expiresAt, now)
    )
  );

  return { allowed: true };
}
