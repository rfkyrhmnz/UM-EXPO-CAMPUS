/* server/server.js — backend tanpa dependensi (Node 22.13+): API + static file server + SQLite.
   Jalankan: ADMIN_PASSWORD=rahasia node server/server.js   (PowerShell: $env:ADMIN_PASSWORD="rahasia"; node server/server.js) */
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const db = new DatabaseSync(path.join(__dirname, "data.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, ts TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, params TEXT, sid TEXT);
  CREATE TABLE IF NOT EXISTS quiz_results (id INTEGER PRIMARY KEY, ts TEXT DEFAULT CURRENT_TIMESTAMP, top TEXT, dims TEXT);
  CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, ts TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, school TEXT, grade TEXT, contact TEXT);
  CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, value TEXT, updated TEXT DEFAULT CURRENT_TIMESTAMP);
`);

const ALLOWED_CONTENT = ["STATS", "FAQ", "SCHOLARSHIPS", "CAMPUS", "SITE", "ADMISSION", "UKT"];
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const PUBLIC = ["index.html", "player.html", "css", "js", "data", "admin", "assets", "img"];

/* ---------- util ---------- */
const hits = new Map(); // rate limit sederhana per IP: 60 request/menit
function limited(ip) {
  const now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 60000);
  h.push(now); hits.set(ip, h); return h.length > 60;
}
function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Cache-Control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 100000) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || "{}")); } catch (e) { reject(e); } });
  });
}
function isAdmin(req) {
  if (!ADMIN_PASSWORD) return false;
  const tok = (req.headers.authorization || "").replace(/^Bearer /, "");
  const a = crypto.createHash("sha256").update(tok).digest(), b = crypto.createHash("sha256").update(ADMIN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}
const clip = (v, n) => String(v ?? "").slice(0, n);
const csvCell = (v) => { v = String(v ?? ""); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };

/* ---------- API ---------- */
async function api(req, res, url) {
  const m = req.method, p = url.pathname;
  if (m === "POST" && p === "/api/events") {
    const b = await readJson(req);
    db.prepare("INSERT INTO events (name, params, sid) VALUES (?,?,?)").run(clip(b.name, 60), clip(JSON.stringify(b.params || {}), 1000), clip(b.sid, 40));
    return send(res, 200, { ok: true });
  }
  if (m === "POST" && p === "/api/quiz-results") {
    const b = await readJson(req);
    db.prepare("INSERT INTO quiz_results (top, dims) VALUES (?,?)").run(clip(JSON.stringify(b.top || []), 1000), clip(JSON.stringify(b.dims || []), 100));
    return send(res, 200, { ok: true });
  }
  if (m === "POST" && p === "/api/leads") {
    const b = await readJson(req);
    if (!b.consent || !clip(b.name, 100).trim() || !clip(b.contact, 100).trim()) return send(res, 400, { error: "Data tidak lengkap" });
    db.prepare("INSERT INTO leads (name, school, grade, contact) VALUES (?,?,?,?)").run(clip(b.name, 100), clip(b.school, 120), clip(b.grade, 10), clip(b.contact, 100));
    return send(res, 200, { ok: true });
  }
  if (m === "GET" && p === "/api/content") {
    const out = {}; for (const r of db.prepare("SELECT key, value FROM content").all()) out[r.key] = JSON.parse(r.value);
    return send(res, 200, out);
  }
  /* ---- admin ---- */
  if (p.startsWith("/api/admin/")) {
    if (!isAdmin(req)) return send(res, 401, { error: "Tidak berwenang (atau ADMIN_PASSWORD belum diset)" });
    if (m === "GET" && p === "/api/admin/stats") {
      const q = (s) => db.prepare(s).all();
      return send(res, 200, {
        events: q("SELECT name, COUNT(*) AS n FROM events GROUP BY name ORDER BY n DESC"),
        visitors: q("SELECT COUNT(DISTINCT sid) AS n FROM events")[0].n,
        quizResults: q("SELECT COUNT(*) AS n FROM quiz_results")[0].n,
        leads: q("SELECT COUNT(*) AS n FROM leads")[0].n,
        topProdi: (() => { const c = {}; for (const r of q("SELECT top FROM quiz_results")) { const t = JSON.parse(r.top)[0]; if (t) c[t.prodi] = (c[t.prodi] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 10); })(),
      });
    }
    if (m === "GET" && p === "/api/admin/leads.csv") {
      const rows = db.prepare("SELECT ts, name, school, grade, contact FROM leads ORDER BY id DESC").all();
      const csv = "waktu,nama,sekolah,kelas,kontak\n" + rows.map((r) => [r.ts, r.name, r.school, r.grade, r.contact].map(csvCell).join(",")).join("\n");
      return send(res, 200, csv, "text/csv; charset=utf-8");
    }
    if (m === "GET" && p === "/api/admin/content") {
      const out = {}; for (const r of db.prepare("SELECT key, value FROM content").all()) out[r.key] = JSON.parse(r.value);
      return send(res, 200, out);
    }
    if (m === "PUT" && p.startsWith("/api/admin/content/")) {
      const key = p.split("/").pop();
      if (!ALLOWED_CONTENT.includes(key)) return send(res, 400, { error: "Key tidak dikenal" });
      const b = await readJson(req);
      db.prepare("INSERT INTO content (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=CURRENT_TIMESTAMP").run(key, JSON.stringify(b.value));
      return send(res, 200, { ok: true });
    }
    if (m === "DELETE" && p.startsWith("/api/admin/content/")) {
      db.prepare("DELETE FROM content WHERE key=?").run(p.split("/").pop());
      return send(res, 200, { ok: true });
    }
  }
  return send(res, 404, { error: "Not found" });
}

/* ---------- static ---------- */
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  if (rel === "/") rel = "/index.html";
  const full = path.normalize(path.join(ROOT, rel));
  const top = path.relative(ROOT, full).split(path.sep)[0];
  if (!full.startsWith(ROOT) || !PUBLIC.includes(top) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) return send(res, 404, "Not found", "text/plain");
  const ext = path.extname(full).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const cc = /\.(png|jpe?g|webp|svg|ico|m4a|mp3|ogg|wav)$/.test(ext) ? "public, max-age=3600" : "no-cache";
  const stat = fs.statSync(full);
  const range = req.headers.range;
  if (range && /^bytes=\d*-\d*$/.test(range)) {
    const [s, e] = range.replace(/^bytes=/, "").split("-");
    const start = s ? Math.min(parseInt(s, 10), stat.size - 1) : 0;
    const end = e ? Math.min(parseInt(e, 10), stat.size - 1) : stat.size - 1;
    if (start > end) { res.writeHead(416, { "Content-Range": `bytes */${stat.size}` }); return res.end(); }
    res.writeHead(206, {
      "Content-Type": type, "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Content-Length": end - start + 1,
      "X-Content-Type-Options": "nosniff", "Cache-Control": cc,
    });
    return fs.createReadStream(full, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": stat.size, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Cache-Control": cc });
  fs.createReadStream(full).pipe(res);
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    if (url.pathname.startsWith("/api/")) {
      if (limited(req.socket.remoteAddress)) return send(res, 429, { error: "Terlalu banyak permintaan" });
      return await api(req, res, url);
    }
    serveStatic(req, res, url);
  } catch (e) { send(res, 400, { error: "Bad request" }); }
}).listen(PORT, () => console.log(`UM Expo jalan di http://localhost:${PORT}  (admin: /admin/ ${ADMIN_PASSWORD ? "aktif" : "NONAKTIF — set ADMIN_PASSWORD"})`));
