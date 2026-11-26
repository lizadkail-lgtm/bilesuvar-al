import React, { useEffect, useState } from "react";
import { Download, Trash2, X } from "lucide-react";
import type { ResponseLanguage, UserSettings } from "../types/chat";

interface SettingsModalProps {
  isOpen: boolean;
  settings: UserSettings;
  conversationCount: number;
  onClose: () => void;
  onSave: (next: UserSettings) => void;
  onExportAll: () => void;
  onClearAll: () => void;
}

const LANGUAGE_OPTIONS: Array<{ id: ResponseLanguage; label: string }> = [
  { id: "auto", label: "Avtomatik (sorğu dilində)" },
  { id: "az", label: "Azərbaycan dili" },
  { id: "en", label: "İngilis dili" },
  { id: "tr", label: "Türk dili" },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  conversationCount,
  onClose,
  onSave,
  onExportAll,
  onClearAll,
}) => {
  const [customInstruction, setCustomInstruction] = useState(settings.customInstruction);
  const [responseLanguage, setResponseLanguage] = useState<ResponseLanguage>(
    settings.responseLanguage
  );
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCustomInstruction(settings.customInstruction);
      setResponseLanguage(settings.responseLanguage);
      setConfirmClear(false);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({ customInstruction, responseLanguage });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131317] text-zinc-900 dark:text-zinc-100 shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 id="settings-modal-title" className="font-display text-base font-semibold">
            İş mühiti tənzimləmələri
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="response-lang"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Cavab dili
            </label>
            <select
              id="response-lang"
              value={responseLanguage}
              onChange={(e) => setResponseLanguage(e.target.value as ResponseLanguage)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="custom-instruction"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Fərdi sistem təlimatı (bütün söhbətlərə tətbiq olunur)
            </label>
            <textarea
              id="custom-instruction"
              rows={4}
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder="Məsələn: Cavabları qısa və konkret ver, kod nümunələrini TypeScript ilə yaz..."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExportAll}
              disabled={conversationCount === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tarixçəni yüklə (JSON)</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={conversationCount === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Tarixçəni sil</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="rounded-xl bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                >
                  Təsdiqlə
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl px-3 py-2 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Ləğv et
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Ləğv et
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
          >
            Yadda saxla
          </button>
        </div>
      </div>
    </div>
  );
};
