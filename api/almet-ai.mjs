/* ============================================================================
   api/almet-ai.mjs — Vercel Serverless Function (Node.js Fluid Compute)
   100% Otomatis: menerima 1 foto wajah pengunjung + pilihan pose & gaya dalaman,
   lalu menggabungkan dengan foto asli Graha Rektorat UM, Jas Almet UM navy gelap,
   dan emblem bulat resmi UM (logo-um.png).

   Mendukung 3 mesin AI otomatis (pilih salah satu sesuai env yang aktif):
   1) Cloudflare Workers AI — FLUX.2 Multi-Reference (GRATIS Rp0, TANPA KARTU KREDIT,
      10.000 neurons/hari ≈ 80–100 foto/hari gratis via CF_ACCOUNT_ID + CF_API_TOKEN)
   2) Google Gemini API langsung (via GEMINI_API_KEY)
   3) Vercel AI Gateway — Gemini Nano Banana (via AI_GATEWAY_API_KEY atau VERCEL_OIDC_TOKEN,
      $5/bulan gratis ≈ 145 foto/bulan setelah verifikasi kartu di Vercel Dashboard)
   ============================================================================ */

const GATEWAY_EDITS_URL = "https://ai-gateway.vercel.sh/v1/images/edits";
const GATEWAY_CHAT_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const GATEWAY_EDIT_MODELS = [
  "bfl/flux-kontext-pro",
  "bfl/flux-2-pro",
  "bfl/flux-2-klein-9b",
  "bfl/flux-2-klein-4b",
];
const GATEWAY_CHAT_MODELS = [
  "google/gemini-3.1-flash-lite-image",
  "google/gemini-2.5-flash-image",
];
const GEMINI_DIRECT_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
];

const POSES = {
  santai: "standing relaxed and confident facing the camera with a warm natural smile, shoulders relaxed and arms hanging naturally at the sides (or one hand casually tucked near the trouser pocket), natural candid university student portrait posture",
  tunjuk: "standing facing the camera with a joyful proud smile, one hand raised naturally pointing toward the circular Universitas Negeri Malang (UM) emblem patch on the left chest of the dark-navy almamater blazer (inspired by a proud student showing off their university emblem)",
  buku: "standing facing the camera with a friendly confident smile, holding a neat stack of two university textbooks/notebooks casually against one side/hip with one arm while the other arm hangs naturally",
  semangat: "standing facing the camera with a bright cheerful smile, giving a natural friendly thumbs-up gesture with one hand at chest height, enthusiastic incoming university student energy",
  formal: "standing upright and poised facing the camera with a polite warm smile, hands neatly clasped relaxed in front of the waist, clean polished official university student profile portrait",
};

const STYLES = {
  white: {
    refFile: "almet-torso-white.webp",
    ref512File: "almet-ref-white-512.jpg",
    desc: "wearing a crisp neat white collared dress shirt (unbuttoned top collar) underneath the dark-navy Universitas Negeri Malang almamater blazer",
  },
  black: {
    refFile: "almet-torso-black.webp",
    ref512File: "almet-ref-black-512.jpg",
    desc: "wearing a neat matte charcoal-black crew-neck inner shirt underneath the dark-navy Universitas Negeri Malang almamater blazer",
  },
};

/* Cache referensi gambar CDN di memori instance Fluid Compute */
const refCache = new Map();
/* Rate-limit ringan per IP di memori instance agar kuota aman saat Expo */
const ipBuckets = new Map();
const MAX_PER_HOUR = 6;

function checkRateLimit(ip) {
  const now = Date.now();
  const hourAgo = now - 3600_000;
  const arr = (ipBuckets.get(ip) || []).filter((t) => t > hourAgo);
  if (arr.length >= MAX_PER_HOUR) return false;
  arr.push(now);
  ipBuckets.set(ip, arr);
  if (ipBuckets.size > 400) {
    for (const [k, v] of ipBuckets) {
      if (!v.some((t) => t > hourAgo)) ipBuckets.delete(k);
    }
  }
  return true;
}

