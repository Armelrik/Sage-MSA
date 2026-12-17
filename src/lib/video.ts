// Gestion des sources vidéo et des minutages (§5.4).

export function parseTimecode(input: string): number | null {
  const parts = input.trim().split(":").map((p) => p.trim());
  if (!parts.length || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  return parts.map(Number).reduce((acc, n) => acc * 60 + n, 0);
}

export function formatTimecode(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function clipDuration(start: number, end?: number): string | null {
  return end !== undefined && end > start ? formatTimecode(end - start) : null;
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    if (u.hostname.endsWith("youtube.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/);
      if (m) return m[1];
    }
  } catch {
    /* URL invalide */
  }
  return null;
}

export type Platform = "youtube" | "facebook" | "hosted" | "autre";

export function detectPlatform(url: string): Platform {
  if (youtubeId(url)) return "youtube";
  try {
    const host = new URL(url).hostname;
    if (host.endsWith("facebook.com") || host === "fb.watch") return "facebook";
  } catch {
    return "autre";
  }
  return "autre";
}

/** URL d'intégration respectant le minutage quand la plateforme le permet. */
export function embedUrl(url: string, start = 0, end?: number): string | null {
  const id = youtubeId(url);
  if (id && /^[\w-]{11}$/.test(id)) {
    const p = new URLSearchParams({ start: String(Math.floor(start)), rel: "0", modestbranding: "1" });
    if (end) p.set("end", String(Math.floor(end)));
    return `https://www.youtube-nocookie.com/embed/${id}?${p}`;
  }
  if (detectPlatform(url) === "facebook") {
    // Facebook ne permet pas de borner la fin ; le début est indiqué à l'utilisateur.
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
  }
  return null;
}

/** Lien externe ouvrant la vidéo au bon minutage. */
export function watchUrl(url: string, start = 0): string {
  const id = youtubeId(url);
  if (id) return `https://www.youtube.com/watch?v=${id}${start ? `&t=${Math.floor(start)}s` : ""}`;
  return url;
}
