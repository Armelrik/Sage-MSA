// Dates en français, heure d'Abidjan (GMT).
const TZ = "Africa/Abidjan";

export function formatDate(iso?: string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...opts }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export const formatTime = (iso: string) => formatDate(iso, { hour: "2-digit", minute: "2-digit" });

export function timecode(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export function clipDuration(c: { isFullVideo: boolean; fullDuration: string | null; startSeconds: number; endSeconds: number | null }) {
  if (c.isFullVideo) return c.fullDuration ?? "";
  return c.endSeconds != null ? timecode(c.endSeconds - c.startSeconds) : "";
}

/** Lien interne du site (/temoignages/x) → route de l'application. */
export function appRoute(href: string): string | null {
  const m = href.match(/^\/(temoignages|extraits|programmes|news|bibliotheque)\/([\w-]+)/);
  if (m) return ({ temoignages: "/temoignage/", extraits: "/video/", programmes: "/programme/", news: "/article/", bibliotheque: "/livre/" } as const)[m[1] as "news"] + m[2];
  const prayer = href.match(/^\/priere\/([0-9a-f-]{36})/);
  if (prayer) return `/priere/${prayer[1]}`;
  if (href.startsWith("/priere")) return "/priere";
  const lesson = href.match(/^\/lecons\/([0-9a-f-]{36})/);
  if (lesson) return `/lecons/${lesson[1]}`;
  if (href.startsWith("/lecons")) return "/lecons";
  if (href.startsWith("/ecouter")) return "/videos";
  if (href.startsWith("/dons")) return "/dons";
  if (href.startsWith("/direct")) return "/direct";
  if (href.startsWith("/bibliotheque")) return "/sophos";
  if (href.startsWith("/bdm")) return "/bdm";
  if (href.startsWith("/meditation")) return "/meditation";
  if (href.startsWith("/mon-espace")) return "/plus";
  if (href.startsWith("/notifications")) return "/notifications";
  return null;
}