async function fetchRefBinary(origin, path, fallbackMime) {
  const url = `${origin}${path}`;
  if (refCache.has(url)) return refCache.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat aset referensi (${res.status}): ${path}`);
  const mime = res.headers.get("content-type")?.split(";")[0] || fallbackMime;
  const buf = Buffer.from(await res.arrayBuffer());
  const item = {
    buf,
    mime,
    dataUrl: `data:${mime};base64,${buf.toString("base64")}`,
    base64: buf.toString("base64"),
  };
  refCache.set(url, item);
  return item;
}

function parseDataUrl(dataUrl) {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl || "");
  if (!m) return null;
  return { mime: m[1], base64: m[2], buf: Buffer.from(m[2], "base64") };
}

function sniffImageMime(b64) {
  if (!b64) return "image/jpeg";
  if (b64.startsWith("iVBOR")) return "image/png";
  if (b64.startsWith("UklGR")) return "image/webp";
  return "image/jpeg";
}

function extractImageFromGateway(json) {
  const msg = json?.choices?.[0]?.message;
  if (!msg) return null;
  if (Array.isArray(msg.images)) {
    for (const item of msg.images) {
      const u = item?.image_url?.url || item?.url;
      if (typeof u === "string" && u.startsWith("data:image/")) return u;
    }
  }
  if (Array.isArray(msg.content)) {
    for (const part of msg.content) {
      const u = part?.image_url?.url || part?.url;
      if (typeof u === "string" && u.startsWith("data:image/")) return u;
      if (part?.inline_data?.data) {
        return `data:${part.inline_data.mime_type || "image/png"};base64,${part.inline_data.data}`;
      }
    }
  }
  return null;
}

function jsonResp(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function detectActiveProvider() {
  if (process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN) return "cloudflare-flux2";
  if (process.env.GEMINI_API_KEY) return "gemini-direct";
  return "vercel-ai-gateway";
}

function buildGeminiPrompt(poseDesc, styleCfg) {
  return [
    "Create ONE photorealistic 3:4 vertical smartphone-camera portrait photograph combining the 4 reference images below.",
    "CRITICAL: do NOT redraw, beautify, slim, smooth, age or restyle the face. The face, head shape, jawline, eyes, nose, lips, skin tone, hair/hijab and glasses must look like an untouched copy of Image 1.",
    "Image 1 is the PERSON (subject): strictly preserve their EXACT facial identity, face shape, eyes, nose, smile, skin tone, age, gender, hairstyle or hijab (if wearing hijab, keep their exact hijab style naturally draped with the blazer), and glasses (if wearing glasses).",
    "Image 2 is the EXACT BACKGROUND location: Graha Rektorat Universitas Negeri Malang. Keep 100% of this exact real building, exact giant blue-and-white 3D 'GRAHA REKTORAT' letters, white round pillars, colorful bougainvillea flowers, concrete stairs, and overcast Malang daylight.",
    `Image 3 is the EXACT GARMENT: the matte deep dark-navy (#182436) Universitas Negeri Malang almamater blazer (single-breasted, notched lapels, two dark buttons). Dress the person from Image 1 in this exact blazer, ${styleCfg.desc}, wearing neat dark trousers/skirt.`,
    "Image 4 is the EXACT LEFT-CHEST EMBLEM: stitch ONLY this exact circular Universitas Negeri Malang emblem patch neatly on the wearer's left chest (right side of the photo). Do NOT include any 'The Learning University' text or extra logos.",
    `POSE & FRAMING: Medium waist-up / three-quarter portrait of the person standing naturally in the center foreground right in front of the central white pillar, ${poseDesc}. Make sure the entire 'GRAHA REKTORAT' sign remains clearly visible and unobstructed above the person's head!`,
    "REALISM: Natural soft bright overcast outdoor Malang lighting matching Image 2, realistic fabric folds, natural shadows and skin texture, authentic candid student photo taken on a modern smartphone camera. No watermarks, no borders, no added text.",
  ].join("\n");
}

function buildKontextPrompt(poseDesc, styleCfg) {
  return [
    "Edit this photo of the person. Keep the face, head shape, hairstyle or hijab, glasses, skin tone and expression EXACTLY identical to the original, do not alter the identity in any way.",
    `Change only the clothing: dress the person in a deep dark-navy university almamater blazer (single-breasted, notched lapels, dark buttons), ${styleCfg.desc}, with one small round green-and-gold university emblem patch on the left chest and no other logos or text.`,
    "Change the background to the front entrance of a modern white university building: a wide white canopy supported by large round white pillars, giant blue-and-white 3D letters spelling GRAHA REKTORAT on the canopy, bougainvillea flowers and concrete steps, soft overcast daylight.",
    `Pose: ${poseDesc}. Natural realistic smartphone photo, matching lighting, no watermark.`,
  ].join(" ");
}

