import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Smartphone,
  X,
} from "lucide-react";
import type { CanvasArtifact } from "../types/chat";

interface CanvasPanelProps {
  artifact: CanvasArtifact;
  onUpdateCode: (nextCode: string) => void;
  onClose: () => void;
}

const PREVIEWABLE = new Set(["html", "htm", "svg", "xml"]);

export const CanvasPanel: React.FC<CanvasPanelProps> = ({
  artifact,
  onUpdateCode,
  onClose,
}) => {
  const isPreviewable = PREVIEWABLE.has(artifact.language.toLowerCase());
  const [tab, setTab] = useState<"preview" | "code">(isPreviewable ? "preview" : "code");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [copied, setCopied] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setTab(isPreviewable ? "preview" : "code");
  }, [artifact.id, isPreviewable]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      html: "html",
      htm: "html",
      svg: "svg",
      typescript: "ts",
      ts: "ts",
      tsx: "tsx",
      javascript: "js",
      js: "js",
      python: "py",
      css: "css",
      json: "json",
      markdown: "md",
      md: "md",
    };
    const ext = extMap[artifact.language.toLowerCase()] || "txt";
    const blob = new Blob([artifact.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bilsuvar-studio.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const srcDoc =
    artifact.language.toLowerCase() === "svg"
      ? `<!doctype html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#ffffff;">${artifact.code}</body></html>`
      : artifact.code;

  return (
    <section
      className={`flex flex-col bg-white dark:bg-[#0C0C0F] border-zinc-200 dark:border-zinc-800 h-full shrink-0 ${
        isFullscreen
          ? "fixed inset-0 z-50 w-full"
          : "fixed inset-0 z-40 lg:static lg:z-auto lg:w-[46%] xl:w-[45%] lg:border-l"
      }`}
    >
      {/* Canvas Header */}
      <div className="flex items-center justify-between gap-3 h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {artifact.title}
          </span>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
            · {artifact.language}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isPreviewable && (
            <div className="flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setTab("preview")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === "preview"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Önizləmə</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("code")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === "code"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Kod</span>
              </button>
            </div>
          )}

          {tab === "preview" && isPreviewable && (
            <div className="hidden sm:flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                aria-label="Masaüstü görünüş"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewport === "desktop"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                aria-label="Mobil görünüş"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewport === "mobile"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {tab === "preview" && isPreviewable && (
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Yenidən başlat"
              aria-label="Yenidən başlat"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Tam ekrandan çıx" : "Tam ekran"}
            aria-label={isFullscreen ? "Tam ekrandan çıx" : "Tam ekran"}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Kodu kopyala"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? "Kopyalandı" : "Kopyala"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Faylı yüklə"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Canvas panelini bağla"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Canvas Body */}
      <div className="flex-1 overflow-hidden bg-zinc-100 dark:bg-[#09090B]">
        {tab === "preview" && isPreviewable ? (
          <div className="flex h-full w-full items-center justify-center p-3">
            <iframe
              key={`${artifact.id}-${reloadKey}`}
              ref={iframeRef}
              title={artifact.title}
              sandbox="allow-scripts allow-pointer-lock"
              allow="fullscreen; pointer-lock"
              srcDoc={srcDoc}
              onLoad={() => iframeRef.current?.contentWindow?.focus()}
              className={`h-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white transition-all duration-200 ${
                viewport === "mobile" ? "w-[390px] max-w-full shadow-lg" : "w-full"
              }`}
            />
          </div>
        ) : (
          <textarea
            value={artifact.code}
            onChange={(e) => onUpdateCode(e.target.value)}
            spellCheck={false}
            aria-label="Kod redaktoru"
            className="h-full w-full resize-none bg-zinc-950 p-4 font-mono text-[13px] leading-relaxed text-zinc-200 focus:outline-none"
          />
        )}
      </div>
    </section>
  );
};
