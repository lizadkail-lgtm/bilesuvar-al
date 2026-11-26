export type ReasoningMode = "instant" | "balanced" | "deep";

export type ImageAspectRatio = "1:1" | "16:9" | "9:16" | "4:3";

export type PersonaId = "general" | "architect" | "analyst" | "editor";

export type ResponseLanguage = "auto" | "az" | "en" | "tr";

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data: string; // base64 for binary (image/pdf) or raw utf-8 text for text files
  previewUrl?: string;
  isText?: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface GeneratedImage {
  url: string;
  prompt: string;
  revisedPrompt?: string;
  provider: string;
  aspectRatio: ImageAspectRatio;
  width: number;
  height: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  thought?: string;
  attachments?: Attachment[];
  sources?: GroundingSource[];
  generatedImage?: GeneratedImage;
  isImageGenerating?: boolean;
  createdAt: number;
  mode?: ReasoningMode;
  isStreaming?: boolean;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  persona: PersonaId;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface CanvasArtifact {
  id: string;
  title: string;
  language: string;
  code: string;
}

export interface UserSettings {
  customInstruction: string;
  responseLanguage: ResponseLanguage;
}
