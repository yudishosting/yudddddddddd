const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const UPLOADS_DIR = path.join(ROOT_DIR, "uploads");
const CONFIG_PATH = path.join(DATA_DIR, "site-config.json");
const BLOB_CONFIG_KEY = "site-config.json";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "janeta";
const TOKEN_SECRET =
  process.env.ADMIN_SECRET ||
  crypto.createHash("sha256").update(`untuk-jane:${ADMIN_PASSWORD}`).digest("hex");
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 15 * 1024 * 1024;

const DEFAULT_CONFIG = {
  "title": "Benta",
  "subtitle": "Buat cowokku yang jauh di sana, tapi paling sering aku pikirin.",
  "paragraphs": [
    "Hai, kamu.",
    "Halaman ini sengaja aku bikin buat kamu, biar ada tempat yang bisa kamu buka kapan aja pas lagi kangen atau capek.",
    "Makasih udah berusaha, udah sabar, dan tetap ada walau kita belum bisa sering ketemu."
  ],
  "signatureLabel": "Dari aku,",
  "signatureName": "Jane",
  "style": "classic",
  "theme": "light",
  "mainPhoto": "assets/kosong.svg",
  "galleryPhotos": [
    "assets/kosong.svg",
    "assets/kosong.svg"
  ],
  "musicUrl": "assets/music.mp3",
  "musicEnabled": true,
  "musicLoop": true,
  "effect": "stars",
  "musicBackground": true,
  "likes": [
    "Caramu tetap ngabarin walau lagi sibuk.",
    "Sabarmu ngadepin aku.",
    "Niatmu bikin hal kecil buat aku."
  ],
  "quote": "Jauh, tapi tetap kamu yang aku cari tiap ada cerita.",
  "wishes": [
    "Bisa cepat ketemu, nggak cuma lewat layar.",
    "Kamu selalu sehat dan lancar urusannya.",
    "Tetap saling kabarin, walau lagi jauh."
  ],
  "closing": "Jaga diri baik-baik di sana.",
  "wishlistTitle": "Raung",
  "wishlistText": "Ketemu dulu, terus kita berangkat. Aku ikut, kamu jangan jalan duluan.",
  "openWhen": [
    "Kalau lagi capek. | Istirahat dulu, nggak usah sok kuat. Aku dengerin kalau mau cerita.",
    "Kalau lagi kangen. | Bilang aja. Aku juga kok.",
    "Kalau lagi ragu. | Kamu udah sejauh ini. Pelan-pelan, pasti bisa."
  ],
  "startDate": ""
};

const IMAGE_MIME_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};

const AUDIO_MIME_EXT = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm"
};

function getStorageMode() {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return "vercel-blob";
  if (process.env.VERCEL) return "vercel-readonly";
  return "local";
}

const VALID_STYLES = ["classic", "warm", "sage", "dusk", "midnight"];

const VALID_EFFECTS = ["none", "stars", "shooting", "bubble", "glow", "petals", "kupu"];

