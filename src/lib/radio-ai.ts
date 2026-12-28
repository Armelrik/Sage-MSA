import "server-only";
import { spawn } from "node:child_process";
import { createWriteStream, existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RADIO_KINDS, RADIO_THEMES, type RadioKind } from "@/lib/radio";

// Analyse des pistes de la webradio avec Groq : nom du fichier, balises ID3,
// premières minutes transcrites (Whisper), puis classement par un modèle de
// langage (type, thème, série, épisode, résumé). Clé : GROQ_API_KEY.

const GROQ = "https://api.groq.com/openai/v1";
const UA = "SageMSA-Radio/1.0";

export const groqConfigured = () => !!process.env.GROQ_API_KEY;
const auth = () => ({ Authorization: `Bearer ${process.env.GROQ_API_KEY}` });

export class RadioAiError extends Error {}

// ── Récupérer la liste des audios d'une source ───────────────────────────────

export type Found = { url: string; title: string };
const AUDIO = /\.(mp3|m4a|aac|ogg|opus|wav)(\?|$)/i;
const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const fromName = (u: string) => decodeURIComponent(u.split("?")[0].split("/").pop() ?? "").replace(AUDIO, "").replace(/[_]+/g, " ").trim();

/** Refuse les adresses internes (le serveur va chercher les fichiers lui-même). */
export function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.username || u.password) return null;
    const h = u.hostname.toLowerCase();
    // Tests locaux uniquement (fichiers servis en https sur localhost).
    if (process.env.RADIO_ALLOW_LOCALHOST === "1" && h === "localhost") return u;
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^[\d.]+$/.test(h) || h.includes(":")) return null;
    return u;
  } catch { return null; }
}

