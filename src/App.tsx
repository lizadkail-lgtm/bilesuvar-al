import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  Code2,
  Download,
  Menu,
  PanelLeftOpen,
} from "lucide-react";
import { CanvasPanel } from "./components/CanvasPanel";
import { Composer } from "./components/Composer";
import { MessageItem } from "./components/MessageItem";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { PERSONAS } from "./constants/personas";
import type {
  Attachment,
  CanvasArtifact,
  ChatMessage,
  Conversation,
  GroundingSource,
  ImageAspectRatio,
  PersonaId,
  ReasoningMode,
  UserSettings,
} from "./types/chat";

const STORAGE_KEYS = {
  CONVERSATIONS: "bilsuvar_conversations_v1",
  SETTINGS: "bilsuvar_settings_v1",
  THEME: "bilsuvar_theme",
};

const LEGACY_STORAGE_KEYS = {
  CONVERSATIONS: "aydin_conversations_v1",
  SETTINGS: "aydin_settings_v1",
  THEME: "aydin_theme",
};

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "csv",
  "json",
  "js",
  "ts",
  "tsx",
  "jsx",
  "html",
  "htm",
  "css",
  "py",
  "xml",
  "yaml",
  "yml",
  "sql",
]);

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function detectImageIntent(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized || normalized.length > 500) return false;
  if (
    /(html|css|svg|javascript|typescript|react|python|\bkod\b|\bcode\b|\bsayt\b|website|oyun|game|3d|2d|webgl|three\.js|şahmat|sahmat|nərd|nerd|futbol|yarış|yaris|atıcı|atici|minecraft|voxel|snake|tetris|mario|rpg|fps|shooter|racing|platformer|simulator|puzzle|tapmaca|prompt|mətn|izah|nədir|necə|analiz|təhlil)/i.test(
      normalized
    )
  ) {
    return false;
  }
  const hasImageNoun =
    /(şəkil|şəkli|şəkili|sekil|sekli|sekili|şəkillər|seklier|foto|fotograf|fotoşəkil|portret|rəsm|resm|image|picture|photo|artwork|avatar)/i.test(
      normalized
    );
  const hasCreateVerb =
    /(yarat|yarad|çək|cek|hazırla|hazirla|düzəlt|duzelt|ver\b|generate|create|draw|make|render)/i.test(
      normalized
    );
  return hasImageNoun && hasCreateVerb;
}

