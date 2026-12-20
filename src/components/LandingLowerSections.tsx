"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { runStylometricEngine } from "@/lib/engine1";
import { ALL_MBTI_CODES, FUNCTION_META, MBTI_PROFILES } from "@/data/mbtiProfiles";
import { QUESTION_BANK } from "@/data/questions";
import type { Temperament } from "@/types/aimbti";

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

export function LandingLowerSections() {
  const router = useRouter();
  const [sampleText, setSampleText] = useState(SANDBOX_PRESETS[0].text);
  const [selectedMbti, setSelectedMbti] = useState<(typeof ALL_MBTI_CODES)[number]>("INTP");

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
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        "lexiprism:pending-run",
        JSON.stringify({
          mode: "style",
          entries: [{ questionId: -1, questionText: "自由原创文风文本", answer: trimmed }],
        })
      );
    }
    router.push("/result?run=1");
  };

  const liveTop = liveResult?.top3[0];
  const liveProfile = liveTop ? MBTI_PROFILES[liveTop.mbti] : null;
  const liveAttributions = liveResult?.perQuestion[0]?.attributions ?? [];
  const activeMbtiProfile = MBTI_PROFILES[selectedMbti];

  return (
    <div className="border-t border-[#d8dadd] text-[#0a0b0a]">
      {/* Section 2: Live Stylometry Sandbox — Edge-to-edge matte paper hairline grammar (no rounded cards, no uppercase eyebrows) */}
      <section className="mx-auto max-w-[1344px] px-5 py-14 sm:px-10 lg:px-14">
        <div className="flex flex-col gap-4 border-b border-[#d8dadd] pb-5 md:flex-row md:items-end md:justify-between">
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
            {SANDBOX_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSampleText(preset.text)}
                className="rounded-full border border-[#c5c7cb] px-3 py-1 text-xs font-medium text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer bg-transparent"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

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
              className="w-full resize-y border border-[#c5c7cb] bg-[#fcfcfb] p-4 text-sm leading-7 text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
            />

            {/* Live exact-offset sentence attribution strip */}
            {liveAttributions.length > 0 && (
              <div className="mt-5 border-t border-[#d8dadd] pt-4">
                <div className="mb-2 flex flex-col gap-1 text-xs text-[#595b5e] sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-bold text-[#0a0b0a]">
                    逐句倾向预览
                  </span>
                  <span>实线下划线 = 支持当前类型 · 虚线 = 偏向其他类型</span>
                </div>
                <div className="text-sm leading-8 text-[#1c1d1e]">
                  {liveAttributions.map((attr) => {
                    const isSupport = attr.polarityTowardTop1 === "support";
                    const isOppose = attr.polarityTowardTop1 === "oppose";
                    const bgAlpha = Math.round(attr.strength * 14);
                    return (
                      <span
                        key={attr.id}
                        title={`${attr.dominantFunction} · ${attr.rationaleTag} (推向 ${attr.dominantMbti})`}
                        className="mr-1 inline px-0.5 py-0.5 transition-colors"
                        style={{
                          backgroundColor: isSupport
                            ? `rgba(10, 11, 10, ${bgAlpha / 100})`
                            : isOppose
                              ? `rgba(89, 91, 94, ${bgAlpha / 100})`
                              : "transparent",
                          borderBottom: isSupport
                            ? "1.5px solid #0a0b0a"
                            : isOppose
                              ? "1.5px dashed #595b5e"
                              : "1px solid transparent",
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
                className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 transition-colors cursor-pointer"
              >
                用这段文字生成完整报告
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Live readout on clean matte paper */}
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
                        className="text-3xl font-bold tracking-tight"
                        style={{ fontFamily: "var(--font-condensed)" }}
                      >
                        {liveTop.mbti}
                      </span>
                      <span className="text-lg font-extrabold text-[#0a0b0a]">
                        {liveProfile.title}
                      </span>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xl font-extrabold">
                      {(liveTop.probability * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-[#595b5e]">当前匹配度</div>
                  </div>
                </div>

                <div className="space-y-3">
                  {(
                    [
                      { key: "ie", left: "I 内倾", right: "E 外倾", val: liveResult.axisScores.ie },
                      { key: "ns", left: "S 实感", right: "N 直觉", val: liveResult.axisScores.ns },
                      { key: "tf", left: "F 情感", right: "T 思考", val: liveResult.axisScores.tf },
                      { key: "pj", left: "P 感知", right: "J 判断", val: liveResult.axisScores.pj },
                    ] as const
                  ).map((axis) => {
                    const pct = Math.round(((axis.val + 1) / 2) * 100);
                    return (
                      <div key={axis.key} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold tabular-nums">
                          <span className={pct < 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                            {axis.left} {100 - pct}%
                          </span>
                          <span className={pct >= 50 ? "text-[#0a0b0a]" : "text-[#595b5e]"}>
                            {pct}% {axis.right}
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-[#e2e3e6]">
                          <div
                            className="absolute top-0 bottom-0 w-px bg-[#9fa3a9]"
                            style={{ left: "50%" }}
                          />
                          <div
                            className="absolute top-0 bottom-0 rounded-full bg-[#0a0b0a] transition-all duration-200"
                            style={{
                              left: pct >= 50 ? "50%" : `${pct}%`,
                              width: `${Math.abs(pct - 50)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 text-xs tabular-nums">
                  <span className="text-[#595b5e]">相近类型：</span>
                  {liveResult.top3.map((item) => (
                    <span
                      key={item.mbti}
                      className="rounded-full border border-[#c5c7cb] px-2.5 py-0.5 font-semibold"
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

      {/* Section 3: Product Value Proposition — Matte-Paper Hairline Spec Table */}
      <section className="mx-auto max-w-[1344px] px-5 py-12 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 border-y border-[#d8dadd] divide-y divide-[#d8dadd]">
          {[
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
          ].map((row) => (
            <div
              key={row.tag}
              className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline"
            >
              <div className="md:col-span-1 xl:col-span-2 whitespace-nowrap text-xs font-bold text-[#595b5e]">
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

      {/* Section 4: 16-Type Temperament Atlas — Flat Hairline Matrix */}
      <section className="mx-auto max-w-[1344px] px-5 py-14 sm:px-10 lg:px-14">
        <div className="flex flex-col gap-4 border-b border-[#d8dadd] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              className="m-0 text-2xl font-extrabold tracking-tight sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              十六种性格的表达气质
            </h2>
            <p className="mt-1.5 mb-0 text-xs text-[#595b5e]">
              点选任意类型，看看他们常见的表达习惯与荣格核心功能。
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/result?demo=1"
              className="inline-flex items-center gap-1.5 rounded border border-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7] transition-colors"
            >
              查看示例报告
            </Link>
            <Link
              href="/bank"
              className="inline-flex items-center gap-1.5 rounded border border-[#c5c7cb] px-4 py-2 text-xs font-semibold text-[#404040] no-underline hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors"
            >
              浏览 {QUESTION_BANK.length} 道情景思辨题
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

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
                          className={`flex items-baseline justify-between border px-2.5 py-2 text-left transition-colors cursor-pointer ${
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
                            className={`text-xs ${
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

          {/* Selected Type Architectural Detail Panel */}
          <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between border-b border-[#d8dadd] pb-4">
                <div className="flex items-baseline gap-2.5">
                  <span
                    className="text-4xl font-bold tracking-tight"
                    style={{ fontFamily: "var(--font-condensed)" }}
                  >
                    {activeMbtiProfile.code}
                  </span>
                  <span className="text-xl font-extrabold">{activeMbtiProfile.title}</span>
                </div>
                <span className="rounded-full border border-[#c5c7cb] px-2.5 py-0.5 text-xs font-semibold text-[#404040]">
                  {activeMbtiProfile.nickname}
                </span>
              </div>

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
                    <div key={fn} className="p-2.5 text-center">
                      <div className="text-[11px] text-[#595b5e]">
                        {["主导", "辅助", "第三", "劣势"][idx]}
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold">{fn}</div>
                      <div className="text-[11px] text-[#404040]">
                        {FUNCTION_META[fn].cnName}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2.5 pt-5 border-t border-[#d8dadd]">
              <Link
                href="/qa?len=5"
                className="flex-1 rounded bg-[#0a0b0a] py-2.5 text-center text-xs font-semibold text-[#f7f7f7] no-underline hover:bg-[#242628] transition-colors"
              >
                5 题快速测
              </Link>
              <Link
                href="/qa"
                className="flex-1 rounded border border-[#0a0b0a] py-2.5 text-center text-xs font-semibold text-[#0a0b0a] no-underline hover:bg-[#0a0b0a] hover:text-[#f7f7f7] transition-colors"
              >
                10 题完整测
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
