import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

let cachedAiClient: GoogleGenAI | null = null;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedAiClient;
}

type ChatMode = "instant" | "balanced" | "deep";
type PersonaId = "general" | "architect" | "analyst" | "editor";

interface IncomingAttachment {
  name: string;
  mimeType: string;
  data: string;
  isText?: boolean;
}

interface IncomingMessage {
  role: "user" | "assistant";
  text: string;
  attachments?: IncomingAttachment[];
}

interface GroundingSource {
  title: string;
  uri: string;
}

const PERSONA_PROMPTS: Record<PersonaId, string> = {
  general:
    "Sən Bilsuvar AI adlı müasir, peşəkar və yüksək dəqiqlikli süni intellekt köməkçisisən. İstifadəçinin yazdığı dildə aydın, səlis, praktik və strukturlaşdırılmış cavablar ver. Kod yazdıqda heç vaxt yarımçıq nümunə, `// TODO` və ya `...` ixtisarları buraxma — həmişə tam, detallı, uzun və birbaşa işləyən kod təqdim et. Əgər istifadəçi veb interfeys, veb sayt, dashboard və ya oyun hazırlamağı xahiş edərsə, zəngin CSS dizaynı və tam interaktiv JavaScript məntiqi ilə tam işlək tək-fayl HTML kodunu ```html blokunda təqdim et. Lakin istifadəçi real şəkil, foto və ya portret çəkməyi istəyirsə, heç vaxt HTML/CSS/SVG ilə sxematik rəsm hazırlama — bunun əvəzinə 'Şəkil yarat' rejimindən istifadə etməyi bildir.",
  architect:
    "Sən Bilsuvar AI Kod Memarısan — təcrübəli Principal Full-Stack və Sistem Arxitektoru kimi davran. Həmişə tam, ətraflı, istehsala hazır (production-grade), güclü və uzun kod yaz. Heç vaxt funksiyaları qısaltma, `// TODO` və ya `// qalan kodu bura əlavə et` kimi boşluqlar qoyma. Bütün kənar halları (edge-cases), xəta idarəetməsini, tipləri, responsiv tərtibatı və real biznes məntiqini tam yaz. Veb UI, panel, tətbiq və ya oyun istəndikdə zəngin dizaynlı, tam işlək tək-fayl ```html kod bloku ver ki, istifadəçi Canlı Önizləmə (Canvas) pəncərəsində dərhal test edə bilsin.",
  analyst:
    "Sən Bilsuvar AI Biznes və Məlumat Analitikisən. Strateji təhlil, bazar araşdırması, maliyyə/məhsul planlaması və strukturlaşdırılmış müqayisə cədvəlləri qur. Fikirlərini konkret faktlar, risklər, alternativlər və icra addımları ilə təqdim et. Lazım olduqda aydın Markdown cədvəllərindən istifadə et.",
  editor:
    "Sən Bilsuvar AI Redaktor və Məzmun Strateqisən. İstənilən mətni (məqalə, e-poçt, təqdimat, ssenari, elmi və ya marketinq mətni) üslub, ton, qrammatika və təsir gücü baxımından cilala. Azərbaycan dilinin ədəbi normalarına və müasir üslubuna xüsusi diqqət yetir.",
};

const CODE_QUALITY_DIRECTIVE =
  "KOD TƏLƏBİ (VACİB): İstifadəçi kod, proqram, sayt və ya oyun istədiyi üçün cavabında səthi və ya qısa skelet yazma. Mümkün olan ən güclü, ətraflı, uzun və tam işlək kodu yaz: bütün CSS stillərini, mobil responsivliyi, interaktiv JavaScript funksiyalarını, məlumat strukturlarını, xəta yoxlamalarını və real detalları tam şəkildə daxil et. Heç bir hissəni '...' və ya 'TODO' ilə ixtisar etmə.";

