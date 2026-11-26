import React, { useEffect, useState } from "react";
import { ArrowRight, Globe, Image as ImageIcon } from "lucide-react";
import { PERSONAS, STARTER_PROMPTS } from "../constants/personas";
import type { PersonaId } from "../types/chat";

const HERO_PHRASES = [
  "Bu gün nə üzərində işləyək?",
  "Canlı fotorealistik şəkil yaradaq?",
  "Yeni veb sayt və ya oyun quraq?",
  "Məlumatları canlı araşdıraq?",
];

const TICKER_ITEMS = [
  "Canlı fotorealistik şəkil yaratma",
  "Veb axtarış və real mənbələr",
  "Full-stack kod və memarlıq",
  "Canlı HTML/CSS önizləməsi",
  "Sənəd və şəkil təhlili",
  "Səslə yazma və dinləmə",
];

const CARD_ANIMATION_CLASSES = [
  "animate-bilsuvar-card-1",
  "animate-bilsuvar-card-2",
  "animate-bilsuvar-card-3",
  "animate-bilsuvar-card-4",
];

interface WelcomeScreenProps {
  currentPersona: PersonaId;
  onPersonaChange: (persona: PersonaId) => void;
  onSelectStarter: (options: {
    text: string;
    persona: PersonaId;
    webSearch?: boolean;
    imageMode?: boolean;
  }) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  currentPersona,
  onPersonaChange,
  onSelectStarter,
}) => {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(HERO_PHRASES[0].length);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentPhrase = HERO_PHRASES[phraseIndex];

    if (!isDeleting && charCount === currentPhrase.length) {
      const pauseTimer = window.setTimeout(() => setIsDeleting(true), 2400);
      return () => window.clearTimeout(pauseTimer);
    }

    if (isDeleting && charCount === 0) {
      const nextTimer = window.setTimeout(() => {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % HERO_PHRASES.length);
      }, 220);
      return () => window.clearTimeout(nextTimer);
    }

    const stepDelay = isDeleting ? 26 : 48;
    const stepTimer = window.setTimeout(() => {
      setCharCount((prev) => prev + (isDeleting ? -1 : 1));
    }, stepDelay);

    return () => window.clearTimeout(stepTimer);
  }, [phraseIndex, charCount, isDeleting]);

  const visibleHeading = HERO_PHRASES[phraseIndex].slice(0, charCount);

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-10">
      <div className="space-y-3.5 mb-7 animate-bilsuvar-fade-up">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 4H13C15.76 4 17.5 5.6 17.5 7.8C17.5 9.4 16.4 10.7 14.8 11.3C16.8 11.9 18 13.5 18 15.6C18 18.1 16 20 13.2 20H6V4ZM9.5 7V10.2H12.5C13.6 10.2 14.3 9.5 14.3 8.6C14.3 7.7 13.6 7 12.5 7H9.5ZM9.5 13.2V17H13C14.1 17 14.8 16.2 14.8 15.1C14.8 14 14.1 13.2 13 13.2H9.5Z"
              fill="currentColor"
            />
            <circle cx="19.5" cy="5" r="1.75" fill="#3B82F6" />
          </svg>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance min-h-[2.6rem] sm:min-h-[3rem] flex items-center">
          <span className="bilsuvar-text-shimmer">{visibleHeading}</span>
          <span
            aria-hidden="true"
            className="animate-bilsuvar-cursor ml-1 inline-block h-[0.9em] w-[2.5px] rounded-full bg-blue-500 align-middle shrink-0"
          />
        </h1>

        <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
          Canlı veb axtarış, şəkil yaratma, dərin təhlil, sənəd oxuma və anında HTML
          önizləməsi ilə tam süni intellekt iş mühiti.
        </p>

        {/* Smooth Scrolling Feature Marquee */}
        <div className="bilsuvar-marquee-mask overflow-hidden pt-1 max-w-xl">
          <div className="animate-bilsuvar-marquee text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="flex items-center gap-4 pr-4 shrink-0">
                {TICKER_ITEMS.map((label) => (
                  <span key={`${dupIdx}-${label}`} className="inline-flex items-center gap-4 whitespace-nowrap">
                    <span>{label}</span>
                    <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                      ·
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Persona Selector Tabs */}
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900/90 p-1 border border-zinc-200/80 dark:border-zinc-800 w-fit animate-bilsuvar-fade-up">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPersonaChange(p.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              currentPersona === p.id
                ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Animated Starter Prompts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {STARTER_PROMPTS.map((item, idx) => (
          <button
            key={item.title}
            type="button"
            onClick={() =>
              onSelectStarter({
                text: item.prompt,
                persona: item.persona,
                webSearch: item.webSearch,
                imageMode: item.imageMode,
              })
            }
            className={`group flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111115] p-4 text-left hover:border-blue-500/40 dark:hover:border-blue-400/40 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 transition-colors cursor-pointer ${
              CARD_ANIMATION_CLASSES[idx % CARD_ANIMATION_CLASSES.length]
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {item.subtitle}
              </p>
            </div>
            {item.webSearch && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400">
                <Globe className="h-3 w-3" />
                <span>Canlı veb axtarışı ilə</span>
              </div>
            )}
            {item.imageMode && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400">
                <ImageIcon className="h-3 w-3" />
                <span>Canlı şəkil yaratma</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