/** Requête suivie de ses redirections, chacune vérifiée (pas d'adresse interne). */
async function get(url: URL, init: RequestInit = {}, ms = 15000) {
  let u = url;
  for (let hop = 0; hop < 5; hop++) {
    const r = await fetch(u, { ...init, redirect: "manual", headers: { "User-Agent": UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(ms) });
    const loc = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (!loc) return r;
    const next = safeUrl(new URL(loc, u).href);
    if (!next) throw new RadioAiError("Redirection refusée.");
    u = next;
  }
  throw new RadioAiError("Trop de redirections.");
}

/**
 * Trouve les fichiers audio d'une source : liste de liens directs, flux
 * podcast (RSS), élément archive.org, ou page web qui liste des MP3.
 */
export async function discover(source: string): Promise<Found[]> {
  const lines = source.split(/\s+/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  if (lines.length > 1 || AUDIO.test(lines[0])) {
    return lines.map((l) => safeUrl(l)).filter((u): u is URL => !!u && AUDIO.test(u.pathname)).map((u) => ({ url: u.href, title: fromName(u.href) }));
  }
  const u = safeUrl(lines[0]);
  if (!u) throw new RadioAiError("Lien invalide : il doit commencer par https://");

  const ia = /(^|\.)archive\.org$/.test(u.hostname) && /^\/details\/([^/]+)/.exec(u.pathname);
  if (ia) {
    const meta = await (await get(new URL(`https://archive.org/metadata/${ia[1]}`))).json() as { files?: { name: string; format?: string; title?: string }[] };
    const files = (meta.files ?? []).filter((f, i, all) => all.findIndex((x) => x.name === f.name) === i);
    const mp3 = files.filter((f) => /\.mp3$/i.test(f.name));
    return (mp3.length ? mp3 : files.filter((f) => /\.m4a$/i.test(f.name)))
      .map((f) => ({ url: `https://archive.org/download/${ia[1]}/${f.name.split("/").map(encodeURIComponent).join("/")}`, title: f.title?.trim() || fromName(f.name) }));
  }

  const r = await get(u);
  const type = r.headers.get("content-type") ?? "";
  if (type.startsWith("audio/")) return [{ url: u.href, title: fromName(u.href) }];
  const text = (await r.text()).slice(0, 3_000_000);
  if (/<rss|<feed/i.test(text.slice(0, 2000))) {
    const out: Found[] = [];
    for (const item of text.split(/<item[\s>]/i).slice(1)) {
      const enc = /<enclosure[^>]+url=["']([^"']+)["']/i.exec(item)?.[1];
      const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(item)?.[1];
      const url = enc && safeUrl(decode(enc));
      if (url) out.push({ url: url.href, title: title ? decode(title) : fromName(url.href) });
    }
    return out;
  }
  const out = new Map<string, Found>();
  for (const m of text.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let abs: URL | null = null;
    try { abs = safeUrl(new URL(decode(m[1]), u).href); } catch { /* lien invalide */ }
    if (!abs || !AUDIO.test(abs.pathname) || out.has(abs.href)) continue;
    const label = decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
    out.set(abs.href, { url: abs.href, title: label && label.length > 3 && !AUDIO.test(label) ? label : fromName(abs.href) });
  }
  return [...out.values()];
}

// ── Balises ID3 (titre, artiste, album, genre) ──────────────────────────────

export type Tags = { title?: string; artist?: string; album?: string; genre?: string };

export function readId3(b: Uint8Array): Tags {
  if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return {};
  const v = b[3];
  const size = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9];
  const end = Math.min(10 + size, b.length);
  const out: Tags = {};
  const want: Record<string, keyof Tags> = { TIT2: "title", TPE1: "artist", TALB: "album", TCON: "genre", TT2: "title", TP1: "artist", TAL: "album", TCO: "genre" };
  let p = 10;
  while (p + (v === 2 ? 6 : 10) <= end) {
    const id = String.fromCharCode(...b.slice(p, p + (v === 2 ? 3 : 4)));
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
    const len = v === 2 ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5]
      : v === 4 ? (b[p + 4] << 21) | (b[p + 5] << 14) | (b[p + 6] << 7) | b[p + 7]
      : (b[p + 4] << 24) | (b[p + 5] << 16) | (b[p + 6] << 8) | b[p + 7];
    const start = p + (v === 2 ? 6 : 10);
    if (len <= 0 || start + len > end) break;
    const key = want[id];
    if (key && !out[key]) {
      const enc = b[start], data = b.slice(start + 1, start + len);
      const txt = enc === 1 || enc === 2 ? new TextDecoder(enc === 2 ? "utf-16be" : "utf-16").decode(data)
        : new TextDecoder(enc === 3 ? "utf-8" : "latin1").decode(data);
      const clean = txt.replace(/\0+$/g, "").replace(/\0/g, " ").trim();
      if (clean) out[key] = clean.slice(0, 200);
    }
    p = start + len;
  }
  return out;
}

// ── Transcription ───────────────────────────────────────────────────────────