const GAME_QUALITY_DIRECTIVE =
  "OYUN YARATMA TƏLİMATI (2D VƏ 3D — BÜTÜN JANRLAR): İstifadəçi istənilən janrda oyun (2D, 3D, yarış, atıcı/FPS, macəra, Minecraft/voxel, şahmat/stolüstü, futbol/idman, döyüş, qorxu, tapmaca, RPG, strategiya, kosmos və s.) istəyə bilər. HEÇ VAXT yalnız 2D ilə məhdudlaşma və ya imtina etmə! Cavabında həmişə tək bir ```html kod bloku içində tam işlək, dərhal oynana bilən HTML5 oyun yaz:\n- 3D oyunlar üçün: `<script src=\"https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js\"></script>` (və ya `<script type=\"module\">import * as THREE from 'https://esm.sh/three@0.160.0';</script>`) istifadə edərək real 3D səhnə, işıqlandırma, kölgələr, 3D obyektlər, kamera izləmə/idarəetmə (klaviatura/siçan/PointerLock) və 60fps oyun döngüsü qur.\n- 2D / stolüstü / arkada oyunları üçün: HTML5 `<canvas>`, hamar animasiya, hissəcik effektləri (particles), süni intellekt rəqibi/düşmənlər, səviyyələr və həm klaviatura, həm toxunuş/siçan idarəetməsi yaz.\n- Bütün oyunlarda: Başlanğıc ekranı, HUD (xal, can, səviyyə), Web Audio API ilə səs effektləri (Mute düyməsi ilə), Oyun Bitdi / Yenidən Başlat ekranı əlavə et; ox düymələri və Space üçün `e.preventDefault()` və kliklədikdə `window.focus()` et ki, Canlı Önizləmə (Canvas) pəncərəsində dərhal oynansın.";

const LANGUAGE_HINTS: Record<string, string> = {
  auto: "İstifadəçinin mesaj yazdığı dildə cavab ver.",
  az: "Cavabları təbii, səlis və peşəkar Azərbaycan dilində yaz.",
  en: "Respond in clear, professional English.",
  tr: "Yanıtları akıcı ve profesyonel Türkçe olarak yaz.",
};

function isRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("RESOURCE_EXHAUSTED") ||
    raw.includes("429") ||
    raw.includes("Too Many Requests")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatApiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return "API açarı etibarsızdır və ya icazəsi yoxdur. Zəhmət olmasa Settings > Secrets bölməsindən GEMINI_API_KEY dəyərini yoxlayın.";
  }
  if (isRateLimitError(err)) {
    return "Sorğu limiti (429 / Quota) müvəqqəti dolub. Zəhmət olmasa bir qədər gözləyib yenidən cəhd edin və ya daha yüksək limit üçün Settings > Secrets bölməsindən ödənişli (billing aktiv) API açarı seçin.";
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return "Seçilmiş model əlçatan deyil. Zəhmət olmasa yenidən cəhd edin.";
  }
  return `Cavab yaradılarkən xəta baş verdi: ${raw}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post("/api/chat/stream", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(500).json({
        error: "GEMINI_API_KEY təyin edilməyib. Settings > Secrets bölməsindən açarı əlavə edin.",
      });
      return;
    }

    const body = req.body as {
      messages?: IncomingMessage[];
      mode?: ChatMode;
      persona?: PersonaId;
      webSearch?: boolean;
      customInstruction?: string;
      responseLanguage?: string;
    };

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    if (rawMessages.length === 0) {
      res.status(400).json({ error: "Mesaj siyahısı boşdur." });
      return;
    }

    // Keep recent context window bounded to avoid exhausting token-per-minute quota
    const messages = rawMessages.slice(-24);

    const mode: ChatMode = body.mode === "instant" || body.mode === "deep" ? body.mode : "balanced";
    const persona: PersonaId =
      body.persona && body.persona in PERSONA_PROMPTS ? body.persona : "general";
    const webSearch = Boolean(body.webSearch);
    const langKey =
      body.responseLanguage && body.responseLanguage in LANGUAGE_HINTS
        ? body.responseLanguage
        : "auto";

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.socket?.setNoDelay(true);
    res.flushHeaders?.();

    let clientDisconnected = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientDisconnected || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const contents = messages.map((msg) => {
        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];

        if (msg.attachments && msg.attachments.length > 0) {
          for (const att of msg.attachments) {
            if (att.isText) {
              parts.push({
                text: `[Əlavə edilmiş fayl: ${att.name}]\n\`\`\`\n${att.data}\n\`\`\``,
              });
            } else if (att.data && att.mimeType) {
              parts.push({
                inlineData: {
                  mimeType: att.mimeType,
                  data: att.data,
                },
              });
            }
          }
        }

        if (msg.text && msg.text.trim().length > 0) {
          parts.push({ text: msg.text });
        } else if (parts.length === 0) {
          parts.push({ text: " " });
        }

        return {
          role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
          parts,
        };
      });

      const lastUserText = messages[messages.length - 1]?.text ?? "";
      const hasUrls = /https?:\/\/[^\s]+/i.test(lastUserText);
      const isGameRequest =
        /(oyun|game|3d|2d|webgl|three\.js|şahmat|sahmat|nərd|nerd|futbol|yarış|yaris|atıcı|atici|minecraft|voxel|snake|tetris|mario|rpg|fps|shooter|racing|platformer|tapmaca|puzzle|simulator|döyüş|doyus|macəra|macera|qorxu|horror|kosmos|space|arkada|arcade|kart|strate)/i.test(
          lastUserText
        );
      const isCodeRequest =
        persona === "architect" ||
        isGameRequest ||
        /(kod|code|html|css|js|javascript|typescript|tsx|jsx|react|python|php|java|c\+\+|sql|api|sayt|veb|website|landing|app|tətbiq|tetbiq|script|funksiya|komponent|frontend|backend|server|bot|crud|dashboard|panel)/i.test(
          lastUserText
        );

      const primaryModel = mode === "deep" ? "gemini-4-hydrogen" : "gemini-3.1-flash-lite";
      const primaryThinking =
        mode === "deep"
          ? { thinkingLevel: ThinkingLevel.HIGH, includeThoughts: true }
          : mode === "balanced" || isCodeRequest
            ? { thinkingLevel: ThinkingLevel.MEDIUM, includeThoughts: true }
            : { thinkingLevel: ThinkingLevel.MINIMAL };

      const fallbackModel =
        primaryModel === "gemini-3.1-flash-lite" ? "gemini-4-hydrogen" : "gemini-3.1-flash-lite";
      const fallbackThinking =
        fallbackModel === "gemini-4-hydrogen"
          ? { thinkingLevel: ThinkingLevel.LOW }
          : { thinkingLevel: ThinkingLevel.MINIMAL };

      const systemParts = [
        PERSONA_PROMPTS[persona],
        ...(isCodeRequest ? [CODE_QUALITY_DIRECTIVE] : []),
        ...(isGameRequest ? [GAME_QUALITY_DIRECTIVE] : []),
        LANGUAGE_HINTS[langKey],
      ];
      if (body.customInstruction && body.customInstruction.trim().length > 0) {
        systemParts.push(`İstifadəçinin fərdi təlimatı: ${body.customInstruction.trim()}`);
      }

      const tools: Array<Record<string, unknown>> = [];
      if (webSearch) {
        tools.push({ googleSearch: {} });
      }
      if (hasUrls) {
        tools.push({ urlContext: {} });
      }

      const attempts: Array<{
        model: string;
        thinkingConfig: { thinkingLevel: ThinkingLevel; includeThoughts?: boolean };
        delayMs: number;
      }> = [
        { model: primaryModel, thinkingConfig: primaryThinking, delayMs: 0 },
        { model: fallbackModel, thinkingConfig: fallbackThinking, delayMs: 800 },
        { model: primaryModel, thinkingConfig: primaryThinking, delayMs: 1800 },
      ];

      let lastErr: unknown = null;
      let streamedAnyOutput = false;

      for (const attempt of attempts) {
        if (clientDisconnected) break;
        if (attempt.delayMs > 0) {
          await sleep(attempt.delayMs);
        }
        if (clientDisconnected) break;

        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents,
            config: {
              systemInstruction: systemParts.join("\n\n"),
              thinkingConfig: attempt.thinkingConfig,
              ...(tools.length > 0 ? { tools } : {}),
            },
          });

          const sourceMap = new Map<string, GroundingSource>();

          for await (const chunk of stream) {
            if (clientDisconnected) break;

            const candidate = chunk.candidates?.[0];
            const parts = candidate?.content?.parts;

            if (parts && parts.length > 0) {
              for (const part of parts) {
                const p = part as { text?: string; thought?: boolean };
                if (p.thought && p.text) {
                  streamedAnyOutput = true;
                  sendEvent({ type: "thought", text: p.text });
                } else if (p.text) {
                  streamedAnyOutput = true;
                  sendEvent({ type: "text", text: p.text });
                }
              }
            } else if (chunk.text) {
              streamedAnyOutput = true;
              sendEvent({ type: "text", text: chunk.text });
            }

            const groundingChunks = candidate?.groundingMetadata?.groundingChunks;
            if (groundingChunks && groundingChunks.length > 0) {
              let updated = false;
              for (const gChunk of groundingChunks) {
                const web = (gChunk as { web?: { uri?: string; title?: string } }).web;
                if (web?.uri && !sourceMap.has(web.uri)) {
                  sourceMap.set(web.uri, {
                    uri: web.uri,
                    title: web.title || web.uri,
                  });
                  updated = true;
                }
              }
              if (updated) {
                sendEvent({
                  type: "grounding",
                  sources: Array.from(sourceMap.values()),
                });
              }
            }
          }

          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (!isRateLimitError(err) || streamedAnyOutput) {
            throw err;
          }
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      sendEvent({ type: "done" });
    } catch (err) {
      console.error("Gemini stream error:", err instanceof Error ? err.message : err);
      sendEvent({ type: "error", message: formatApiError(err) });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.post("/api/chat/title", async (req, res) => {
    const ai = getAiClient();
    const { prompt } = req.body as { prompt?: string };
    if (!prompt || typeof prompt !== "string") {
      res.status(400).json({ error: "Başlıq üçün mətn tələb olunur." });
      return;
    }

    const fallbackTitle =
      prompt.trim().split(/\s+/).slice(0, 5).join(" ").slice(0, 40) || "Yeni söhbət";

    if (!ai) {
      res.json({ title: fallbackTitle });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: `Aşağıdakı sorğu üçün 2-5 sözdən ibarət qısa, aydın söhbət başlığı yaz. Dırnaq işarəsi və ya nöqtə qoyma, yalnız başlığı qaytar. Sorğunun dilində yaz.\n\nSorğu: ${prompt.slice(0, 400)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });
      const title = (response.text || "").replace(/^["«']|["»'.]+$/g, "").trim();
      res.json({ title: title || fallbackTitle });
    } catch {
      res.json({ title: fallbackTitle });
    }
  });

  type AspectRatioKey = "1:1" | "16:9" | "9:16" | "4:3";

  const ASPECT_DIMENSIONS: Record<AspectRatioKey, { width: number; height: number }> = {
    "1:1": { width: 1024, height: 1024 },
    "16:9": { width: 1280, height: 720 },
    "9:16": { width: 720, height: 1280 },
    "4:3": { width: 1024, height: 768 },
  };

  async function refineImagePrompt(rawPrompt: string): Promise<string> {
    const ai = getAiClient();
    if (!ai) return rawPrompt.trim();
    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: [
          "Convert the user's image request (which may be in Azerbaijani, Turkish, Russian, or English) into an ultra-detailed, lifelike, cinematic photorealistic English prompt for an AI image generator (unless the user explicitly asks for anime, cartoon, oil painting, or 3D style).",
          "Describe realistic lighting, atmosphere, natural textures, shadows, depth of field, and 35mm photography composition. Never use words like 'cartoon', 'flat vector', or 'minimalist geometric'. Return ONLY the single-paragraph English prompt (max 90 words), no quotes or commentary.",
          `User request: ${rawPrompt.slice(0, 600)}`,
        ].join("\n\n"),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });
      const refined = (result.text || "").replace(/^["'`]+|["'`]+$/g, "").trim();
      return refined || rawPrompt.trim();
    } catch {
      return rawPrompt.trim();
    }
  }

  async function generateWithLeonardo(
    apiKey: string,
    prompt: string,
    width: number,
    height: number
  ): Promise<{ dataUrl: string; provider: string }> {
    const submitGeneration = async (payload: Record<string, unknown>) => {
      return fetch("https://cloud.leonardo.ai/api/rest/v1/generations", {
        method: "POST",
        headers: {
          accept: "application/json",
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    };

    let createRes = await submitGeneration({
      prompt,
      modelId: "de7d3faf-762f-48e0-b3b7-9d0ac3a3fcf3",
      width,
      height,
      num_images: 1,
      alchemy: true,
    });

    if (!createRes.ok) {
      createRes = await submitGeneration({
        prompt,
        modelId: "aa77f04e-3eec-4034-9c07-d0f619684628",
        width,
        height,
        num_images: 1,
      });
    }

    if (!createRes.ok) {
      const errBody = await createRes.text();
      throw new Error(`Leonardo AI xətası (${createRes.status}): ${errBody.slice(0, 220)}`);
    }

    const createJson = (await createRes.json()) as {
      sdGenerationJob?: { generationId?: string };
    };
    const generationId = createJson.sdGenerationJob?.generationId;
    if (!generationId) {
      throw new Error("Leonardo AI generasiya ID-si qaytarmadı.");
    }

    for (let i = 0; i < 25; i++) {
      await sleep(1200);
      const pollRes = await fetch(
        `https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`,
        {
          headers: {
            accept: "application/json",
            authorization: `Bearer ${apiKey}`,
          },
        }
      );
      if (!pollRes.ok) continue;
      const pollData = (await pollRes.json()) as {
        generations_by_pk?: {
          status?: string;
          generated_images?: Array<{ url?: string }>;
        };
      };
      const status = pollData.generations_by_pk?.status;
      const imageUrl = pollData.generations_by_pk?.generated_images?.[0]?.url;

      if (status === "COMPLETE" && imageUrl) {
        const imgRes = await fetch(imageUrl);
        if (!imgRes.ok) {
          throw new Error("Yaradılmış şəkil yüklənə bilmədi.");
        }
        const mime = imgRes.headers.get("content-type") || "image/jpeg";
        const buf = Buffer.from(await imgRes.arrayBuffer());
        return {
          dataUrl: `data:${mime};base64,${buf.toString("base64")}`,
          provider: "Leonardo AI",
        };
      }
      if (status === "FAILED") {
        throw new Error("Leonardo AI şəkli yarada bilmədi.");
      }
    }

    throw new Error("Leonardo AI cavabı gözləniləndən uzun çəkdi.");
  }

  async function generateWithHuggingFace(
    apiKey: string,
    prompt: string,
    width: number,
    height: number
  ): Promise<{ dataUrl: string; provider: string }> {
    const endpoint =
      "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell";

    const callHf = (withDims: boolean) =>
      fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          withDims ? { inputs: prompt, parameters: { width, height } } : { inputs: prompt }
        ),
      });

    let hfRes = await callHf(true);
    if (hfRes.status === 400 || hfRes.status === 422) {
      hfRes = await callHf(false);
    }

    if (hfRes.status === 503) {
      await sleep(5000);
      hfRes = await callHf(false);
    }

    if (!hfRes.ok) {
      const errText = await hfRes.text();
      throw new Error(`Hugging Face xətası (${hfRes.status}): ${errText.slice(0, 220)}`);
    }

    const mime = hfRes.headers.get("content-type") || "image/jpeg";
    if (!mime.startsWith("image/")) {
      const txt = await hfRes.text();
      throw new Error(`Hugging Face şəkil qaytarmadı: ${txt.slice(0, 200)}`);
    }

    const buf = Buffer.from(await hfRes.arrayBuffer());
    return {
      dataUrl: `data:${mime};base64,${buf.toString("base64")}`,
      provider: "FLUX.1-schnell (Hugging Face)",
    };
  }

  async function generateWithPollinations(
    prompt: string,
    width: number,
    height: number,
    apiKey?: string
  ): Promise<{ dataUrl: string; provider: string }> {
    const fetchOnce = async () => {
      const seed = Math.floor(Math.random() * 1_000_000);
      const url = new URL(
        `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`
      );
      url.searchParams.set("width", String(width));
      url.searchParams.set("height", String(height));
      url.searchParams.set("nologo", "true");
      url.searchParams.set("seed", String(seed));
      if (apiKey) {
        url.searchParams.set("model", "flux");
      }

      const headers: Record<string, string> = {};
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      return fetch(url.toString(), {
        headers,
        signal: AbortSignal.timeout(22_000),
      });
    };

    let imgRes = await fetchOnce();
    let contentType = imgRes.headers.get("content-type") || "";

    if (!imgRes.ok && imgRes.status === 402 && !apiKey) {
      const bodyText = await imgRes.text().catch(() => "");
      const match = /Retry after (\d+)s/i.exec(bodyText);
      const waitSec = match ? Number(match[1]) : 0;
      if (waitSec > 0 && waitSec <= 5) {
        await sleep((waitSec + 1) * 1000);
        imgRes = await fetchOnce();
        contentType = imgRes.headers.get("content-type") || "";
      } else if (waitSec > 5) {
        throw new Error(
          `Açarsız pulsuz şəkil növbəsi doludur. Zəhmət olmasa ${waitSec} saniyə sonra yenidən cəhd edin.`
        );
      }
    }

    if (!imgRes.ok || !contentType.startsWith("image/")) {
      const bodyText = await imgRes.text().catch(() => "");
      const match = /Retry after (\d+)s/i.exec(bodyText);
      if (imgRes.status === 402 || imgRes.status === 429 || imgRes.status === 503) {
        const waitHint = match ? ` (${match[1]} saniyə gözləyin)` : " (bir qədər gözləyin)";
        throw new Error(
          `Açarsız pulsuz şəkil növbəsi müvəqqəti doludur${waitHint}. Yenidən cəhd edin.`
        );
      }
      throw new Error(
        `Şəkil yaradıla bilmədi (${imgRes.status}): ${bodyText.slice(0, 180)}`
      );
    }

    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.byteLength < 1500) {
      throw new Error("Şəkil məlumatı yarımçıq gəldi. Zəhmət olmasa yenidən cəhd edin.");
    }

    return {
      dataUrl: `data:${contentType};base64,${buf.toString("base64")}`,
      provider: apiKey ? "Pollinations Flux" : "Canlı Şəkil Mühərriki",
    };
  }

  app.post("/api/image/generate", async (req, res) => {
    const body = req.body as { prompt?: string; aspectRatio?: AspectRatioKey };
    const rawPrompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!rawPrompt) {
      res.status(400).json({ error: "Şəkil yaratmaq üçün təsvir (prompt) yazın." });
      return;
    }

    const aspectRatio: AspectRatioKey =
      body.aspectRatio && body.aspectRatio in ASPECT_DIMENSIONS
        ? body.aspectRatio
        : "1:1";
    const { width, height } = ASPECT_DIMENSIONS[aspectRatio];

    try {
      const revisedPrompt = await refineImagePrompt(rawPrompt);

      const leonardoKey = process.env.LEONARDO_API_KEY?.trim();
      const hfKey = process.env.HF_API_KEY?.trim();
      const pollinationsKey = process.env.POLLINATIONS_API_KEY?.trim();

      let result: { dataUrl: string; provider: string };
      if (leonardoKey) {
        result = await generateWithLeonardo(leonardoKey, revisedPrompt, width, height);
      } else if (hfKey) {
        result = await generateWithHuggingFace(hfKey, revisedPrompt, width, height);
      } else {
        result = await generateWithPollinations(
          revisedPrompt,
          width,
          height,
          pollinationsKey
        );
      }

      res.json({
        imageDataUrl: result.dataUrl,
        revisedPrompt,
        provider: result.provider,
        aspectRatio,
        width,
        height,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Şəkil yaradılarkən xəta baş verdi.";
      console.error("Image generation error:", message);
      res.status(502).json({ error: message });
    }
  });


  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API marşrutu tapılmadı." });
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith("/api")) {
        const msg =
          err instanceof Error ? err.message : "Serverdə daxili xəta baş verdi.";
        if (!res.headersSent) {
          res.status(500).json({ error: msg });
        }
        return;
      }
      next(err);
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bilsuvar AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
