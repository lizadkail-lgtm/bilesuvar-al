import type { PersonaId, ReasoningMode } from "../types/chat";

export interface PersonaOption {
  id: PersonaId;
  name: string;
  shortDesc: string;
}

export const PERSONAS: PersonaOption[] = [
  {
    id: "general",
    name: "Ümumi Köməkçi",
    shortDesc: "Gündəlik suallar, araşdırma və yaradıcı işlər",
  },
  {
    id: "architect",
    name: "Kod Memarı",
    shortDesc: "Full-stack mühəndislik, UI dizayn və debugging",
  },
  {
    id: "analyst",
    name: "Biznes Analitiki",
    shortDesc: "Strategiya, bazar təhlili və müqayisə cədvəlləri",
  },
  {
    id: "editor",
    name: "Məzmun Redaktoru",
    shortDesc: "Peşəkar mətnlər, redaktə və üslub cilalanması",
  },
];

export interface ModeOption {
  id: ReasoningMode;
  label: string;
  description: string;
}

export const REASONING_MODES: ModeOption[] = [
  {
    id: "instant",
    label: "Sürətli",
    description: "Anında cavablar (minimal gecikmə)",
  },
  {
    id: "balanced",
    label: "Balanslı",
    description: "Sürət və dəqiqlik balansı (Gemini 4)",
  },
  {
    id: "deep",
    label: "Dərin",
    description: "Addım-addım dərin düşüncə və təhlil",
  },
];

export interface StarterPrompt {
  title: string;
  subtitle: string;
  prompt: string;
  persona: PersonaId;
  webSearch?: boolean;
  imageMode?: boolean;
}

export const STARTER_PROMPTS: StarterPrompt[] = [
  {
    title: "Canlı fotorealistik şəkil yarat",
    subtitle: "Yazdığınız təsvirə uyğun kinematoqrafik səhnə hazırla",
    prompt:
      "Qürub vaxtı yağışdan sonra parlayan Bakı bulvarında paltolu adam, kinematoqrafik işıqlandırma, 35mm fotoqrafiya",
    persona: "general",
    imageMode: true,
  },
  {
    title: "Müasir veb səhifə dizaynı qur",
    subtitle: "HTML/CSS kodunu yaz və dərhal Canlı Önizləmədə gör",
    prompt:
      "Minimalist, müasir SaaS məhsulu üçün tam işlək tək-fayl HTML/CSS/JS eniş səhifəsi (landing page) hazırla. Tünd və işıqlı kontrastlı tipografiya, qiymət cədvəli və interaktiv naviqasiya olsun.",
    persona: "architect",
  },
  {
    title: "Canlı veb araşdırması apar",
    subtitle: "Son xəbərləri və real mənbələri toplayıb müqayisə et",
    prompt:
      "2026-cı ildə süni intellekt və proqram mühəndisliyi sahəsində əsas trendləri araşdır, əsas istiqamətləri cədvəl şəklində müqayisə et və mənbələri göstər.",
    persona: "analyst",
    webSearch: true,
  },
  {
    title: "İstənilən 2D və ya 3D oyun yarat",
    subtitle: "Yarış, atıcı, macəra, şahmat, RPG — istənilən oyunu yaz və oyna",
    prompt:
      "Three.js ilə tam işlək 3D maşın yarışı oyunu yarat: neon gecə yolu, maneələr, sürət artırıcılar, 3D kamera izləmə, klaviatura idarəetməsi, HUD spidometr və səs effektləri olsun.",
    persona: "architect",
  },
];