/** Transcription Whisper d'un passage audio. */
export async function transcribe(bytes: Uint8Array, mime = "audio/mpeg"): Promise<string> {
  const form = new FormData();
  const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "mp3";
  form.set("file", new Blob([bytes as BlobPart], { type: mime }), `audio.${ext}`);
  return whisper(form);
}
async function whisper(form: FormData) {
  form.set("model", "whisper-large-v3-turbo");
  form.set("response_format", "text");
  form.set("temperature", "0");
  const r = await fetch(`${GROQ}/audio/transcriptions`, { method: "POST", headers: auth(), body: form, signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new RadioAiError(`Transcription impossible (${r.status}).`);
  return (await r.text()).replace(/\s+/g, " ").trim();
}

/** Début, milieu et fin d'une transcription longue : de quoi reconnaître le sujet. */
export function sample(text: string, max = 6000) {
  if (text.length <= max) return text;
  const part = Math.floor(max / 3) - 10;
  const mid = Math.floor(text.length / 2 - part / 2);
  return `${text.slice(0, part)} […] ${text.slice(mid, mid + part)} […] ${text.slice(-part)}`;
}

// ── Classement ───────────────────────────────────────────────────────────────

export type Analysis = {
  title: string; artist: string; kind: RadioKind; theme: string; series: string | null; part: number | null; summary: string; excerpt: string | null;
};

export async function classify(input: { title: string; url: string; tags: Tags; excerpt: string | null; knownSeries: string[]; siblings?: string[] }): Promise<Omit<Analysis, "excerpt">> {
  const prompt = {
    fichier: fromName(input.url), titre_propose: input.title, balises: input.tags,
    extraits_transcrits: input.excerpt ? input.excerpt.slice(0, 6000) : null,
    series_deja_programmees: input.knownSeries.slice(0, 60),
    autres_titres_du_lot_et_de_la_grille: (input.siblings ?? []).slice(0, 80),
  };
  const system = `Tu programmes la webradio d'une église évangélique ivoirienne (Maison de Sagesse et d'Adoration, MSA).
On te donne un fichier audio : son nom, ses balises et parfois des extraits transcrits (début, milieu, fin pour un long enregistrement). Un culte complet mêlant louange et message est une prédication. Réponds en JSON uniquement :
{"title": titre propre et parlant en français : le titre des balises s'il existe (sans extension ni « mp3 ») ; si le nom du fichier n'est pas un vrai titre (ex. « sophos-2025 », « AUD-2024-001 »), compose un titre court à partir du sujet entendu en gardant l'événement nommé (ex. « Sophos 2025 — La sainteté de nos paroles ») ; pour un épisode, le titre de la série suivi du numéro, ex. « La foi qui déplace les montagnes (1) »,
"artist": orateur ou interprète si connu, sinon "",
"kind": un de ${Object.keys(RADIO_KINDS).join(", ")} (chant, musique, adoration = "louange"),
"theme": un de ${RADIO_THEMES.join(" | ")},
"series": nom de la série si le fichier en fait partie, sinon null. Indices : « partie 2 », « épisode », « jour 3 », « suite », un numéro en fin de titre, « nous commençons/poursuivons une série sur… » dans l'extrait (le début d'une série est l'épisode 1), un titre commun avec d'autres titres du lot. Réutilise exactement le nom d'une série déjà programmée quand c'est la même,
"part": numéro dans la série ou null,
"summary": une phrase de présentation pour les auditeurs (25 mots max), sans inventer ce qui n'est pas dans les indices}.
N'invente ni nom d'orateur, ni verset, ni contenu absent des indices.`;
  const r = await fetch(`${GROQ}/chat/completions`, {
    method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, signal: AbortSignal.timeout(40000),
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", temperature: 0.2, response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: JSON.stringify(prompt) }],
    }),
  });
  if (!r.ok) throw new RadioAiError(`Analyse impossible (${r.status}).`);
  const j = await r.json() as { choices: { message: { content: string } }[] };
  let d: Record<string, unknown> = {};
  try { d = JSON.parse(j.choices[0].message.content); } catch { throw new RadioAiError("Réponse de l'analyse illisible."); }
  const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const kind = (s(d.kind, 20) in RADIO_KINDS ? s(d.kind, 20) : "predication") as RadioKind;
  const theme = (RADIO_THEMES as readonly string[]).includes(s(d.theme, 60)) ? s(d.theme, 60) : "Autre";
  const series = s(d.series, 120) || null;
  const part = Number.isInteger(d.part) && (d.part as number) >= 1 && (d.part as number) <= 999 ? d.part as number : null;
  return { title: s(d.title, 200) || input.title, artist: s(d.artist, 120), kind, theme, series, part: series ? part : null, summary: s(d.summary, 600) };
}

export type LocalAudio = { size: number; mime: string; read: (start: number, end: number) => Promise<Uint8Array> };

// ── Extraits par ffmpeg (tout format, même un M4A dont l'index est à la fin) ──
// Le compte Groq gratuit transcrit au plus 30 min d'audio par heure : on n'envoie
// que deux courts passages (début et milieu), ~3 min par piste.

