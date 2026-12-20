"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Trash2, FileText } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { STYLE_MAX_LEN, STYLE_MIN_LEN } from "@/data/questions";
import { runStylometricEngine } from "@/lib/engine1";
import { MBTI_PROFILES } from "@/data/mbtiProfiles";
import { useAnimatedNumber } from "@/lib/motion";
import { createEmptyDraft, loadDraft, saveDraft, savePendingRun } from "@/lib/storage";

const STYLE_SAMPLES = [
  {
    title: "深夜随笔（偏理性思辨）",
    text: "最近越来越觉得，很多焦虑并不是因为事情本身有多复杂，而是我们把「尚未验证的假设」提前当成了既定事实。比如每次面对一个新决定，我总会先在脑子里画出三四条推演分支，试图找到那个逻辑上完全无懈可击的方案。但现实往往不按公理运转——等你把所有边界条件都补全时，窗口期早就关上了。不过换个角度看，这种慢半拍的审慎也确实帮我躲过了不少盲目跟风的坑。",
  },
  {
    title: "日常记录（偏细腻共情）",
    text: "今天地铁站出口突然下起急雨，看见一个阿姨默默把半边伞往旁边淋湿的陌生女孩肩上挪了挪，那一秒突然觉得这座总是行色匆匆的城市原来也有柔软的缝隙。我好像一直很容易被这种微小而真实的善意击中，也总会在事后反复回味当时空气里的雨水和温度。有时候会羡慕那些能把情绪一键静音的人，但转念一想，如果连这份敏感都失去了，世界大概也会跟着褪色吧。",
  },
  {
    title: "工作复盘（偏条理实干）",
    text: "这次活动复盘核心问题就三条：第一，前期物料清单没有明确到具体负责人和截止小时数，导致临场出现两处衔接断层；第二，现场动线缺少明显的地面指引标识，观众在签到口滞留超过四分钟；第三，备用电源和麦架没有提前一天做满载实测。下周开始我们直接按标准检查表逐项打勾签字，每个环节只留一个第一责任人，把可控变量先全部锁死再谈创意加分。",
  },
];

export default function StylePage() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadDraft("style").then((d) => {
      if (d?.styleText) setText(d.styleText);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      void saveDraft({
        ...createEmptyDraft("style"),
        styleText: text,
      });
    }, 450);
    return () => window.clearTimeout(t);
  }, [text, hydrated]);

  const preview = useMemo(() => {
    const trimmed = text.trim();
    if (trimmed.length < STYLE_MIN_LEN) return null;
    return runStylometricEngine([
      { questionId: -1, questionText: "自由原创文风文本", answer: trimmed },
    ]);
  }, [text]);

  const animPreviewProb = useAnimatedNumber(
    preview ? preview.top3[0].probability * 100 : 0,
    380
  );

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (trimmed.length < STYLE_MIN_LEN) return;
    const runId = savePendingRun({
      mode: "style",
      entries: [{ questionId: -1, questionText: "自由原创文风文本", answer: trimmed }],
    });
    router.push(`/result?run=1&rid=${encodeURIComponent(runId)}`);
  };

  return (
    <AppShell
      pageTitle="粘贴文字速测"
      pageSubtitle="粘贴 15–3000 字你平时写过的原创文字（日记、随笔、影评、聊天记录或工作复盘都可以），从自然表达里读出你的性格倾向。"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 border border-[#d8dadd] bg-white/80 rounded-md p-5 sm:p-7 flex flex-col">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0a0b0a]">
              粘贴你的原创文字（100–600 字效果更佳）
            </span>
            <button
              type="button"
              onClick={() => setText("")}
              disabled={!text}
              className="inline-flex items-center gap-1 text-xs text-[#595b5e] hover:text-[#0a0b0a] disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空
            </button>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, STYLE_MAX_LEN))}
            rows={12}
            placeholder="直接粘贴你写过的段落——发过的动态、影评、日记、随笔或给朋友的留言都可以。请尽量使用自己真实写下的文字，不要粘贴 AI 代写内容……"
            className="w-full flex-1 resize-y rounded-md border border-[#c5c7cb] bg-[#fcfcfb] p-4 text-[15px] leading-8 text-[#0a0b0a] focus:border-[#0a0b0a] focus:bg-white focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e6e8] pt-4">
            <div className="text-xs tabular-nums text-[#595b5e]">
              <span
                className={
                  text.trim().length >= STYLE_MIN_LEN ? "font-bold text-[#0a0b0a]" : ""
                }
              >
                {text.trim().length}
              </span>{" "}
              / {STYLE_MAX_LEN} 字
              {preview && ` · 共 ${preview.sentenceCount} 句`}
            </div>
            <button
              type="button"
              disabled={text.trim().length < STYLE_MIN_LEN}
              onClick={handleSubmit}
              className="ink-press inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-5 py-2.5 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              生成性格报告
            </button>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          {/* Quick sample loader */}
          <div className="border border-[#d8dadd] bg-white/75 rounded-md p-5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0a0b0a]">
              <FileText className="h-3.5 w-3.5" />
              <span>手头没有文字？试试示例段落</span>
            </div>
            <div className="mt-3 space-y-2">
              {STYLE_SAMPLES.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setText(s.text)}
                  className="w-full rounded border border-[#d8dadd] bg-[#f7f7f7]/80 px-3 py-2.5 text-left hover:border-[#0a0b0a] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-[#0a0b0a]">{s.title}</div>
                  <div className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#595b5e]">
                    {s.text}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Live signal preview */}
          <div className="border border-[#d8dadd] bg-white/75 rounded-md p-5">
            <div className="text-xs font-bold text-[#595b5e]">
              实时倾向预览
            </div>
            {preview ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-baseline justify-between">
                  <div className="flex items-baseline">
                    <span
                      className="inline-flex text-2xl font-bold overflow-hidden"
                      style={{ fontFamily: "var(--font-condensed)" }}
                    >
                      {preview.top3[0].mbti.split("").map((ch, idx) => (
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
                      key={preview.top3[0].mbti}
                      className="sheet-slip-in ml-2 text-sm font-bold"
                    >
                      {MBTI_PROFILES[preview.top3[0].mbti].title}
                    </span>
                  </div>
                  <span className="text-sm font-bold tabular-nums">
                    {animPreviewProb.toFixed(1)}%
                  </span>
                </div>
                <p className="m-0 text-[11px] leading-relaxed text-[#404040]">
                  {preview.signalWeak
                    ? "当前文字字面偏向较均衡，提交后由独立双盲语义分析结合上下文再做深度判断。"
                    : "这是根据字面风格生成的初步判断；点击「生成性格报告」即可查看完整的四维分析、荣格八维与逐句拆解。"}
                </p>
              </div>
            ) : (
              <p className="mt-2 mb-0 text-xs leading-relaxed text-[#595b5e]">
                输入至少 {STYLE_MIN_LEN} 个字，这里就会实时浮现你的初步性格倾向。
              </p>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