function buildFluxPrompt(poseDesc, styleCfg) {
  return [
    "Photorealistic 3:4 vertical candid smartphone portrait photograph.",
    "CRITICAL: do NOT redraw, beautify, slim, smooth or restyle the face; keep head shape, jawline, eyes, nose, lips and skin tone as an untouched copy of image 0.",
    "Take the EXACT person from image 0 (preserve their exact face, facial features, expression, skin tone, hair or hijab, and glasses).",
    "Place them standing naturally in the center foreground of the EXACT building in image 1 (Graha Rektorat Universitas Negeri Malang, keeping the giant blue-and-white 'GRAHA REKTORAT' letters, white pillars, bougainvillea flowers, and concrete steps completely visible and unobstructed above their head).",
    `Dress the person in the EXACT matte deep dark-navy university almamater blazer from image 2, ${styleCfg.desc}, with ONLY the circular Universitas Negeri Malang emblem from image 3 stitched neatly on their left chest (no extra text or logos).`,
    `Medium waist-up portrait, ${poseDesc}. Soft natural overcast outdoor daylight matching image 1, authentic smartphone photo look, natural shadows and realistic fabric folds.`,
  ].join(" ");
}

/* Engine 1: Cloudflare Workers AI — FLUX.2 Multi-Reference (Rp0, tanpa kartu kredit) */
async function runCloudflareFlux2({ origin, userDataUrl512, poseDesc, styleCfg }) {
  const accountId = process.env.CF_ACCOUNT_ID;
  const apiToken = process.env.CF_API_TOKEN;
  const model = process.env.CF_FLUX_MODEL || "@cf/black-forest-labs/flux-2-klein-4b";

  const userParsed = parseDataUrl(userDataUrl512);
  if (!userParsed) throw new Error("Format foto wajah tidak valid.");

  const [bgRef, almetRef, logoRef] = await Promise.all([
    fetchRefBinary(origin, "/assets/img/almet-ref-bg-512.jpg", "image/jpeg"),
    fetchRefBinary(origin, `/assets/img/${styleCfg.ref512File}`, "image/jpeg"),
    fetchRefBinary(origin, "/assets/img/logo-um.png", "image/png"),
  ]);

  const form = new FormData();
  form.append("prompt", buildFluxPrompt(poseDesc, styleCfg));
  form.append("input_image_0", new Blob([userParsed.buf], { type: userParsed.mime }), "person.jpg");
  form.append("input_image_1", new Blob([bgRef.buf], { type: bgRef.mime }), "grarek.jpg");
  form.append("input_image_2", new Blob([almetRef.buf], { type: almetRef.mime }), "almet.jpg");
  form.append("input_image_3", new Blob([logoRef.buf], { type: logoRef.mime }), "logo-um.png");
  form.append("width", "768");
  form.append("height", "1024");

  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}` },
    body: form,
  });

  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 320);
    return { ok: false, status: res.status, detail };
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.startsWith("image/")) {
    const buf = Buffer.from(await res.arrayBuffer());
    const mime = ct.split(";")[0];
    return { ok: true, image: `data:${mime};base64,${buf.toString("base64")}`, model };
  }

  const data = await res.json().catch(() => null);
  const b64 = data?.result?.image || data?.image;
  if (typeof b64 === "string" && b64.length > 100) {
    const out = b64.startsWith("data:image/") ? b64 : `data:${sniffImageMime(b64)};base64,${b64}`;
    return { ok: true, image: out, model };
  }
  return { ok: false, status: 502, detail: JSON.stringify(data || {}).slice(0, 280) };
}

/* Engine 2: Google Gemini API langsung (GEMINI_API_KEY) */
async function runGeminiDirect({ origin, userDataUrl, poseDesc, styleCfg }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const userParsed = parseDataUrl(userDataUrl);
  if (!userParsed) throw new Error("Format foto wajah tidak valid.");

  const [bgRef, almetRef, logoRef] = await Promise.all([
    fetchRefBinary(origin, "/assets/img/almet-grarek-bg.jpg", "image/jpeg"),
    fetchRefBinary(origin, `/assets/img/${styleCfg.refFile}`, "image/webp"),
    fetchRefBinary(origin, "/assets/img/logo-um.png", "image/png"),
  ]);

  const prompt = buildGeminiPrompt(poseDesc, styleCfg);
  let lastStatus = 502;
  let lastDetail = "";

  for (const model of GEMINI_DIRECT_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inlineData: { mimeType: userParsed.mime, data: userParsed.base64 } },
              { inlineData: { mimeType: bgRef.mime, data: bgRef.base64 } },
              { inlineData: { mimeType: almetRef.mime, data: almetRef.base64 } },
              { inlineData: { mimeType: logoRef.mime, data: logoRef.base64 } },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: "3:4" },
        },
      }),
    });

    if (!res.ok) {
      lastStatus = res.status;
      lastDetail = (await res.text().catch(() => "")).slice(0, 320);
      if (res.status === 402 || res.status === 403 || res.status === 429) break;
      continue;
    }

    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      const id = p.inlineData || p.inline_data;
      if (id?.data) {
        return {
          ok: true,
          image: `data:${id.mimeType || id.mime_type || "image/png"};base64,${id.data}`,
          model: `gemini-direct/${model}`,
        };
      }
    }
    lastDetail = "Gemini tidak mengembalikan gambar.";
  }
  return { ok: false, status: lastStatus, detail: lastDetail };
}

/* Engine 3: Vercel AI Gateway (Free Tier FLUX.2 /v1/images/edits + fallback Gemini chat) */
async function runVercelGateway({ origin, token, userDataUrl, poseDesc, styleCfg }) {
  const userParsed = parseDataUrl(userDataUrl);
  if (!userParsed) throw new Error("Format foto wajah tidak valid.");

  const [bgRef, almetRef, logoRef] = await Promise.all([
    fetchRefBinary(origin, "/assets/img/almet-grarek-bg.jpg", "image/jpeg"),
    fetchRefBinary(origin, `/assets/img/${styleCfg.ref512File}`, "image/jpeg"),
    fetchRefBinary(origin, "/assets/img/logo-um.png", "image/png"),
  ]);

  const prompt = buildGeminiPrompt(poseDesc, styleCfg);
  let lastStatus = 502;
  let lastDetail = "";

  /* 3a. Coba model FLUX.2 Multi-Reference (tersedia di Vercel AI Gateway Free Tier!) */
  for (const model of GATEWAY_EDIT_MODELS) {
    const form = new FormData();
    form.append("model", model);
    const isKontext = model.includes("kontext");
    form.append("prompt", isKontext ? buildKontextPrompt(poseDesc, styleCfg) : prompt);
    if (isKontext) {
      form.append("image", new Blob([userParsed.buf], { type: userParsed.mime }), "person.jpg");
    } else {
    form.append("size", "768x1024");
    form.append("image[]", new Blob([userParsed.buf], { type: userParsed.mime }), "person.jpg");
    form.append("image[]", new Blob([bgRef.buf], { type: bgRef.mime }), "grarek.jpg");
    form.append("image[]", new Blob([almetRef.buf], { type: almetRef.mime }), "almet.jpg");
    form.append("image[]", new Blob([logoRef.buf], { type: logoRef.mime }), "logo-um.png");
    }

    const res = await fetch(GATEWAY_EDITS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    if (!res.ok) {
      lastStatus = res.status;
      lastDetail = (await res.text().catch(() => "")).slice(0, 360);
      if (res.status === 402) break;
      if (res.status === 403 && /customer_verification_required|credit card/i.test(lastDetail)) break;
      continue;
    }

    const data = await res.json().catch(() => null);
    const first = data?.data?.[0];
    if (first?.b64_json) {
      const mime = sniffImageMime(first.b64_json);
      return { ok: true, image: `data:${mime};base64,${first.b64_json}`, model };
    }
    if (typeof first?.url === "string" && first.url.startsWith("data:image/")) {
      return { ok: true, image: first.url, model };
    }
    if (typeof first?.url === "string" && first.url.startsWith("https://")) {
      const imgRes = await fetch(first.url);
      if (imgRes.ok) {
        const mime = imgRes.headers.get("content-type")?.split(";")[0] || "image/jpeg";
        const buf = Buffer.from(await imgRes.arrayBuffer());
        return { ok: true, image: `data:${mime};base64,${buf.toString("base64")}`, model };
      }
    }
    lastDetail = "Model FLUX.2 tidak mengembalikan gambar.";
  }

  /* 3b. Fallback ke Gemini Image chat/completions (jika akun punya paid credit) */
  if (lastStatus !== 402 && !/customer_verification_required|credit card/i.test(lastDetail)) {
    for (const model of GATEWAY_CHAT_MODELS) {
      const res = await fetch(GATEWAY_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          modalities: ["text", "image"],
          stream: false,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: userDataUrl } },
                { type: "image_url", image_url: { url: bgRef.dataUrl } },
                { type: "image_url", image_url: { url: almetRef.dataUrl } },
                { type: "image_url", image_url: { url: logoRef.dataUrl } },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        lastStatus = res.status;
        lastDetail = (await res.text().catch(() => "")).slice(0, 360);
        if (res.status === 402) break;
        if (res.status === 403 && /customer_verification_required|credit card/i.test(lastDetail)) break;
        continue;
      }

      const data = await res.json().catch(() => null);
      const outImage = extractImageFromGateway(data);
      if (outImage) {
        return { ok: true, image: outImage, model };
      }
      lastDetail = "Model tidak mengembalikan gambar.";
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

export async function GET() {
  return jsonResp({
    ok: true,
    service: "um-almet-ai",
    provider: detectActiveProvider(),
    poses: Object.keys(POSES),
  });
}

export async function POST(request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "anon";

    if (!checkRateLimit(ip)) {
      return jsonResp(
        { error: "Batas percobaan per jam tercapai (maks. 6 foto/jam per perangkat). Coba lagi sebentar ya!" },
        429
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body.image !== "string" || !body.image.startsWith("data:image/")) {
      return jsonResp({ error: "Foto tidak valid. Unggah foto JPG/PNG/WebP terlebih dahulu." }, 400);
    }
    if (body.image.length > 3_800_000) {
      return jsonResp({ error: "Ukuran foto terlalu besar. Coba unggah foto lain." }, 413);
    }

    const poseKey = POSES[body.pose] ? body.pose : "santai";
    const styleKey = STYLES[body.style] ? body.style : "white";
    const poseDesc = POSES[poseKey];
    const styleCfg = STYLES[styleKey];
    const reqUrl = new URL(request.url);
    const origin = `${reqUrl.protocol}//${reqUrl.host}`;

    let result;
    const provider = detectActiveProvider();

    if (provider === "cloudflare-flux2") {
      const img512 =
        typeof body.image512 === "string" && body.image512.startsWith("data:image/")
          ? body.image512
          : body.image;
      result = await runCloudflareFlux2({ origin, userDataUrl512: img512, poseDesc, styleCfg });
    } else if (provider === "gemini-direct") {
      result = await runGeminiDirect({ origin, userDataUrl: body.image, poseDesc, styleCfg });
    } else {
      const token =
        process.env.AI_GATEWAY_API_KEY ||
        request.headers.get("x-vercel-oidc-token") ||
        process.env.VERCEL_OIDC_TOKEN ||
        "";
      if (!token) {
        return jsonResp(
          {
            error: "Mesin AI foto almet belum diaktifkan di server. Hubungi pengelola web ya!",
            code: "NO_TOKEN",
          },
          503
        );
      }
      result = await runVercelGateway({ origin, token, userDataUrl: body.image, poseDesc, styleCfg });
    }

    if (result.ok) {
      return jsonResp({
        ok: true,
        image: result.image,
        model: result.model,
        provider,
        pose: poseKey,
        style: styleKey,
      });
    }

    if (result.status === 403 && /customer_verification_required|credit card/i.test(result.detail || "")) {
      return jsonResp(
        {
          error: "Mesin AI foto almet sedang tahap aktivasi. Coba lagi sebentar lagi ya!",
          code: "ACTIVATION_REQUIRED",
          provider,
        },
        503
      );
    }
    if (result.status === 402) {
      return jsonResp(
        {
          error: "Kuota foto AI periode ini sedang habis. Coba lagi nanti ya!",
          code: "QUOTA_EXCEEDED",
          provider,
        },
        402
      );
    }
    if (result.status === 429) {
      return jsonResp(
        {
          error: "Server AI sedang ramai atau kuota harian tercapai. Coba lagi sebentar lagi ya!",
          code: "RATE_LIMITED",
          provider,
        },
        429
      );
    }
    return jsonResp(
      {
        error: "Maaf, AI gagal memproses foto kali ini. Pastikan wajah di foto terlihat jelas lalu coba lagi.",
        code: "UPSTREAM_ERROR",
        provider,
        status: result.status,
        detail: result.detail,
      },
      502
    );
  } catch (err) {
    return jsonResp(
      {
        error: "Terjadi gangguan saat memproses foto AI. Coba lagi sebentar ya.",
        detail: String(err && err.message ? err.message : err).slice(0, 200),
      },
      500
    );
  }
}
