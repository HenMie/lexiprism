"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { QUESTION_BANK, QUESTION_CATEGORIES } from "@/data/questions";
import type { QuestionCategory } from "@/types/aimbti";

export default function BankPage() {
  const [activeCat, setActiveCat] = useState<QuestionCategory | "全部">("全部");
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return QUESTION_BANK.filter((item) => {
      if (activeCat !== "全部" && item.category !== activeCat) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        (item.desc ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeCat, query]);

  return (
    <AppShell
      pageTitle={`精选 ${QUESTION_BANK.length} 道情景与思辨题`}
      pageSubtitle="均衡覆盖日常行为情景与开放思辨，包含自我镜映、感官叙事、关系边界、价值伦理与存在思辨五个主题。点选任意一题即可直接作答。"
      headerRight={
        <Link
          href="/qa"
          className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
        >
          开始 10 题测试
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {/* Category Filters + Search */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["全部", ...QUESTION_CATEGORIES] as const).map((cat) => {
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                    : "border-[#c5c7cb] bg-white/70 text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#595b5e]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索想聊的题目关键词……"
            className="w-full rounded border border-[#c5c7cb] bg-white/85 py-1.5 pl-8 pr-3 text-xs text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
          />
        </div>
      </div>

      <div className="mb-3 text-xs text-[#595b5e] tabular-nums">
        共找到 <strong className="text-[#0a0b0a]">{items.length}</strong> 道题目
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="border border-[#d8dadd] bg-white/80 rounded-md p-4 flex flex-col justify-between hover:border-[#0a0b0a] transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[#595b5e]">
                    #{String(item.id + 1).padStart(3, "0")}
                  </span>
                  <span className="rounded-full border border-[#d0d2d6] px-2 py-0.5 text-[#404040]">
                    {item.category}
                  </span>
                  {item.isStandard && (
                    <span className="rounded-full bg-[#0a0b0a] px-2 py-0.5 font-semibold text-[#f7f7f7]">
                      10 题版
                    </span>
                  )}
                  {item.quickPreset && (
                    <span className="rounded-full border border-[#0a0b0a] px-2 py-0.5 font-semibold text-[#0a0b0a]">
                      5 题版
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-2.5 mb-0 text-sm font-bold leading-relaxed text-[#0a0b0a]">
                {item.text}
              </p>
              {item.desc && (
                <p className="mt-1.5 mb-0 text-xs leading-relaxed text-[#595b5e]">
                  {item.desc}
                </p>
              )}
            </div>

            <div className="mt-4 flex justify-end border-t border-[#eceeef] pt-2.5">
              <Link
                href={`/qa?q=${item.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0a0b0a] no-underline hover:underline"
              >
                回答这一题
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