function normalizeConfig(parsed) {
  const safe = parsed && typeof parsed === "object" ? { ...parsed } : {};
  // Data dari versi lama: pakai default baru sekali saja
  if (typeof safe.musicBackground !== "boolean") {
    safe.style = "dusk";
    safe.theme = "light";
    safe.musicLoop = true;
    if (!["glow", "petals", "stars"].includes(safe.effect)) safe.effect = "stars";
  }
  return {
    title: typeof safe.title === "string" && safe.title.trim() ? safe.title.trim() : DEFAULT_CONFIG.title,
    subtitle: typeof safe.subtitle === "string" ? safe.subtitle.trim() : DEFAULT_CONFIG.subtitle,
    paragraphs:
      Array.isArray(safe.paragraphs) && safe.paragraphs.length > 0
        ? safe.paragraphs.map((p) => String(p).trim()).filter(Boolean)
        : DEFAULT_CONFIG.paragraphs,
    signatureLabel:
      typeof safe.signatureLabel === "string" ? safe.signatureLabel.trim() : DEFAULT_CONFIG.signatureLabel,
    signatureName:
      typeof safe.signatureName === "string" && safe.signatureName.trim()
        ? safe.signatureName.trim()
        : DEFAULT_CONFIG.signatureName,
    likes: Array.isArray(safe.likes) ? safe.likes.map((v) => String(v).trim()).filter(Boolean) : DEFAULT_CONFIG.likes,
    effect: VALID_EFFECTS.includes(safe.effect) ? safe.effect : "stars",
    photoCaption: typeof safe.photoCaption === "string" ? safe.photoCaption.trim() : DEFAULT_CONFIG.photoCaption,
    wishlistTitle: typeof safe.wishlistTitle === "string" ? safe.wishlistTitle.trim() : DEFAULT_CONFIG.wishlistTitle,
    wishlistText: typeof safe.wishlistText === "string" ? safe.wishlistText.trim() : DEFAULT_CONFIG.wishlistText,
    openWhen: Array.isArray(safe.openWhen) ? safe.openWhen.map((v) => String(v).trim()).filter(Boolean) : DEFAULT_CONFIG.openWhen,
    musicBackground: typeof safe.musicBackground === "boolean" ? safe.musicBackground : DEFAULT_CONFIG.musicBackground,
    quote: typeof safe.quote === "string" ? safe.quote.trim() : DEFAULT_CONFIG.quote,
    startDate: typeof safe.startDate === "string" ? safe.startDate : "",
    wishes: Array.isArray(safe.wishes) ? safe.wishes.map((v) => String(v).trim()).filter(Boolean) : DEFAULT_CONFIG.wishes,
    closing: typeof safe.closing === "string" ? safe.closing.trim() : DEFAULT_CONFIG.closing,
    style: VALID_STYLES.includes(safe.style) ? safe.style : DEFAULT_CONFIG.style,
    theme: ["auto", "light", "dark"].includes(safe.theme) ? safe.theme : DEFAULT_CONFIG.theme,
    mainPhoto:
      typeof safe.mainPhoto === "string" && safe.mainPhoto.trim()
        ? safe.mainPhoto.trim()
        : DEFAULT_CONFIG.mainPhoto,
    galleryPhotos: Array.isArray(safe.galleryPhotos)
      ? safe.galleryPhotos.map((item) => String(item).trim()).filter(Boolean)
      : DEFAULT_CONFIG.galleryPhotos,
    musicUrl: typeof safe.musicUrl === "string" ? safe.musicUrl.trim() : DEFAULT_CONFIG.musicUrl,
    musicEnabled: typeof safe.musicEnabled === "boolean" ? safe.musicEnabled : DEFAULT_CONFIG.musicEnabled,
    musicLoop: typeof safe.musicLoop === "boolean" ? safe.musicLoop : DEFAULT_CONFIG.musicLoop
  };
}

function ensureLocalDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readLocalConfig() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      return { ...DEFAULT_CONFIG };
    }
    const raw = fs.readFileSync(CONFIG_PATH, "utf8");
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

async function readSiteConfig() {
  const mode = getStorageMode();
  if (mode === "vercel-blob") {
    try {
      const { list } = require("@vercel/blob");
      const { blobs } = await list({ prefix: BLOB_CONFIG_KEY, limit: 1 });
      if (blobs && blobs.length > 0) {
        const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          return normalizeConfig(await res.json());
        }
      }
    } catch {
      // Fallback ke file konfigurasi bawaan
    }
  }
  return readLocalConfig();
}

async function writeSiteConfig(nextConfig) {
  const normalized = normalizeConfig(nextConfig);
  const mode = getStorageMode();

  if (mode === "vercel-blob") {
    const { put } = require("@vercel/blob");
    await put(BLOB_CONFIG_KEY, JSON.stringify(normalized, null, 2) + "\n", {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60
    });
    return normalized;
  }

  if (mode === "vercel-readonly") {
    const err = new Error(
      "Storage Vercel belum terhubung. Aktifkan Vercel Blob (Storage -> Blob) atau unduh site-config.json untuk update manual."
    );
    err.statusCode = 503;
    throw err;
  }

  ensureLocalDirectories();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(normalized, null, 2) + "\n", "utf8");
  return normalized;
}

