"use client";

import { useEffect, useState } from "react";
import { X, Cpu, KeyRound, Check, RotateCcw, ShieldCheck } from "lucide-react";
import { loadLlmConfig, saveLlmConfig } from "@/lib/storage";
import type { LlmClientConfig } from "@/types/aimbti";

interface ApiSettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  onConfigChange?: (cfg: LlmClientConfig) => void;
}

const PRESETS = [
  {
    label: "DeepSeek 官方",
    apiBase: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    label: "OpenAI 官方",
    apiBase: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    label: "Gemini 兼容端点",
    apiBase: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
  },
];

export function ApiSettingsDrawer({
  open,
  onClose,
  onConfigChange,
}: ApiSettingsDrawerProps) {
  const [cfg, setCfg] = useState<LlmClientConfig>({
    enabled: true,
    useCustomKey: false,
    apiBase: "",
    apiKey: "",
    model: "",
  });
  const [savedToast, setSavedToast] = useState(false);
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setCfg(loadLlmConfig());
      setSavedToast(false);
      setRendered(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), 230);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!rendered) return null;

  const handleSave = () => {
    const cleaned: LlmClientConfig = {
      enabled: cfg.enabled,
      useCustomKey: cfg.useCustomKey,
      apiBase: cfg.apiBase.trim(),
      apiKey: cfg.apiKey.trim(),
      model: cfg.model.trim(),
    };
    saveLlmConfig(cleaned);
    onConfigChange?.(cleaned);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleReset = () => {
    const defaults: LlmClientConfig = {
      enabled: true,
      useCustomKey: false,
      apiBase: "",
      apiKey: "",
      model: "",
    };
    setCfg(defaults);
    saveLlmConfig(defaults);
    onConfigChange?.(defaults);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div
      data-open={visible ? "true" : "false"}
      className="drawer-scrim fixed inset-0 z-50 flex justify-end bg-[#0a0b0a]/25 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI 深度解读设置"
      onClick={onClose}
    >
      <div
        data-open={visible ? "true" : "false"}
        className="drawer-sheet relative flex h-full w-full max-w-[440px] flex-col border-l border-[#d8dadd] bg-[#f7f7f7] text-[#0a0b0a] shadow-2xl"
        style={{
          backgroundImage: "url('/assets/plates/paper-texture.png')",
          backgroundRepeat: "repeat",
          backgroundSize: "420px 480px",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d8dadd] px-6 py-5">
          <h2 className="m-0 text-lg font-bold tracking-tight">
            AI 深度解读设置
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#d8dadd] text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Engine 1 status */}
          <div className="border border-[#d8dadd] bg-white/60 p-4 rounded-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Cpu className="h-4 w-4 text-[#0a0b0a]" />
                <span>即时文风分析</span>
              </div>
              <span className="rounded-full border border-[#0a0b0a] px-2.5 py-0.5 text-[11px] font-semibold">
                始终开启
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#404040]">
              无需联网，在你写下文字的同时即可从用词习惯与语气节奏里捕捉性格线索，并给出逐句拆解。
            </p>
          </div>

          {/* Engine 2 toggle */}
          <div className="space-y-4 border border-[#d8dadd] bg-white/60 p-4 rounded-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <KeyRound className="h-4 w-4 text-[#0a0b0a]" />
                <span>AI 深度解读与追问</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={cfg.enabled}
                onClick={() => setCfg((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className={`relative h-6 w-11 rounded-full border transition-colors cursor-pointer ${
                  cfg.enabled
                    ? "border-[#0a0b0a] bg-[#0a0b0a]"
                    : "border-[#c5c7cb] bg-[#e5e6e8]"
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-[#f7f7f7] transition-transform ${
                    cfg.enabled ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {cfg.enabled ? (
              <div className="space-y-4 pt-1">
                {/* Mode selector */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCfg((prev) => ({ ...prev, useCustomKey: false }))}
                    className={`rounded border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      !cfg.useCustomKey
                        ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                        : "border-[#d8dadd] bg-transparent text-[#404040] hover:border-[#0a0b0a]"
                    }`}
                  >
                    <div className="font-bold">站点默认服务</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        !cfg.useCustomKey ? "text-[#c5c7cb]" : "text-[#595b5e]"
                      }`}
                    >
                      无需配置，直接使用
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCfg((prev) => ({ ...prev, useCustomKey: true }))}
                    className={`rounded border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      cfg.useCustomKey
                        ? "border-[#0a0b0a] bg-[#0a0b0a] text-[#f7f7f7]"
                        : "border-[#d8dadd] bg-transparent text-[#404040] hover:border-[#0a0b0a]"
                    }`}
                  >
                    <div className="font-bold">使用自己的密钥</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        cfg.useCustomKey ? "text-[#c5c7cb]" : "text-[#595b5e]"
                      }`}
                    >
                      支持主流 AI 接口
                    </div>
                  </button>
                </div>

                {!cfg.useCustomKey ? (
                  <div className="rounded border border-[#d8dadd] bg-[#f7f7f7]/90 p-3 text-xs leading-relaxed text-[#404040]">
                    默认使用本站提供的 AI 解读服务。如果当前站点暂未开启默认服务，仍可完整查看即时文风分析与逐句拆解，也可随时切换为自己的密钥解锁深度解读与追问。
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold text-[#595b5e]">
                        常用服务商预设
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESETS.map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              setCfg((prev) => ({
                                ...prev,
                                apiBase: p.apiBase,
                                model: p.model,
                              }))
                            }
                            className="rounded-full border border-[#c5c7cb] px-2.5 py-1 text-[11px] text-[#404040] hover:border-[#0a0b0a] hover:text-[#0a0b0a] transition-colors cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#0a0b0a]">
                        API Base URL
                      </span>
                      <input
                        type="url"
                        value={cfg.apiBase}
                        onChange={(e) =>
                          setCfg((prev) => ({ ...prev, apiBase: e.target.value }))
                        }
                        placeholder="https://api.deepseek.com/v1"
                        className="w-full rounded border border-[#c5c7cb] bg-white px-3 py-2 text-xs font-mono text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#0a0b0a]">
                        API Key
                      </span>
                      <input
                        type="password"
                        value={cfg.apiKey}
                        onChange={(e) =>
                          setCfg((prev) => ({ ...prev, apiKey: e.target.value }))
                        }
                        placeholder="sk-..."
                        className="w-full rounded border border-[#c5c7cb] bg-white px-3 py-2 text-xs font-mono text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#0a0b0a]">
                        模型名称（Model）
                      </span>
                      <input
                        type="text"
                        value={cfg.model}
                        onChange={(e) =>
                          setCfg((prev) => ({ ...prev, model: e.target.value }))
                        }
                        placeholder="deepseek-chat / gpt-4o-mini / gemini-2.5-flash"
                        className="w-full rounded border border-[#c5c7cb] bg-white px-3 py-2 text-xs font-mono text-[#0a0b0a] focus:border-[#0a0b0a] focus:outline-none"
                      />
                    </label>

                    <div className="flex items-start gap-2 rounded border border-[#d8dadd] bg-[#f7f7f7] p-2.5 text-[11px] leading-relaxed text-[#404040]">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0a0b0a]" />
                      <span>
                        密钥仅保存在你当前浏览器中，只在生成报告与追问时使用，不会被网站收集或保存。
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[#595b5e]">
                已关闭 AI 深度解读。当前将只展示即时文风分析与逐句拆解，提交后可立刻看到结果。
              </p>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-[#d8dadd] px-6 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#595b5e] hover:text-[#0a0b0a] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复默认
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded bg-[#0a0b0a] px-4 py-2 text-xs font-semibold text-[#f7f7f7] hover:bg-[#242628] transition-colors cursor-pointer"
          >
            {savedToast ? (
              <>
                <Check className="h-3.5 w-3.5" />
                已保存
              </>
            ) : (
              "保存配置"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
