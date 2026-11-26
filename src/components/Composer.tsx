import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Square,
  X,
} from "lucide-react";
import { REASONING_MODES } from "../constants/personas";
import type { Attachment, ImageAspectRatio, ReasoningMode } from "../types/chat";

const ASPECT_RATIOS: ImageAspectRatio[] = ["1:1", "16:9", "9:16", "4:3"];

interface ComposerProps {
  input: string;
  attachments: Attachment[];
  mode: ReasoningMode;
  webSearch: boolean;
  imageMode: boolean;
  aspectRatio: ImageAspectRatio;
  isStreaming: boolean;
  onInputChange: (value: string) => void;
  onAddAttachments: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  onModeChange: (mode: ReasoningMode) => void;
  onToggleWebSearch: () => void;
  onToggleImageMode: () => void;
  onAspectRatioChange: (ratio: ImageAspectRatio) => void;
  onSend: () => void;
  onStop: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const Composer: React.FC<ComposerProps> = ({
  input,
  attachments,
  mode,
  webSearch,
  imageMode,
  aspectRatio,
  isStreaming,
  onInputChange,
  onAddAttachments,
  onRemoveAttachment,
  onModeChange,
  onToggleWebSearch,
  onToggleImageMode,
  onAspectRatioChange,
  onSend,
  onStop,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const supportsSpeech =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (input.trim().length > 0 || (!imageMode && attachments.length > 0))) {
        onSend();
      }
    }
  };

  const toggleVoice = () => {
    if (!supportsSpeech) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = "az-AZ";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        onInputChange(input ? `${input.trimEnd()} ${transcript}` : transcript);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const canSend =
    !isStreaming && (input.trim().length > 0 || (!imageMode && attachments.length > 0));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) {
            onAddAttachments(e.dataTransfer.files);
          }
        }}
        className={`relative rounded-2xl border transition-colors bg-white dark:bg-[#131317] shadow-sm ${
          isDragging
            ? "border-blue-500 ring-2 ring-blue-500/20"
            : "border-zinc-200 dark:border-zinc-800 focus-within:border-zinc-400 dark:focus-within:border-zinc-600"
        }`}
      >
        {/* Attached Files Preview Strip */}
        {!imageMode && attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-700 dark:text-zinc-300"
              >
                {att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-md object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                )}
                <span className="max-w-[140px] truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label="Faylı sil"
                  className="rounded-full p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Prompt Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            imageMode
              ? "Yaratmaq istədiyiniz şəklin təsvirini (prompt) yazın..."
              : "Bilsuvar AI-a sual ver, kod istə və ya fayl yüklə..."
          }
          aria-label={imageMode ? "Şəkil promptu yazın" : "Mesaj yazın"}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none max-h-[180px]"
        />

        {/* Composer Bottom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-1.5">
            {!imageMode && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.txt,.md,.csv,.json,.js,.ts,.tsx,.jsx,.html,.css,.py"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      onAddAttachments(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Şəkil, PDF və ya kod faylı əlavə et"
                  aria-label="Fayl əlavə et"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Fayl</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleWebSearch}
                  aria-pressed={webSearch}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                    webSearch
                      ? "border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Veb axtarış</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onToggleImageMode}
              aria-pressed={imageMode}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                imageMode
                  ? "border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Şəkil yarat</span>
            </button>

            {supportsSpeech && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={isListening ? "Səs yazmanı dayandır" : "Səslə yaz"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  isListening
                    ? "bg-red-500/15 text-red-500"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {imageMode ? (
              <div
                role="group"
                aria-label="Şəkil ölçüsü"
                className="flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200/80 dark:border-zinc-800"
              >
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => onAspectRatioChange(ratio)}
                    className={`rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      aspectRatio === ratio
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            ) : (
              <div
                role="group"
                aria-label="Cavab rejimi"
                className="flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200/80 dark:border-zinc-800"
              >
                {REASONING_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={m.description}
                    onClick={() => onModeChange(m.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      mode === m.id
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Yaratmanı dayandır"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors cursor-pointer shrink-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                aria-label={imageMode ? "Şəkil yarat" : "Mesajı göndər"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0 ${
                  canSend
                    ? "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    : "bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed"
                }`}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] text-zinc-500 dark:text-zinc-500">
        Bilsuvar AI mühüm qərarlar üçün cavabları mənbələrlə yoxlamağı tövsiyə edir.
      </p>
    </div>
  );
};