function ffmpegPath(): string | null {
  for (const p of [process.env.FFMPEG_PATH, join(process.cwd(), "node_modules/ffmpeg-static/ffmpeg")]) if (p && existsSync(p)) return p;
  return null;
}

function cut(bin: string, input: string, at: number, len: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const args = ["-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,https,tls,tcp,crypto",
      "-ss", String(Math.floor(at)), "-t", String(len), "-i", input, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", "-f", "mp3", "pipe:1"];
    const p = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    const out: Buffer[] = [];
    const timer = setTimeout(() => p.kill("SIGKILL"), 40000);
    p.stdout.on("data", (d: Buffer) => out.push(d));
    p.on("error", reject);
    p.on("close", (code) => { clearTimeout(timer); const b = Buffer.concat(out); return code === 0 && b.length > 2000 ? resolve(new Uint8Array(b)) : reject(new Error("ffmpeg")); });
  });
}

/** Moments à écouter : le début (après l'accueil) et le milieu. */
export function samplePoints(duration: number): { at: number; len: number }[] {
  if (duration <= 240) return [{ at: 0, len: Math.min(duration, 180) }];
  return [{ at: Math.min(duration * 0.12, 600), len: 90 }, { at: duration * 0.55, len: 90 }];
}

async function excerpts(input: string, duration: number): Promise<string | null> {
  const bin = ffmpegPath();
  if (!bin) return null;
  const texts: string[] = [];
  for (const p of samplePoints(duration)) {
    const audio = await cut(bin, input, p.at, p.len).catch(() => null);
    if (audio) texts.push(await transcribe(audio).catch(() => ""));
  }
  const t = texts.filter(Boolean).join(" […] ");
  return t || null;
}

/** Copie temporaire d'un fichier stocké dans Neon, pour ffmpeg. */
async function toTemp(local: LocalAudio): Promise<{ path: string; done: () => Promise<void> }> {
  const dir = await mkdtemp(join(tmpdir(), "radio-"));
  const path = join(dir, "audio");
  const out = createWriteStream(path);
  const step = 3 * 1024 * 1024;
  for (let a = 0; a < local.size; a += step) {
    const chunk = await local.read(a, Math.min(local.size, a + step) - 1);
    if (!out.write(chunk)) await new Promise((r) => out.once("drain", r));
  }
  await new Promise<void>((r, j) => out.end((e?: Error | null) => (e ? j(e) : r())));
  return { path, done: () => rm(dir, { recursive: true, force: true }) };
}

/**
 * Analyse complète : balises, passages transcrits par Whisper, puis classement
 * (type, thème, série, épisode, résumé) par le modèle de langage.
 */
export async function analyze(url: string, title: string, knownSeries: string[], siblings: string[] = [], local?: LocalAudio, duration = 0): Promise<Analysis> {
  if (!groqConfigured()) throw new RadioAiError("Groq n'est pas configuré (clé GROQ_API_KEY manquante sur Vercel).");
  let tags: Tags = {}, text: string | null = null;
  if (local) {
    tags = readId3(await local.read(0, Math.min(local.size, 256 * 1024) - 1));
    const tmp = await toTemp(local).catch(() => null);
    if (tmp) { try { text = await excerpts(tmp.path, duration); } finally { await tmp.done(); } }
  } else {
    const u = safeUrl(url);
    if (!u) throw new RadioAiError("Lien audio invalide.");
    const r = await get(u, { headers: { Range: "bytes=0-262143" } }).catch(() => null);
    if (!r || (!r.ok && r.status !== 206)) throw new RadioAiError(`Fichier inaccessible${r ? ` (${r.status})` : ""}.`);
    tags = readId3(new Uint8Array(await r.arrayBuffer()).slice(0, 262144));
    text = await excerpts(r.url || u.href, duration);
  }
  const excerpt = text ? sample(text) : null;
  const c = await classify({ title: tags.title || title, url, tags, excerpt, knownSeries, siblings: siblings.filter((s) => s !== title) });
  return { ...c, excerpt };
}
