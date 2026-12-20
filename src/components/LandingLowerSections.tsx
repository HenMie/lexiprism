"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { runStylometricEngine } from "@/lib/engine1";
import { savePendingRun } from "@/lib/storage";
import { ALL_MBTI_CODES, FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import { QUESTION_BANK } from "@/data/questions";
import { useAnimatedNumber, useInViewOnce } from "@/lib/motion";
import type { SentenceAttribution, Temperament } from "@/types/aimbti";

const CognitivePrism3D = dynamic(
  () => import("./CognitivePrism3D").then((m) => m.CognitivePrism3D),
  { ssr: false }
);

const SANDBOX_PRESETS = [
  {
    label: "理性思辨",
    text: "我通常不急着对一件事表态，而是习惯先检查大家讨论的前提是不是同一个概念。很多争论其实只是定义没对齐。不过换个角度看，太纠结底层逻辑有时也会错过当下最简单的解法。",
  },
  {
    label: "细腻共情",
    text: "傍晚走在微凉的梧桐街上，总觉得路灯亮起的那一瞬间像某种温柔的宽恕。我很难对身边的沉默无动于衷，哪怕只是陌生人眉梢一闪而过的疲惫，也会在心里反复回响很久。",
  },
  {
    label: "务实行动",
    text: "面对模糊的需求，第一步一定是把目标拆成可验收的时间节点和责任清单。空谈宏大理念没有意义，先把最小版本跑通拿到真实反馈，再根据数据逐项迭代优化才是靠谱做法。",
  },
];

const TEMPERAMENT_GROUPS: Array<{
  key: Temperament;
  name: string;
  desc: string;
}> = [
  { key: "NT", name: "分析家谱系 · NT", desc: "系统建构、概念边界与战略推演" },
  { key: "NF", name: "外交家谱系 · NF", desc: "意义共鸣、价值底线与心理洞察" },
  { key: "SJ", name: "守护者谱系 · SJ", desc: "经验秩序、稳定契约与落地执行" },
  { key: "SP", name: "探险家谱系 · SP", desc: "感官敏锐、即时应变与现实直觉" },
];

const SPEC_ROWS = [
  {
    tag: "不止勾选",
    title: "用自己的话作答，告别刻板问卷",
    metric: "自由表达 · 逐句拆解",
    body: "不必在「非常同意」和「不太同意」之间反复纠结。像平时聊天或写日记那样自然表达，系统会从用词习惯、语气节奏和思考角度里，还原真实的性格底色，并告诉你每一句话如何影响结果。",
  },
  {
    tag: "表里对照",
    title: "看见表达外壳，也读懂深层思路",
    metric: "文风直觉 · 荣格八维",
    body: "把字面上的行文风格，与观点背后的荣格八维认知习惯放在一起对照——既呈现你内外一致的稳定特质，也坦诚捕捉外在语气与真实想法之间的微妙反差。",
  },
  {
    tag: "安静留存",
    title: "免登录即测，历次记录仅存本机",
    metric: "免注册 · 隐私归己",
    body: "打开即可开测，没有账号门槛，也没有次数套路。所有草稿与测试报告都保存在你自己的浏览器里，随时可以回头对比不同阶段的性格变化，或保存精美海报与继续追问。",
  },
];

function axisKeyFromFunction(fn: string): "ie" | "ns" | "tf" | "pj" | null {
  if (fn === "Ni" || fn === "Ne" || fn === "Si" || fn === "Se") return "ns";
  if (fn === "Ti" || fn === "Te" || fn === "Fi" || fn === "Fe") return "tf";
  return null;
}

export function LandingLowerSections() {
  const router = useRouter();
  const [sampleText, setSampleText] = useState(SANDBOX_PRESETS[0].text);
  const [selectedMbti, setSelectedMbti] = useState<(typeof ALL_MBTI_CODES)[number]>("INTP");
  const [hoveredAttr, setHoveredAttr] = useState<SentenceAttribution | null>(null);

  const sandboxRef = useRef<HTMLElement>(null);
  const specRef = useRef<HTMLElement>(null);
  const atlasRef = useRef<HTMLElement>(null);

  const sandboxVis = useInViewOnce(sandboxRef);
  const specVis = useInViewOnce(specRef);
  const atlasVis = useInViewOnce(atlasRef);

  const liveResult = useMemo(() => {
    const trimmed = sampleText.trim();
    if (trimmed.length < 8) return null;
    return runStylometricEngine([
      { questionId: -1, questionText: "即时试墨场", answer: trimmed },
    ]);
  }, [sampleText]);

  const handleLaunchFullAnalysis = () => {
    const trimmed = sampleText.trim();
    if (trimmed.length < 15) return;
    const runId = savePendingRun({
      mode: "style",
      entries: [{ questionId: -1, questionText: "自由原创文风文本", answer: trimmed }],
    });
    router.push(`/result?run=1&rid=${encodeURIComponent(runId)}`);
  };

  const liveTop = liveResult?.top3[0];
  const liveProfile = liveTop ? MBTI_PROFILES[liveTop.mbti] : null;
  const liveAttributions = liveResult?.perQuestion[0]?.attributions ?? [];
  const activeMbtiProfile = MBTI_PROFILES[selectedMbti];

  const animProb = useAnimatedNumber((liveTop?.probability ?? 0) * 100, 420);
  const animIe = useAnimatedNumber(
    liveResult ? ((liveResult.axisScores.ie + 1) / 2) * 100 : 50,
    420
  );
  const animNs = useAnimatedNumber(
    liveResult ? ((liveResult.axisScores.ns + 1) / 2) * 100 : 50,
    420
  );
  const animTf = useAnimatedNumber(
    liveResult ? ((liveResult.axisScores.tf + 1) / 2) * 100 : 50,
    420
  );
  const animPj = useAnimatedNumber(
    liveResult ? ((liveResult.axisScores.pj + 1) / 2) * 100 : 50,
    420
  );

  const hoveredAxisKey = hoveredAttr ? axisKeyFromFunction(hoveredAttr.dominantFunction) : null;

  const sandboxState = !sandboxVis.ready ? undefined : sandboxVis.revealed ? "visible" : "waiting";
  const specState = !specVis.ready ? undefined : specVis.revealed ? "visible" : "waiting";
  const atlasState = !atlasVis.ready ? undefined : atlasVis.revealed ? "visible" : "waiting";

  return (
    <div className="border-t border-[#d8dadd] text-[#0a0b0a]">
      {/* Section 2: Live Stylometry Sandbox — Edge-to-edge matte paper hairline grammar */}
      <section
        ref={sandboxRef}
        className="mx-auto max-w-[1344px] px-5 py-14 sm:px-10 lg:px-14"
      >
        <div
          data-state={sandboxState}
          className="arch-reveal flex flex-col gap-4 pb-5 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <h2
              className="m-0 text-2xl font-extrabold tracking-tight sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              即时试墨：随手写几句，立刻看倾向
            </h2>
            <p className="mt-1.5 mb-0 text-xs text-[#595b5e]">
              直接改写或输入几句话，实时看看你的用词和语气偏向哪种性格。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SANDBOX_PRESETS.map((preset) => {
              const isCurrent = sampleText.trim() === preset.text.trim();
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setSampleText(preset.text);
                    setHoveredAttr(null);
                  }}
                  className={`ink-press rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isCurrent
                      ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                      : "border-[#c5c7cb] bg-transparent text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
        <div
          aria-hidden="true"
          data-state={sandboxState}
          className="arch-hairline-draw h-px w-full bg-[#d8dadd]"
        />

        <div className="grid grid-cols-1 divide-y divide-[#d8dadd] border-b border-[#d8dadd] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Input & live LOSO stream */}
          <div className="lg:col-span-7 py-6 lg:pr-8 flex flex-col">
            <label htmlFor="sandbox-input" className="sr-only">
              输入一段文字预览实时性格倾向
            </label>
            <textarea
              id="sandbox-input"
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              rows={4}
              maxLength={800}
              placeholder="随便写两三句最近真实的想法、感受或吐槽……"
              className="w-full resize-y border border-[#c5c7cb] bg-[#fcfcfb] p-4 text-sm leading-7 text-[#0a0b0a] transition-colors duration-200 focus:border-[#0a0b0a] focus:bg-white focus:outline-none"
            />

            {/* Live exact-offset sentence attribution strip with hover axis resonance */}
            {liveAttributions.length > 0 && (
              <div className="mt-5 border-t border-[#d8dadd] pt-4">
                <div className="mb-2 flex flex-col gap-1 text-xs text-[#595b5e] sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0a0b0a]">逐句倾向预览</span>
                    {hoveredAttr && (
                      <span
                        key={hoveredAttr.id}
                        className="evidence-ink-in inline-flex items-center gap-1 rounded bg-[#0a0b0a] px-1.5 py-0.5 text-[10px] font-semibold text-[#f7f7f7]"
                      >
                        <span>{hoveredAttr.dominantFunction}</span>
                        <span>·</span>
                        <span>{hoveredAttr.rationaleTag}</span>
                        <span>→ {hoveredAttr.dominantMbti}</span>
                      </span>
                    )}
                  </div>
                  <span>悬停任意一句查看单句拉动 · 实线支持 / 虚线分流</span>
                </div>
                <div
                  className="text-sm leading-8 text-[#1c1d1e]"
                  onMouseLeave={() => setHoveredAttr(null)}
                >
                  {liveAttributions.map((attr) => {
                    const isSupport = attr.polarityTowardTop1 === "support";
                    const isOppose = attr.polarityTowardTop1 === "oppose";
                    const isHovered = hoveredAttr?.id === attr.id;
                    const bgAlpha = Math.round(attr.strength * 14) + (isHovered ? 8 : 0);
                    return (
                      <span
                        key={attr.id}
                        onMouseEnter={() => setHoveredAttr(attr)}
                        title={`${attr.dominantFunction} · ${attr.rationaleTag} (推向 ${attr.dominantMbti})`}
                        className="mr-1 inline rounded-[2px] px-0.5 py-0.5 transition-all duration-200 cursor-default"
                        style={{
                          backgroundColor: isSupport
                            ? `rgba(10, 11, 10, ${bgAlpha / 100})`
                            : isOppose
                              ? `rgba(89, 91, 94, ${bgAlpha / 100})`
                              : isHovered
                                ? "rgba(10, 11, 10, 0.06)"
                                : "transparent",
                          borderBottom: isSupport
                            ? "1.5px solid #0a0b0a"
                            : isOppose
                              ? "1.5px dashed #595b5e"
                              : "1px solid transparent",
                          boxShadow: isHovered ? "0 0 0 1px rgba(10, 11, 10, 0.45)" : "none",
                        }}
                      >
                        {attr.sentence}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-[#595b5e] tabular-nums">
                当前 {sampleText.trim().length} 字 ·{" "}
                {liveResult
                  ? `共 ${liveResult.sentenceCount} 句`
                  : "至少写满 8 字即可实时预览"}
              </div>
              <button
                type="button"
                disabled={sampleText.trim().length < 15}
                onClick={handleLaunchFullAnalysis}
                className="ink-press inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 cursor-pointer"
              >
                用这段文字生成完整报告
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Live Ink-Seismograph Readout on clean matte paper */}
          <div className="lg:col-span-5 py-6 lg:pl-8 flex flex-col justify-between">
            {liveResult && liveTop && liveProfile ? (
              <div className="space-y-5">
                <div className="flex items-baseline justify-between border-b border-[#d8dadd] pb-4">
                  <div>
                    <div className="text-xs font-medium text-[#595b5e]">
                      {liveResult.signalWeak
                        ? "字面倾向较均衡（可多写几句细节）"
                        : "实时文风倾向（示例预览）"}
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span
                        className="inline-flex text-3xl font-bold tracking-tight overflow-hidden"
                        style={{ fontFamily: "var(--font-condensed)" }}
                      >
                        {liveTop.mbti.split("").map((ch, idx) => (
                          <span
                            key={`${idx}-${ch}`}
                            className="glyph-slot-condense"
                            style={{ animationDelay: `${idx * 35}ms` }}
                          >
                            {ch}
                          </span>
                        ))}
                      </span>
                      <span
                        key={liveProfile.title}
                        className="sheet-slip-in text-lg font-extrabold text-[#0a0b0a]"
                      >
                        {liveProfile.title}
                      </span>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xl font-extrabold">
                      {animProb.toFixed(1)}%
                    </div>
                    <div className="text-xs text-[#595b5e]">当前匹配度</div>
                  </div>
                </div>

                <div className="space-y-3">
                  {(
                    [
                      { key: "ie", left: "I 内倾", right: "E 外倾", pct: animIe },
                      { key: "ns", left: "S 实感", right: "N 直觉", pct: animNs },
                      { key: "tf", left: "F 情感", right: "T 思考", pct: animTf },
                      { key: "pj", left: "P 感知", right: "J 判断", pct: animPj },
                    ] as const
                  ).map((axis) => {
                    const rounded = Math.round(axis.pct);
                    const isResonating = hoveredAxisKey === axis.key;
                    return (
                      <div
                        key={axis.key}
                        className="space-y-1 transition-opacity duration-200"
                        style={{
                          opacity: hoveredAxisKey && !isResonating ? 0.58 : 1,
                        }}
                      >
                        <div className="flex justify-between text-xs font-semibold tabular-nums">
                          <span className={rounded < 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                            {axis.left} {100 - rounded}%
                          </span>
                          <span className={rounded >= 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                            {rounded}% {axis.right}
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-[#e2e3e6]">
                          <div
                            className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                            style={{ left: "50%" }}
                          />
                          <div
                            className="absolute top-0 bottom-0 rounded-full bg-[#0a0b0a]"
                            style={{
                              left: axis.pct >= 50 ? "50%" : `${axis.pct}%`,
                              width: `${Math.abs(axis.pct - 50)}%`,
                              transition:
                                "left 340ms cubic-bezier(0.16, 1, 0.3, 1), width 340ms cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                          {/* Vernier precision marker dot */}
                          <div
                            aria-hidden="true"
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0a0b0a] bg-[#f7f7f7]"
                            style={{
                              left: `${axis.pct}%`,
                              transform: `translate(-50%, -50%) scale(${isResonating ? 1.35 : 1})`,
                              transition:
                                "left 340ms cubic-bezier(0.16, 1, 0.3, 1), transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 text-xs tabular-nums">
                  <span className="text-[#595b5e]">相近类型：</span>
                  {liveResult.top3.map((item, idx) => (
                    <span
                      key={item.mbti}
                      className={`rounded-full border px-2.5 py-0.5 font-semibold transition-colors duration-200 ${
                        idx === 0
                          ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                          : "border-[#c5c7cb] text-[#0a0b0a]"
                      }`}
                    >
                      {item.mbti} {(item.probability * 100).toFixed(1)}%
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-[#595b5e]">
                写满 8 个字，这里就会实时浮现你的性格倾向。
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Product Value Proposition — Matte-Paper Hairline Spec Table with ruling-pen draws */}
      <section
        ref={specRef}
        className="mx-auto max-w-[1344px] px-5 py-12 sm:px-10 lg:px-14"
      >
        <div
          aria-hidden="true"
          data-state={specState}
          className="arch-hairline-draw h-px w-full bg-[#d8dadd]"
        />
        <div className="divide-y divide-[#d8dadd] border-b border-[#d8dadd]">
          {SPEC_ROWS.map((row, idx) => (
            <div
              key={row.tag}
              data-state={specState}
              className="arch-reveal group grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline"
              style={{ transitionDelay: `${idx * 85}ms` }}
            >
              <div className="md:col-span-1 xl:col-span-2 whitespace-nowrap text-xs font-bold text-[#595b5e] transition-colors duration-200 group-hover:text-[#0a0b0a]">
                {row.tag}
              </div>
              <h3 className="m-0 md:col-span-4 xl:col-span-3 text-base xl:text-lg font-extrabold tracking-tight text-[#0a0b0a]">
                {row.title}
              </h3>
              <p className="m-0 md:col-span-5 text-sm leading-relaxed text-[#404040]">
                {row.body}
              </p>
              <div className="md:col-span-2 md:text-right whitespace-nowrap text-xs font-semibold text-[#595b5e] tabular-nums">
                {row.metric}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 16-Type Temperament Atlas — Flat Hairline Matrix + Morphing Cognitive Prism */}
      <section
        ref={atlasRef}
        className="mx-auto max-w-[1344px] px-5 py-14 sm:px-10 lg:px-14"
      >
        <div
          data-state={atlasState}
          className="arch-reveal flex flex-col gap-4 pb-5 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <h2
              className="m-0 text-2xl font-extrabold tracking-tight sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              十六种性格的表达气质
            </h2>
            <p className="mt-1.5 mb-0 text-xs text-[#595b5e]">
              点选任意类型，观察右侧认知几何棱镜的实时变形、表达习惯与荣格核心功能。
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/result?demo=1"
              className="cta-ink-flood ink-press relative inline-flex items-center gap-1.5 overflow-hidden rounded border border-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline"
            >
              <span className="relative z-10">查看示例报告</span>
            </Link>
            <Link
              href="/bank"
              className="ink-press inline-flex items-center gap-1.5 rounded border border-[#c5c7cb] px-4 py-2 text-xs font-semibold text-[#404040] no-underline hover:border-[#0a0b0a] hover:text-[#0a0b0a]"
            >
              浏览 {QUESTION_BANK.length} 道情景思辨题
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div
          aria-hidden="true"
          data-state={atlasState}
          className="arch-hairline-draw h-px w-full bg-[#d8dadd]"
        />

        <div className="grid grid-cols-1 divide-y divide-[#d8dadd] border-b border-[#d8dadd] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="lg:col-span-7 grid grid-cols-1 divide-y divide-[#d8dadd] sm:grid-cols-2 sm:divide-x">
            {TEMPERAMENT_GROUPS.map((group) => {
              const members = ALL_MBTI_CODES.filter(
                (c) => MBTI_PROFILES[c].temperament === group.key
              );
              return (
                <div key={group.key} className="p-5">
                  <div className="text-xs font-bold text-[#0a0b0a]">{group.name}</div>
                  <div className="mt-0.5 text-xs text-[#595b5e]">{group.desc}</div>
                  <div className="mt-3.5 grid grid-cols-2 gap-1.5">
                    {members.map((code) => {
                      const p = MBTI_PROFILES[code];
                      const active = selectedMbti === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedMbti(code)}
                          className={`ink-press flex items-baseline justify-between border px-2.5 py-2 text-left transition-colors duration-200 cursor-pointer ${
                            active
                              ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                              : "border-[#d8dadd] bg-transparent text-[#0a0b0a] hover:border-[#0a0b0a]"
                          }`}
                        >
                          <span
                            className="text-sm font-bold"
                            style={{ fontFamily: "var(--font-condensed)" }}
                          >
                            {code}
                          </span>
                          <span
                            className={`text-xs transition-colors duration-200 ${
                              active ? "text-[#d8dadd]" : "text-[#595b5e]"
                            }`}
                          >
                            {p.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Type Architectural Detail Panel with Live Morphing Cognitive Prism */}
          <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-[#d8dadd] pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span
                      className="inline-flex text-4xl font-bold tracking-tight overflow-hidden"
                      style={{ fontFamily: "var(--font-condensed)" }}
                    >
                      {activeMbtiProfile.code.split("").map((ch, idx) => (
                        <span
                          key={`${idx}-${ch}`}
                          className="glyph-slot-condense"
                          style={{ animationDelay: `${idx * 35}ms` }}
                        >
                          {ch}
                        </span>
                      ))}
                    </span>
                    <span
                      key={activeMbtiProfile.title}
                      className="sheet-slip-in text-xl font-extrabold"
                    >
                      {activeMbtiProfile.title}
                    </span>
                  </div>
                  <div className="mt-2">
                    <span className="inline-block rounded-full border border-[#c5c7cb] px-2.5 py-0.5 text-xs font-semibold text-[#404040]">
                      {activeMbtiProfile.nickname}
                    </span>
                  </div>
                </div>

                {/* Interactive draggable 3D monochrome cognitive ink crystal (falls back to 2D SVG) */}
                <CognitivePrism3D
                  code={activeMbtiProfile.code}
                  stack={activeMbtiProfile.stack}
                  variant="atlas"
                />
              </div>

              <div key={activeMbtiProfile.code} className="sheet-slip-in">
                <p className="mt-4 text-sm font-bold leading-relaxed text-[#0a0b0a]">
                  「{activeMbtiProfile.oneLiner}」
                </p>
                <p className="mt-2 text-xs leading-6 text-[#404040]">
                  {activeMbtiProfile.writingSignature}
                </p>

                <div className="mt-5">
                  <div className="text-xs font-bold text-[#595b5e] mb-2.5">
                    核心认知功能
                  </div>
                  <div className="grid grid-cols-4 border border-[#d8dadd] divide-x divide-[#d8dadd]">
                    {activeMbtiProfile.stack.map((fn, idx) => (
                      <div
                        key={fn}
                        className="evidence-ink-in p-2.5 text-center"
                        style={{ animationDelay: `${idx * 45}ms` }}
                      >
                        <div className="text-[11px] text-[#595b5e]">
                          {["主导", "辅助", "第三", "劣势"][idx]}
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold">{fn}</div>
                        <div className="text-[11px] text-[#404040]">
                          {FUNCTION_META[fn].cnName}
                        </div>
                        <div className="mt-2 h-[2px] w-full bg-[#e5e6e8] overflow-hidden">
                          <div
                            className="hero-bar-fill-x h-full bg-[#0a0b0a] origin-left"
                            style={{
                              width: `${[92, 74, 52, 34][idx]}%`,
                              animationDelay: `${100 + idx * 55}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2.5 pt-5 border-t border-[#d8dadd]">
              <Link
                href="/qa?len=5"
                className="ink-press flex-1 rounded bg-[#0a0b0a] py-2.5 text-center text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628]"
              >
                5 题快速测
              </Link>
              <Link
                href="/qa"
                className="cta-ink-flood ink-press relative flex-1 overflow-hidden rounded border border-[#0a0b0a] py-2.5 text-center text-xs font-semibold text-[#0a0b0a] no-underline"
              >
                <span className="relative z-10">10 题完整测</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Architectural Footer */}
      <footer className="border-t border-[#d8dadd]">
        <div className="mx-auto flex max-w-[1344px] flex-col items-start justify-between gap-3 px-5 py-6 text-xs text-[#595b5e] sm:flex-row sm:items-center sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#0a0b0a]">言棱 · LexiPrism</span>
            <span>从真实文字读懂你的性格</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>免登录 · 记录仅存本机</span>
            <Link href="/qa" className="text-[#404040] hover:text-[#0a0b0a] no-underline">
              哲学简答
            </Link>
            <Link href="/style" className="text-[#404040] hover:text-[#0a0b0a] no-underline">
              文字速测
            </Link>
            <Link href="/history" className="text-[#404040] hover:text-[#0a0b0a] no-underline">
              历史记录
            </Link>
            <Link href="/bank" className="text-[#404040] hover:text-[#0a0b0a] no-underline">
              精选 {QUESTION_BANK.length} 题
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