function extractHtmlArtifact(markdown: string, messageId: string): CanvasArtifact | null {
  const regex = /```(html|htm)\s*\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null = null;
  let lastMatch: RegExpExecArray | null = null;
  while ((match = regex.exec(markdown)) !== null) {
    lastMatch = match;
  }
  if (!lastMatch) return null;
  const code = lastMatch[2].trim();
  if (code.length < 80) return null;
  return {
    id: `${messageId}-html-${code.length}`,
    title: "Canlı Studiya",
    language: "html",
    code,
  };
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.CONVERSATIONS) ??
      localStorage.getItem(LEGACY_STORAGE_KEYS.CONVERSATIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((c) => ({
      ...c,
      messages: (c.messages || []).map((m) => ({ ...m, isStreaming: false })),
    }));
  } catch {
    return [];
  }
}

function loadInitialSettings(): UserSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.SETTINGS) ??
      localStorage.getItem(LEGACY_STORAGE_KEYS.SETTINGS);
    if (!raw) return { customInstruction: "", responseLanguage: "auto" };
    return JSON.parse(raw) as UserSettings;
  } catch {
    return { customInstruction: "", responseLanguage: "auto" };
  }
}

function loadInitialTheme(): "light" | "dark" {
  try {
    const saved =
      localStorage.getItem(STORAGE_KEYS.THEME) ??
      localStorage.getItem(LEGACY_STORAGE_KEYS.THEME);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(loadInitialConversations);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const initial = loadInitialConversations();
    return initial[0]?.id ?? null;
  });
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings);
  const [theme, setTheme] = useState<"light" | "dark">(loadInitialTheme);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [draftPersona, setDraftPersona] = useState<PersonaId>("general");
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [mode, setMode] = useState<ReasoningMode>("instant");
  const [webSearch, setWebSearch] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>("1:1");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<CanvasArtifact | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const currentPersona = activeConversation?.persona ?? draftPersona;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const sanitized = conversations.map((conv) => ({
      ...conv,
      messages: conv.messages.map((m) => ({
        ...m,
        isStreaming: false,
        attachments: m.attachments?.map((a) =>
          a.size > 500_000 && !a.isText
            ? { ...a, data: "", previewUrl: undefined }
            : a
        ),
      })),
    }));
    try {
      localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(sanitized));
    } catch {
      try {
        const stripped = sanitized.map((conv) => ({
          ...conv,
          messages: conv.messages.map((m) => ({
            ...m,
            generatedImage: undefined,
          })),
        }));
        localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(stripped));
      } catch {
        // Ignore storage quota overflow gracefully
      }
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, isStreaming]);

  const handleNewChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
    setActiveId(null);
    setInput("");
    setAttachments([]);
    setActiveArtifact(null);
  }, []);

  const handleSelectChat = useCallback((id: string) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
    setActiveId(id);
    setActiveArtifact(null);
  }, []);

  const handleRenameChat = useCallback((id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: Date.now() } : c))
    );
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setActiveArtifact(null);
      }
    },
    [activeId]
  );

  const handlePersonaChange = (persona: PersonaId) => {
    if (activeConversation) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, persona } : c))
      );
    } else {
      setDraftPersona(persona);
    }
  };

  const handleAddAttachments = async (files: FileList | File[]) => {
    const fileArr = Array.from(files).slice(0, 5);
    const loaded: Attachment[] = [];

    for (const file of fileArr) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const isText =
        file.type.startsWith("text/") ||
        file.type === "application/json" ||
        TEXT_EXTENSIONS.has(ext);

      if (isText) {
        const textContent = await file.text();
        loaded.push({
          id: createId(),
          name: file.name,
          mimeType: file.type || "text/plain",
          size: file.size,
          data: textContent.slice(0, 120_000),
          isText: true,
        });
      } else {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsDataURL(file);
        });
        const base64 = dataUrl.split(",")[1] || "";
        loaded.push({
          id: createId(),
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          data: base64,
          previewUrl: file.type.startsWith("image/") ? dataUrl : undefined,
          isText: false,
        });
      }
    }

    setAttachments((prev) => [...prev, ...loaded].slice(0, 5));
  };

  const generateTitleIfNeeded = async (convId: string, promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    // Short prompts already form crisp titles without spending an extra API request
    if (trimmed.split(/\s+/).length <= 5 && trimmed.length <= 42) return;
    try {
      const res = await fetch("/api/chat/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { title?: string };
      if (data.title) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: data.title! } : c))
        );
      }
    } catch {
      // keep fallback title
    }
  };

  const runStream = async (
    convId: string,
    historyMessages: ChatMessage[],
    assistantMessageId: string,
    personaToUse: PersonaId,
    useWebSearch: boolean,
    modeToUse: ReasoningMode
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyMessages.map((m) => ({
            role: m.role,
            text: m.text,
            attachments: m.attachments?.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              data: a.data,
              isText: a.isText,
            })),
          })),
          mode: modeToUse,
          persona: personaToUse,
          webSearch: useWebSearch,
          customInstruction: settings.customInstruction,
          responseLanguage: settings.responseLanguage,
        }),
      });

      if (!response.ok || !response.body) {
        let errText = "Serverlə əlaqə zamanı xəta baş verdi.";
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // ignore
        }
        throw new Error(errText);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr) as {
              type: "thought" | "text" | "grounding" | "done" | "error";
              text?: string;
              sources?: GroundingSource[];
              message?: string;
            };

            if (event.type === "thought" && event.text) {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMessageId
                            ? { ...m, thought: (m.thought || "") + event.text }
                            : m
                        ),
                      }
                    : c
                )
              );
            } else if (event.type === "text" && event.text) {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        updatedAt: Date.now(),
                        messages: c.messages.map((m) =>
                          m.id === assistantMessageId
                            ? { ...m, text: m.text + event.text }
                            : m
                        ),
                      }
                    : c
                )
              );
            } else if (event.type === "grounding" && event.sources) {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMessageId
                            ? { ...m, sources: event.sources }
                            : m
                        ),
                      }
                    : c
                )
              );
            } else if (event.type === "error") {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMessageId
                            ? {
                                ...m,
                                error: event.message || "Naməlum xəta baş verdi.",
                                isStreaming: false,
                              }
                            : m
                        ),
                      }
                    : c
                )
              );
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }

      if (!controller.signal.aborted) {
        setConversations((prev) => {
          const conv = prev.find((c) => c.id === convId);
          const msg = conv?.messages.find((m) => m.id === assistantMessageId);
          if (msg?.text) {
            const artifact = extractHtmlArtifact(msg.text, assistantMessageId);
            if (artifact) {
              queueMicrotask(() => setActiveArtifact(artifact));
            }
          }
          return prev;
        });
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const message =
          err instanceof Error ? err.message : "Sorğu icra edilərkən xəta baş verdi.";
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMessageId
                      ? { ...m, error: message, isStreaming: false }
                      : m
                  ),
                }
              : c
          )
        );
      }
    } finally {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: c.messages.map((m) => {
                  if (m.id !== assistantMessageId) return m;
                  const isEmpty = !m.text.trim() && !m.thought?.trim() && !m.error;
                  return {
                    ...m,
                    isStreaming: false,
                    ...(isEmpty && !controller.signal.aborted
                      ? { error: "Cavab alınmadı. Zəhmət olmasa yenidən cəhd edin." }
                      : {}),
                  };
                }),
              }
            : c
        )
      );
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const runImageGeneration = async (
    convId: string,
    promptText: string,
    assistantMessageId: string,
    ratio: ImageAspectRatio
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);

    try {
      const response = await fetch("/api/image/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: promptText,
          aspectRatio: ratio,
        }),
      });

      const rawText = await response.text();
      let data: {
        imageDataUrl?: string;
        revisedPrompt?: string;
        provider?: string;
        aspectRatio?: ImageAspectRatio;
        width?: number;
        height?: number;
        error?: string;
      } = {};

      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          response.status >= 500
            ? "Şəkil servisi müvəqqəti cavab vermədi (vaxt aşımı). Zəhmət olmasa bir neçə saniyə sonra 'Yenidən cəhd et' düyməsini basın."
            : "Serverdən gözlənilməz cavab alındı. Zəhmət olmasa səhifəni yeniləyib yenidən cəhd edin."
        );
      }

      if (!response.ok || !data.imageDataUrl) {
        throw new Error(data.error || "Şəkil yaradıla bilmədi.");
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? {
                        ...m,
                        isStreaming: false,
                        generatedImage: {
                          url: data.imageDataUrl!,
                          prompt: promptText,
                          revisedPrompt: data.revisedPrompt,
                          provider: data.provider || "Şəkil Mühərriki",
                          aspectRatio: data.aspectRatio || ratio,
                          width: data.width || 1024,
                          height: data.height || 1024,
                        },
                      }
                    : m
                ),
              }
            : c
        )
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const message =
          err instanceof Error ? err.message : "Şəkil yaradılarkən xəta baş verdi.";
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMessageId
                      ? { ...m, error: message, isStreaming: false }
                      : m
                  ),
                }
              : c
          )
        );
      }
    } finally {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, isStreaming: false } : m
                ),
              }
            : c
        )
      );
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleSendMessage = async (override?: {
    text: string;
    persona?: PersonaId;
    webSearch?: boolean;
    imageMode?: boolean;
  }) => {
    const promptText = override ? override.text : input;
    const isImageReq =
      override?.imageMode !== undefined
        ? override.imageMode
        : imageMode || (attachments.length === 0 && detectImageIntent(promptText));
    const filesToSend = override || isImageReq ? [] : attachments;
    if (isStreaming) return;
    if (!promptText.trim() && filesToSend.length === 0) return;

    if (override?.imageMode) {
      setImageMode(true);
    }
    const chosenPersona = override?.persona ?? currentPersona;
    const chosenSearch = override?.webSearch !== undefined ? override.webSearch : webSearch;
    if (override?.webSearch !== undefined) {
      setWebSearch(override.webSearch);
    }

    const userMsg: ChatMessage = {
      id: createId(),
      role: "user",
      text: promptText.trim(),
      attachments: filesToSend.length > 0 ? filesToSend : undefined,
      createdAt: Date.now(),
    };

    const assistantId = createId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      createdAt: Date.now(),
      mode,
      isStreaming: true,
      isImageGenerating: isImageReq,
    };

    if (!override) {
      setInput("");
      if (!isImageReq) {
        setAttachments([]);
      }
    }

    let targetConvId = activeConversation?.id ?? null;
    let historyForApi: ChatMessage[] = [];
    const isBrandNew = !targetConvId;

    if (!targetConvId) {
      targetConvId = createId();
      const newConv: Conversation = {
        id: targetConvId,
        title: promptText.trim().slice(0, 38) || "Yeni söhbət",
        persona: chosenPersona,
        messages: [userMsg, assistantPlaceholder],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      historyForApi = [userMsg];
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetConvId);
    } else {
      historyForApi = [...(activeConversation?.messages || []), userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                persona: chosenPersona,
                updatedAt: Date.now(),
                messages: [...c.messages, userMsg, assistantPlaceholder],
              }
            : c
        )
      );
    }

    if (isImageReq) {
      await runImageGeneration(targetConvId, promptText.trim(), assistantId, aspectRatio);
    } else {
      await runStream(
        targetConvId,
        historyForApi,
        assistantId,
        chosenPersona,
        chosenSearch,
        mode
      );
    }

    if (isBrandNew) {
      void generateTitleIfNeeded(targetConvId, promptText.trim() || filesToSend[0]?.name || "");
    }
  };

  const handleRegenerate = async () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastIdx = msgs.length - 1;
    const lastAssistantMsg = msgs[lastIdx]?.role === "assistant" ? msgs[lastIdx] : null;
    const baseMessages = lastAssistantMsg ? msgs.slice(0, lastIdx) : msgs;
    if (baseMessages.length === 0) return;

    const lastUserPrompt = baseMessages[baseMessages.length - 1]?.text?.trim() || "";
    const wasImageGeneration = Boolean(lastAssistantMsg?.generatedImage);

    const assistantId = createId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      createdAt: Date.now(),
      mode,
      isStreaming: true,
      isImageGenerating: wasImageGeneration,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [...baseMessages, assistantPlaceholder],
            }
          : c
      )
    );

    if (wasImageGeneration && lastUserPrompt) {
      await runImageGeneration(
        activeConversation.id,
        lastUserPrompt,
        assistantId,
        lastAssistantMsg?.generatedImage?.aspectRatio || aspectRatio
      );
    } else {
      await runStream(
        activeConversation.id,
        baseMessages,
        assistantId,
        activeConversation.persona,
        webSearch,
        mode
      );
    }
  };

  const handleEditUserMessage = async (messageId: string, nextText: string) => {
    if (!activeConversation || isStreaming) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    const targetMsg = activeConversation.messages[idx];
    const updatedUserMsg: ChatMessage = {
      ...targetMsg,
      text: nextText,
      createdAt: Date.now(),
    };
    const nextHistory = [...activeConversation.messages.slice(0, idx), updatedUserMsg];
    const isImageReq =
      imageMode || (!updatedUserMsg.attachments?.length && detectImageIntent(nextText));

    const assistantId = createId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      createdAt: Date.now(),
      mode,
      isStreaming: true,
      isImageGenerating: isImageReq,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [...nextHistory, assistantPlaceholder],
            }
          : c
      )
    );

    if (isImageReq) {
      await runImageGeneration(activeConversation.id, nextText, assistantId, aspectRatio);
    } else {
      await runStream(
        activeConversation.id,
        nextHistory,
        assistantId,
        activeConversation.persona,
        webSearch,
        mode
      );
    }
  };

  const handleStopStream = () => {
    abortControllerRef.current?.abort();
  };

  const handleExportConversationMarkdown = () => {
    if (!activeConversation) return;
    const lines = [`# ${activeConversation.title}\n`];
    for (const m of activeConversation.messages) {
      lines.push(`## ${m.role === "user" ? "İstifadəçi" : "Bilsuvar AI"}\n`);
      lines.push(`${m.text}\n`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeConversation.title.replace(/[^\p{L}\p{N}_-]+/gu, "-") || "bilsuvar-sohbet"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAllJson = () => {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bilsuvar-tarixce.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === "assistant") {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={sidebarOpen}
        isMobileOpen={mobileSidebarOpen}
        theme={theme}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleCollapse={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main Workspace Column */}
      <div className="relative flex min-w-0 flex-1 flex-col h-full">
        {/* Top Workspace Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800/80 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Menyunu aç"
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Yan paneli aç"
                className="hidden md:flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-sm font-semibold tracking-tight truncate">
                {activeConversation ? activeConversation.title : "Bilsuvar AI"}
              </span>
              <span className="hidden sm:inline text-xs text-zinc-400 dark:text-zinc-500">
                /
              </span>
              <select
                aria-label="Köməkçi rejimi"
                value={currentPersona}
                onChange={(e) => handlePersonaChange(e.target.value as PersonaId)}
                className="hidden sm:block rounded-lg bg-transparent py-1 pr-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white focus:outline-none cursor-pointer"
              >
                {PERSONAS.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                  >
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeConversation && activeConversation.messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportConversationMarkdown}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Markdown ixrac</span>
              </button>
            )}

            {activeArtifact ? (
              <button
                type="button"
                onClick={() => setActiveArtifact(null)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600/10 border border-blue-500/30 px-2.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer whitespace-nowrap"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Canvas açıqdır</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setActiveArtifact({
                    id: "sandbox-empty",
                    title: "HTML Studiya",
                    language: "html",
                    code: `<!doctype html>\n<html lang="az">\n<head>\n  <meta charset="UTF-8" />\n  <style>\n    body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #0f172a; color: #f8fafc; }\n    .card { padding: 2rem; border-radius: 1rem; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); text-align: center; }\n  </style>\n</head>\n<body>\n  <div class="card">\n    <h2>Bilsuvar AI Canlı Önizləmə</h2>\n    <p>Burada HTML/SVG kodlarını anında sınaqdan keçirə bilərsiniz.</p>\n  </div>\n</body>\n</html>`,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Canvas</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Chat Viewport or Welcome Canvas */}
        <main
          ref={mainScrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
            setShowScrollDown(distanceFromBottom > 180);
          }}
          className="flex-1 overflow-y-auto"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <WelcomeScreen
              currentPersona={currentPersona}
              onPersonaChange={handlePersonaChange}
              onSelectStarter={(options) => void handleSendMessage(options)}
            />
          ) : (
            <div className="mx-auto w-full max-w-3xl px-4 py-6 divide-y divide-transparent">
              {activeConversation.messages.map((msg) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  isLastAssistant={msg.id === lastAssistantId}
                  isDisabled={isStreaming}
                  onRegenerate={handleRegenerate}
                  onEditUserMessage={(id, text) => void handleEditUserMessage(id, text)}
                  onOpenCanvas={(artifact) => setActiveArtifact(artifact)}
                />
              ))}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </main>

        {showScrollDown && activeConversation && activeConversation.messages.length > 0 && (
          <div className="pointer-events-none flex justify-center -mt-10 mb-2 z-10">
            <button
              type="button"
              onClick={() =>
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
              }
              aria-label="Aşağı en"
              className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 shadow-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Floating Composer Dock */}
        <Composer
          input={input}
          attachments={attachments}
          mode={mode}
          webSearch={webSearch}
          imageMode={imageMode}
          aspectRatio={aspectRatio}
          isStreaming={isStreaming}
          onInputChange={setInput}
          onAddAttachments={handleAddAttachments}
          onRemoveAttachment={(id) =>
            setAttachments((prev) => prev.filter((a) => a.id !== id))
          }
          onModeChange={setMode}
          onToggleWebSearch={() => setWebSearch((w) => !w)}
          onToggleImageMode={() => setImageMode((v) => !v)}
          onAspectRatioChange={setAspectRatio}
          onSend={() => void handleSendMessage()}
          onStop={handleStopStream}
        />
      </div>

      {/* Right Split Canvas Studio */}
      {activeArtifact && (
        <CanvasPanel
          artifact={activeArtifact}
          onUpdateCode={(nextCode) =>
            setActiveArtifact((prev) => (prev ? { ...prev, code: nextCode } : null))
          }
          onClose={() => setActiveArtifact(null)}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        conversationCount={conversations.length}
        onClose={() => setSettingsOpen(false)}
        onSave={setSettings}
        onExportAll={handleExportAllJson}
        onClearAll={() => {
          setConversations([]);
          setActiveId(null);
          setActiveArtifact(null);
        }}
      />
    </div>
  );
}