async function storeUploadedBuffer(buffer, ext, contentType, prefix) {
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  const mode = getStorageMode();

  if (mode === "vercel-blob") {
    const { put } = require("@vercel/blob");
    const blob = await put(`uploads/${filename}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false
    });
    return blob.url;
  }

  if (mode === "vercel-readonly") {
    const err = new Error(
      "Upload di Vercel butuh Vercel Blob. Buka Dashboard Vercel -> Storage -> Create Blob Store."
    );
    err.statusCode = 503;
    throw err;
  }

  ensureLocalDirectories();
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `uploads/${filename}`;
}

function createSignedToken() {
  const exp = String(Date.now() + TOKEN_TTL_MS);
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(exp).digest("hex");
  return `${exp}.${sig}`;
}

function isAuthorized(req) {
  const token = req.headers["x-admin-token"];
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [expStr, sigHex] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const expectedHex = crypto.createHmac("sha256", TOKEN_SECRET).update(expStr).digest("hex");
  const actualBuf = Buffer.from(sigHex, "utf8");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    return Promise.resolve(Buffer.from(req.body, "utf8"));
  }
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(Buffer.from(JSON.stringify(req.body), "utf8"));
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("Ukuran file terlalu besar (maksimal 15MB)."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", (err) => reject(err));
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const raw = (await readRawBody(req)).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Format JSON tidak valid.");
  }
}

function parseMimeUpload(contentTypeHeader, buffer) {
  const mime = String(contentTypeHeader || "").split(";")[0].trim().toLowerCase();
  if (IMAGE_MIME_EXT[mime]) {
    return { kind: "foto", ext: IMAGE_MIME_EXT[mime], mime, buffer };
  }
  if (AUDIO_MIME_EXT[mime]) {
    return { kind: "lagu", ext: AUDIO_MIME_EXT[mime], mime, buffer };
  }
  return null;
}

function parseDataUrlUpload(dataUrl) {
  const match = /^data:((?:image|audio)\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");
  return parseMimeUpload(mime, buffer);
}

async function handleChunk(req) {
  const id = String(req.headers["x-upload-id"]);
  const index = Number(req.headers["x-chunk-index"]);
  const total = Number(req.headers["x-chunk-total"]);
  if (!/^[a-z0-9]{8,32}$/.test(id) || ![2, 3].includes(total) || !Number.isInteger(index) || index < 0 || index >= total) {
    throw new Error("Potongan file tidak valid.");
  }
  const { put, list, del } = require("@vercel/blob");
  const chunk = await readRawBody(req);
  if (chunk.length > 3 * 1024 * 1024) throw new Error("Potongan file terlalu besar.");

  if (index < total - 1) {
    await put(`tmp/${id}-${index}`, chunk, {
      access: "public",
      contentType: "application/octet-stream",
      addRandomSuffix: false,
      allowOverwrite: true
    });
    return { ok: true };
  }

  const { blobs } = await list({ prefix: `tmp/${id}-` });
  if (blobs.length !== total - 1) throw new Error("Upload tidak lengkap, coba lagi.");
  blobs.sort((x, y) => x.pathname.localeCompare(y.pathname));
  const parts = [];
  for (const blob of blobs) {
    const part = await fetch(blob.url, { cache: "no-store" });
    if (!part.ok) throw new Error("Gagal menggabungkan file, coba lagi.");
    parts.push(Buffer.from(await part.arrayBuffer()));
  }
  const parsed = parseMimeUpload(req.headers["x-file-type"], Buffer.concat([...parts, chunk]));
  await del(blobs.map((b) => b.url));
  if (!parsed || parsed.kind !== "lagu") throw new Error("Format audio tidak didukung.");
  if (parsed.buffer.length > 8 * 1024 * 1024) throw new Error("Lagu maksimal 8 MB.");
  return { path: await storeUploadedBuffer(parsed.buffer, parsed.ext, parsed.mime, parsed.kind) };
}

async function handler(req, res) {
  const parsedUrl = new URL(req.url || "/", "http://localhost");
  const pathname = parsedUrl.pathname;

  if (req.method === "GET" && pathname === "/api/boot") {
    const config = await readSiteConfig();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(`window.__CFG = ${JSON.stringify(config)};`);
    return;
  }

  if (req.method === "GET" && pathname === "/api/content") {
    const config = await readSiteConfig();
    return sendJson(res, 200, config);
  }

  if (req.method === "GET" && pathname === "/api/session") {
    return sendJson(res, 200, {
      authenticated: isAuthorized(req),
      storageMode: getStorageMode()
    });
  }

  if (req.method === "POST" && pathname === "/api/login") {
    try {
      const body = await readJsonBody(req);
      const password = typeof body.password === "string" ? body.password : "";
      if (password !== ADMIN_PASSWORD) {
        return sendJson(res, 401, { error: "Password salah." });
      }
      return sendJson(res, 200, {
        token: createSignedToken(),
        storageMode: getStorageMode()
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (req.method === "POST" && pathname === "/api/logout") {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/upload") {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: "Sesi admin tidak valid." });
    }

    try {
      // Lagu besar dikirim per potongan karena Vercel membatasi ukuran sekali kirim
      if (req.headers["x-upload-id"]) {
        return sendJson(res, 200, await handleChunk(req));
      }

      const contentType = String(req.headers["content-type"] || "").toLowerCase();
      let parsed = null;

      if (contentType.includes("application/json")) {
        const body = await readJsonBody(req);
        parsed = parseDataUrlUpload(typeof body.dataUrl === "string" ? body.dataUrl : "");
      } else {
        const rawBuf = await readRawBody(req);
        parsed = parseMimeUpload(contentType, rawBuf);
      }

      if (!parsed || !parsed.buffer || !parsed.buffer.length) {
        return sendJson(res, 400, {
          error: "Format file tidak didukung. Gunakan gambar (JPG/PNG/WEBP/GIF) atau audio (MP3/M4A/OGG/WAV)."
        });
      }

      const savedPath = await storeUploadedBuffer(parsed.buffer, parsed.ext, parsed.mime, parsed.kind);
      return sendJson(res, 200, { path: savedPath });
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { error: err.message });
    }
  }

  if (req.method === "PUT" && pathname === "/api/content") {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: "Sesi admin tidak valid." });
    }

    try {
      const body = await readJsonBody(req);
      const current = await readSiteConfig();

      const updated = await writeSiteConfig({
        ...current,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 60) : current.title,
        subtitle: typeof body.subtitle === "string" ? body.subtitle.trim().slice(0, 240) : current.subtitle,
        paragraphs: Array.isArray(body.paragraphs)
          ? body.paragraphs.map((p) => String(p).trim()).filter(Boolean)
          : current.paragraphs,
        signatureLabel:
          typeof body.signatureLabel === "string" ? body.signatureLabel.trim().slice(0, 60) : current.signatureLabel,
        signatureName:
          typeof body.signatureName === "string" && body.signatureName.trim()
            ? body.signatureName.trim().slice(0, 60)
            : current.signatureName,
        likes: Array.isArray(body.likes) ? body.likes.map((v) => String(v).trim().slice(0, 200)).filter(Boolean).slice(0, 12) : current.likes,
        effect: VALID_EFFECTS.includes(body.effect) ? body.effect : current.effect,
        quote: typeof body.quote === "string" ? body.quote.trim().slice(0, 240) : current.quote,
        startDate: typeof body.startDate === "string" ? body.startDate.slice(0, 10) : current.startDate,
        wishes: Array.isArray(body.wishes) ? body.wishes.map((v) => String(v).trim().slice(0, 200)).filter(Boolean).slice(0, 12) : current.wishes,
        closing: typeof body.closing === "string" ? body.closing.trim().slice(0, 240) : current.closing,
        photoCaption: typeof body.photoCaption === "string" ? body.photoCaption.trim().slice(0, 60) : current.photoCaption,
        wishlistTitle: typeof body.wishlistTitle === "string" ? body.wishlistTitle.trim().slice(0, 40) : current.wishlistTitle,
        wishlistText: typeof body.wishlistText === "string" ? body.wishlistText.trim().slice(0, 240) : current.wishlistText,
        openWhen: Array.isArray(body.openWhen) ? body.openWhen.map((v) => String(v).trim().slice(0, 500)).filter(Boolean).slice(0, 12) : current.openWhen,
        musicBackground: typeof body.musicBackground === "boolean" ? body.musicBackground : current.musicBackground,
        style: VALID_STYLES.includes(body.style) ? body.style : current.style,
        theme: ["auto", "light", "dark"].includes(body.theme) ? body.theme : current.theme,
        mainPhoto:
          typeof body.mainPhoto === "string" && body.mainPhoto.trim() ? body.mainPhoto.trim() : current.mainPhoto,
        galleryPhotos: Array.isArray(body.galleryPhotos)
          ? body.galleryPhotos.map((src) => String(src).trim()).filter(Boolean)
          : current.galleryPhotos,
        musicUrl: typeof body.musicUrl === "string" ? body.musicUrl.trim() : current.musicUrl,
        musicEnabled: typeof body.musicEnabled === "boolean" ? body.musicEnabled : current.musicEnabled,
        musicLoop: typeof body.musicLoop === "boolean" ? body.musicLoop : current.musicLoop
      });

      return sendJson(res, 200, updated);
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { error: err.message });
    }
  }

  return sendJson(res, 404, { error: "Endpoint tidak ditemukan." });
}

module.exports = handler;
