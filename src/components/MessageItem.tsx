import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Maximize2,
  Pencil,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { CanvasArtifact, ChatMessage } from "../types/chat";

interface MessageItemProps {
  message: ChatMessage;
  isLastAssistant: boolean;
  isDisabled?: boolean;
  onRegenerate?: () => void;
  onEditUserMessage?: (messageId: string, nextText: string) => void;
  onOpenCanvas: (artifact: CanvasArtifact) => void;
}

const PREVIEWABLE_LANGS = new Set(["html", "htm", "svg", "xml"]);

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  isLastAssistant,
  isDisabled,
  onRegenerate,
  onEditUserMessage,
  onOpenCanvas,
}) => {
  const [copied, setCopied] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [editDraft, setEditDraft] = useState(message.text);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadGeneratedImage = () => {
    if (!message.generatedImage?.url) return;
    const isPng = message.generatedImage.url.startsWith("data:image/png");
    const ext = isPng ? "png" : "jpg";
    const a = document.createElement("a");
    a.href = message.generatedImage.url;
    a.download = `bilsuvar-sekil-${message.id.slice(0, 8)}.${ext}`;
    a.click();
  };

  const handleCopyRevisedPrompt = async () => {
    const p = message.generatedImage?.revisedPrompt;
    if (!p) return;
    try {
      await navigator.clipboard.writeText(p);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleToggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.text.replace(/```[\s\S]*?```/g, " "));
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCommitUserEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed || !onEditUserMessage) return;
    setIsEditingUser(false);
    onEditUserMessage(message.id, trimmed);
  };

  if (message.role === "user") {
    return (
      <div className="group flex justify-end py-3">
        <div className="max-w-[85%] sm:max-w-[75%] space-y-2 w-fit">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) =>
                att.previewUrl ? (
                  <div
                    key={att.id}
                    className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900"
                  >
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-32 w-auto max-w-[220px] object-cover"
                    />
                  </div>
                ) : (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <FileText className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                    <span className="truncate max-w-[180px]">{att.name}</span>
                  </div>
                )
              )}
            </div>
          )}

          {isEditingUser ? (
            <div className="w-full min-w-[260px] sm:min-w-[380px] rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 space-y-2.5 shadow-sm">
              <textarea
                rows={3}
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleCommitUserEdit();
                  }
                  if (e.key === "Escape") {
                    setIsEditingUser(false);
                    setEditDraft(message.text);
                  }
                }}
                autoFocus
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingUser(false);
                    setEditDraft(message.text);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="button"
                  onClick={handleCommitUserEdit}
                  disabled={!editDraft.trim() || isDisabled}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  Göndər
                </button>
              </div>
            </div>
          ) : (
            message.text.trim() && (
              <>
                <div className="rounded-2xl bg-zinc-200/75 dark:bg-zinc-800/90 px-4 py-3 text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap break-words">
                  {message.text}
                </div>
                <div className="flex items-center justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
                  </button>
                  {onEditUserMessage && !isDisabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditDraft(message.text);
                        setIsEditingUser(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Redaktə et</span>
                    </button>
                  )}
                </div>
              </>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="group py-4">
      <div className="flex items-start gap-3.5">
        {/* Assistant Emblem */}
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 4H13C15.76 4 17.5 5.6 17.5 7.8C17.5 9.4 16.4 10.7 14.8 11.3C16.8 11.9 18 13.5 18 15.6C18 18.1 16 20 13.2 20H6V4ZM9.5 7V10.2H12.5C13.6 10.2 14.3 9.5 14.3 8.6C14.3 7.7 13.6 7 12.5 7H9.5ZM9.5 13.2V17H13C14.1 17 14.8 16.2 14.8 15.1C14.8 14 14.1 13.2 13 13.2H9.5Z"
              fill="currentColor"
            />
            <circle cx="19.5" cy="5" r="1.75" fill="#3B82F6" />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          {/* Reasoning / Thought Block */}
          {message.thought && (
            <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-900/50">
              <button
                type="button"
                onClick={() => setThoughtOpen((prev) => !prev)}
                className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Brain className="h-3.5 w-3.5 text-blue-500" />
                  <span>
                    {message.isStreaming && !message.text
                      ? "Düşünür..."
                      : "Düşüncə prosesi"}
                  </span>
                </span>
                {thoughtOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              {thoughtOpen && (
                <div className="border-t border-zinc-200/70 dark:border-zinc-800 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                  {message.thought}
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {message.error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2">
                <p>{message.error}</p>
                {isLastAssistant && onRegenerate && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 hover:opacity-80 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Yenidən cəhd et
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Streaming Initial Placeholder */}
          {message.isStreaming &&
            !message.text &&
            !message.thought &&
            !message.error &&
            !message.generatedImage && (
              <div className="flex items-center gap-2 py-1 text-sm text-zinc-500 dark:text-zinc-400">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-500 dark:border-zinc-700 dark:border-t-blue-400" />
                <span>
                  {message.isImageGenerating ? "Canlı şəkil yaradılır..." : "Cavab hazırlanır..."}
                </span>
              </div>
            )}

          {/* Generated AI Image Card */}
          {message.generatedImage && (
            <>
              <div className="max-w-lg overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111115]">
                <div className="relative group/img bg-zinc-100 dark:bg-zinc-950">
                  <img
                    src={message.generatedImage.url}
                    alt={message.generatedImage.prompt}
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-auto max-h-[520px] object-contain mx-auto block cursor-zoom-in"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Şəkli böyüt"
                    className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white opacity-0 group-hover/img:opacity-100 hover:bg-black/75 transition-opacity cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span className="font-medium text-zinc-700 dark:text-zinc-200">
                      {message.generatedImage.provider}
                    </span>
                    <span>·</span>
                    <span>
                      {message.generatedImage.width}×{message.generatedImage.height}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {message.generatedImage.revisedPrompt && (
                      <button
                        type="button"
                        onClick={() => setPromptOpen((p) => !p)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                      >
                        <span>Prompt</span>
                        {promptOpen ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDownloadGeneratedImage}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 px-2.5 py-1 font-medium transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Yüklə</span>
                    </button>
                  </div>
                </div>

                {promptOpen && message.generatedImage.revisedPrompt && (
                  <div className="border-t border-zinc-200/70 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400 space-y-2">
                    <p className="leading-relaxed">{message.generatedImage.revisedPrompt}</p>
                    <button
                      type="button"
                      onClick={handleCopyRevisedPrompt}
                      className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                    >
                      {promptCopied ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{promptCopied ? "Prompt kopyalandı" : "Promptu kopyala"}</span>
                    </button>
                  </div>
                )}
              </div>

              {lightboxOpen && (
                <div
                  onClick={() => setLightboxOpen(false)}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-w-4xl w-full flex flex-col items-center gap-3"
                  >
                    <div className="flex w-full items-center justify-between text-white">
                      <span className="text-xs text-zinc-300 truncate max-w-[75%]">
                        {message.generatedImage.prompt}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadGeneratedImage}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white text-zinc-950 px-3 py-1.5 text-xs font-medium hover:bg-zinc-200 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Yüklə</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(false)}
                          aria-label="Bağla"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-zinc-700 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <img
                      src={message.generatedImage.url}
                      alt={message.generatedImage.prompt}
                      className="max-h-[82vh] w-auto rounded-xl object-contain shadow-2xl"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Markdown Answer Body */}
          {message.text && (
            <div className="prose-bilsuvar text-[15px] leading-[1.7] text-zinc-800 dark:text-zinc-200 space-y-3 break-words">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h1 className="font-display text-xl font-bold text-zinc-950 dark:text-white mt-5 mb-2 first:mt-0">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-white mt-5 mb-2 first:mt-0">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-4 mb-1.5">
                      {children}
                    </h3>
                  ),
                  p: ({ children }) => <p className="leading-[1.7]">{children}</p>,
                  ul: ({ children }) => (
                    <ul className="list-disc pl-5 space-y-1.5 marker:text-zinc-400">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal pl-5 space-y-1.5 marker:text-zinc-400 tabular-nums">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                  blockquote: ({ children }) => (
                    <blockquote className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/60 px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                      {children}
                    </blockquote>
                  ),
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300"
                    >
                      {children}
                    </a>
                  ),
                  table: ({ children }) => (
                    <div className="my-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-left text-sm border-collapse tabular-nums">
                        {children}
                      </table>
                    </div>
                  ),
                  thead: ({ children }) => (
                    <thead className="bg-zinc-100 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {children}
                    </thead>
                  ),
                  th: ({ children }) => <th className="px-3.5 py-2.5">{children}</th>,
                  td: ({ children }) => (
                    <td className="px-3.5 py-2.5 border-t border-zinc-200/70 dark:border-zinc-800/70">
                      {children}
                    </td>
                  ),
                  code: ({ className, children, ...props }) => {
                    const match = /language-(\w+)/.exec(className || "");
                    const codeString = String(children).replace(/\n$/, "");
                    const isBlock = Boolean(match) || codeString.includes("\n");

                    if (!isBlock) {
                      return (
                        <code
                          className="rounded-md bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[13px] text-zinc-900 dark:text-zinc-100"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    }

                    const lang = (match?.[1] || "text").toLowerCase();
                    return (
                      <CodeBlock
                        language={lang}
                        code={codeString}
                        onOpenCanvas={() =>
                          onOpenCanvas({
                            id: `${message.id}-${lang}-${codeString.length}`,
                            title: `${lang.toUpperCase()} Kodu`,
                            language: lang,
                            code: codeString,
                          })
                        }
                      />
                    );
                  },
                }}
              >
                {message.text}
              </ReactMarkdown>
            </div>
          )}

          {/* Grounding Web Sources */}
          {message.sources && message.sources.length > 0 && (
            <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                <Globe className="h-3.5 w-3.5" />
                <span>İstifadə olunan veb mənbələr</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {message.sources.map((src, idx) => {
                  let hostname = src.uri;
                  try {
                    hostname = new URL(src.uri).hostname.replace(/^www\./, "");
                  } catch {
                    // keep uri
                  }
                  return (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <span className="tabular-nums text-zinc-400">{idx + 1}.</span>
                      <span className="max-w-[220px] truncate underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-2">
                        {src.title || hostname}
                      </span>
                      <span className="text-zinc-400">· {hostname}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Message Footer Actions */}
          {!message.isStreaming && (message.text || message.generatedImage) && (
            <div className="flex items-center gap-1 pt-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              {message.text && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
                  </button>

                  {typeof window !== "undefined" && "speechSynthesis" in window && (
                    <button
                      type="button"
                      onClick={handleToggleSpeak}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      <span>{isSpeaking ? "Dayandır" : "Dinlə"}</span>
                    </button>
                  )}
                </>
              )}

              {isLastAssistant && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Yenidən yarat</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface CodeBlockProps {
  language: string;
  code: string;
  onOpenCanvas: () => void;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code, onOpenCanvas }) => {
  const [copied, setCopied] = useState(false);
  const canPreview = PREVIEWABLE_LANGS.has(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-xs">
        <span className="font-mono text-zinc-400">{language}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCanvas}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {canPreview ? <Play className="h-3 w-3 text-blue-400" /> : <Code2 className="h-3 w-3" />}
            <span>{canPreview ? "Canlı Önizləmə" : "Canvas-da aç"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
};
