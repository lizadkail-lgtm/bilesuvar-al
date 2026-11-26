import React, { useMemo, useState } from "react";
import {
  Check,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { Conversation } from "../types/chat";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  isMobileOpen: boolean;
  theme: "light" | "dark";
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

function getDateGroup(timestamp: number): string {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  if (timestamp >= startOfToday) return "Bu gün";
  if (timestamp >= startOfToday - oneDay) return "Dünən";
  if (timestamp >= startOfToday - 7 * oneDay) return "Son 7 gün";
  return "Daha əvvəl";
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  isOpen,
  isMobileOpen,
  theme,
  onCloseMobile,
  onToggleCollapse,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onToggleTheme,
  onOpenSettings,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const grouped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.text.toLowerCase().includes(q))
        )
      : conversations;

    const groups: Record<string, Conversation[]> = {};
    const order = ["Bu gün", "Dünən", "Son 7 gün", "Daha əvvəl"];

    for (const conv of filtered) {
      const label = getDateGroup(conv.updatedAt);
      if (!groups[label]) groups[label] = [];
      groups[label].push(conv);
    }

    return order
      .filter((label) => groups[label] && groups[label].length > 0)
      .map((label) => ({ label, items: groups[label] }));
  }, [conversations, searchQuery]);

  const startEditing = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitEditing = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-zinc-100/80 dark:bg-[#111114] border-r border-zinc-200 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100">
      {/* Brand Row */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0 border-b border-zinc-200/70 dark:border-zinc-800/70">
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1 py-0.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 4H13C15.76 4 17.5 5.6 17.5 7.8C17.5 9.4 16.4 10.7 14.8 11.3C16.8 11.9 18 13.5 18 15.6C18 18.1 16 20 13.2 20H6V4ZM9.5 7V10.2H12.5C13.6 10.2 14.3 9.5 14.3 8.6C14.3 7.7 13.6 7 12.5 7H9.5ZM9.5 13.2V17H13C14.1 17 14.8 16.2 14.8 15.1C14.8 14 14.1 13.2 13 13.2H9.5Z"
                fill="currentColor"
              />
              <circle cx="19.5" cy="5" r="1.75" fill="#3B82F6" />
            </svg>
          </span>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            Bilsuvar AI
          </span>
        </button>

        <button
          type="button"
          onClick={isMobileOpen ? onCloseMobile : onToggleCollapse}
          aria-label="Yan paneli bağla"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors"
        >
          {isMobileOpen ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Primary Action & Search */}
      <div className="p-3 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Yeni söhbət</span>
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Söhbətlərdə axtar..."
            aria-label="Söhbətlərdə axtar"
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 pl-8 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-4">
        {grouped.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {searchQuery ? "Axtarışa uyğun söhbət tapılmadı." : "Hələ yadda saxlanmış söhbət yoxdur."}
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeId;
                const isEditing = editingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      if (!isEditing) {
                        onSelectChat(conv.id);
                        onCloseMobile();
                      }
                    }}
                    className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                      isActive
                        ? "bg-zinc-200/80 text-zinc-950 font-medium dark:bg-zinc-800 dark:text-white"
                        : "text-zinc-700 hover:bg-zinc-200/50 dark:text-zinc-300 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                    {isEditing ? (
                      <div
                        className="flex flex-1 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitEditing(conv.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          autoFocus
                          className="w-full rounded bg-white dark:bg-zinc-950 px-1.5 py-0.5 text-xs border border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitEditing(conv.id)}
                          aria-label="Yadda saxla"
                          className="p-1 text-blue-600 dark:text-blue-400 hover:bg-zinc-300/40 rounded"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="flex-1 truncate text-[13px]">{conv.title}</span>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => startEditing(conv, e)}
                            aria-label="Adını dəyiş"
                            className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-300/40 dark:hover:bg-zinc-700/60"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteChat(conv.id);
                            }}
                            aria-label="Söhbəti sil"
                            className="p-1 rounded text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-zinc-300/40 dark:hover:bg-zinc-700/60"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Footer Utilities */}
      <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-1 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-zinc-700 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-zinc-400" />
          ) : (
            <Moon className="h-4 w-4 text-zinc-500" />
          )}
          <span className="whitespace-nowrap">
            {theme === "dark" ? "Açıq görünüş" : "Tünd görünüş"}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-zinc-700 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
        >
          <Settings className="h-4 w-4 text-zinc-400" />
          <span className="whitespace-nowrap">Tənzimləmələr</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ease-out overflow-hidden ${
          isOpen ? "w-[268px]" : "w-0"
        }`}
      >
        <div className="w-[268px] h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
