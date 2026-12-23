/* ============================================================================
   api/almet-ai.mjs — Vercel Serverless Function (Node.js Fluid Compute)
   100% Otomatis: menerima 1 foto wajah pengunjung + pilihan pose & gaya dalaman,
   lalu menggabungkan dengan foto asli Graha Rektorat UM, Jas Almet UM navy gelap,
   dan emblem bulat resmi UM (logo-um.png) via Vercel AI Gateway.
   ============================================================================ */

const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const MODELS = [
  "google/gemini-3.1-flash-lite-image",
  "google/gemini-2.5-flash-image",
  "google/gemini-3.1-flash-image",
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
    desc: "wearing a crisp neat white collared dress shirt (unbuttoned top collar) underneath the dark-navy Universitas Negeri Malang almamater blazer",
  },
  black: {
    refFile: "almet-torso-black.webp",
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

async function fetchRefDataUrl(origin, path, fallbackMime) {
  const url = `${origin}${path}`;
  if (refCache.has(url)) return refCache.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat aset referensi (${res.status}): ${path}`);
  const mime = res.headers.get("content-type")?.split(";")[0] || fallbackMime;
  const buf = Buffer.from(await res.arrayBuffer());
  const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;
  refCache.set(url, dataUrl);
  return dataUrl;
}

function extractImageFromChoice(json) {
  const choice = json?.choices?.[0];
  const msg = choice?.message;
  if (!msg) return null;

  /* Format Vercel AI Gateway OpenAI-compat: message.images[] */
  if (Array.isArray(msg.images)) {
    for (const item of msg.images) {
      const u = item?.image_url?.url || item?.url;
      if (typeof u === "string" && u.startsWith("data:image/")) return u;
    }
  }
  /* Format multipart content array */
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

export async function GET() {
  return jsonResp({ ok: true, service: "um-almet-ai", poses: Object.keys(POSES) });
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

    const token =
      process.env.AI_GATEWAY_API_KEY ||
      request.headers.get("x-vercel-oidc-token") ||
      process.env.VERCEL_OIDC_TOKEN ||
      "";

    if (!token) {
      return jsonResp(
        {
          error: "Layanan AI belum aktif di lingkungan ini (token Vercel AI Gateway tidak tersedia).",
          code: "NO_TOKEN",
        },
        503
      );
    }

    const reqUrl = new URL(request.url);
    const origin = `${reqUrl.protocol}//${reqUrl.host}`;

    const [bgRef, almetRef, logoRef] = await Promise.all([
      fetchRefDataUrl(origin, "/assets/img/almet-grarek-bg.jpg", "image/jpeg"),
      fetchRefDataUrl(origin, `/assets/img/${styleCfg.refFile}`, "image/webp"),
      fetchRefDataUrl(origin, "/assets/img/logo-um.png", "image/png"),
    ]);

    const prompt = [
      "Create ONE photorealistic 3:4 vertical smartphone-camera portrait photograph combining the 4 reference images below.",
      "Image 1 is the PERSON (subject): strictly preserve their EXACT facial identity, face shape, eyes, nose, smile, skin tone, age, gender, hairstyle or hijab (if wearing hijab, keep their exact hijab style naturally draped with the blazer), and glasses (if wearing glasses).",
      "Image 2 is the EXACT BACKGROUND location: Graha Rektorat Universitas Negeri Malang. Keep 100% of this exact real building, exact giant blue-and-white 3D 'GRAHA REKTORAT' letters, white round pillars, colorful bougainvillea flowers, concrete stairs, and overcast Malang daylight.",
      `Image 3 is the EXACT GARMENT: the matte deep dark-navy (#182436) Universitas Negeri Malang almamater blazer (single-breasted, notched lapels, two dark buttons). Dress the person from Image 1 in this exact blazer, ${styleCfg.desc}, wearing neat dark trousers/skirt.`,
      "Image 4 is the EXACT LEFT-CHEST EMBLEM: stitch ONLY this exact circular Universitas Negeri Malang emblem patch neatly on the wearer's left chest (right side of the photo). Do NOT include any 'The Learning University' text or extra logos.",
      `POSE & FRAMING: Medium waist-up / three-quarter portrait of the person standing naturally in the center foreground right in front of the central white pillar, ${poseDesc}. Make sure the entire 'GRAHA REKTORAT' sign remains clearly visible and unobstructed above the person's head!`,
      "REALISM: Natural soft bright overcast outdoor Malang lighting matching Image 2, realistic fabric folds, natural shadows and skin texture, authentic candid student photo taken on a modern smartphone camera. No watermarks, no borders, no added text.",
    ].join("\n");

    let lastStatus = 502;
    let lastDetail = "";

    for (const model of MODELS) {
      const res = await fetch(GATEWAY_URL, {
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
                { type: "image_url", image_url: { url: body.image } },
                { type: "image_url", image_url: { url: bgRef } },
                { type: "image_url", image_url: { url: almetRef } },
                { type: "image_url", image_url: { url: logoRef } },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        lastStatus = res.status;
        lastDetail = (await res.text().catch(() => "")).slice(0, 320);
        /* Bila kuota/billing habis (402), tidak perlu ulang ke model lain */
        if (res.status === 402) break;
        continue;
      }

      const data = await res.json().catch(() => null);
      const outImage = extractImageFromChoice(data);
      if (outImage) {
        return jsonResp({ ok: true, image: outImage, model, pose: poseKey, style: styleKey });
      }
      lastDetail = "Model tidak mengembalikan gambar.";
    }

    if (lastStatus === 402) {
      return jsonResp(
        {
          error: "Kuota kredit AI bulan ini sedang habis. Coba lagi nanti ya!",
          code: "QUOTA_EXCEEDED",
          detail: lastDetail,
        },
        402
      );
    }
    if (lastStatus === 429) {
      return jsonResp(
        {
          error: "Server AI sedang ramai. Tunggu beberapa detik lalu coba lagi ya!",
          code: "RATE_LIMITED",
        },
        429
      );
    }
    return jsonResp(
      {
        error: "Maaf, AI gagal memproses foto kali ini. Pastikan wajah di foto terlihat jelas lalu coba lagi.",
        code: "UPSTREAM_ERROR",
        status: lastStatus,
        detail: lastDetail,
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
