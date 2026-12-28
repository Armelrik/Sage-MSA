// Webradio : calcul de ce qui passe à l'antenne. La grille tourne en boucle depuis
// « epoch » ; tout le monde entend donc la même piste au même moment.

export type RadioKind = "predication" | "louange" | "enseignement" | "priere" | "temoignage" | "annonce";
export const RADIO_KINDS: Record<RadioKind, string> = {
  predication: "Prédication", louange: "Louange", enseignement: "Enseignement",
  priere: "Prière", temoignage: "Témoignage", annonce: "Annonce",
};

type Slot = { id: string; duration: number };

const total = (t: Slot[]) => t.reduce((n, x) => n + x.duration, 0);
const before = (t: Slot[], i: number) => total(t.slice(0, i));

/** Piste en cours : index, position (s) dans la piste, heure de début (ms). */
export function onAir(tracks: Slot[], epochMs: number, nowMs: number) {
  const len = total(tracks);
  if (!tracks.length || len <= 0) return null;
  const loop = (((nowMs - epochMs) / 1000) % len + len) % len;
  let acc = 0;
  for (let i = 0; i < tracks.length; i++) {
    if (loop < acc + tracks[i].duration) {
      const offset = loop - acc;
      return { index: i, offset, startsAt: nowMs - offset * 1000 };
    }
    acc += tracks[i].duration;
  }
  return { index: 0, offset: 0, startsAt: nowMs };
}

/** Les n pistes suivantes, avec leur heure de début (ms). */
export function upcoming<T extends Slot>(tracks: T[], epochMs: number, nowMs: number, n: number) {
  const cur = onAir(tracks, epochMs, nowMs);
  if (!cur) return [];
  const out: { track: T; startsAt: number }[] = [];
  let at = cur.startsAt + tracks[cur.index].duration * 1000;
  for (let k = 1; k <= n; k++) {
    const t = tracks[(cur.index + k) % tracks.length];
    out.push({ track: t, startsAt: at });
    at += t.duration * 1000;
  }
  return out;
}

/**
 * Nouvelle heure de début après une modification de la grille : la piste en
 * cours continue sans coupure si elle est toujours programmée ; sinon la
 * suivante encore présente démarre maintenant.
 */
export function reanchor(prev: Slot[], next: Slot[], epochMs: number, nowMs: number): number {
  if (!next.length) return nowMs;
  const cur = onAir(prev, epochMs, nowMs);
  if (!cur) return nowMs;
  const j = next.findIndex((t) => t.id === prev[cur.index].id);
  if (j >= 0) return nowMs - (before(next, j) + cur.offset) * 1000;
  for (let k = 1; k < prev.length; k++) {
    const id = prev[(cur.index + k) % prev.length].id;
    const i = next.findIndex((t) => t.id === id);
    if (i >= 0) return nowMs - before(next, i) * 1000;
  }
  return nowMs;
}

export const fmtDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};

/** « 1:23:45 », « 45:00 » ou un nombre de secondes. */
export function parseDuration(v: string): number | null {
  const p = v.trim().split(":").map((x) => x.trim());
  if (!p.length || p.length > 3 || p.some((x) => !/^\d+(\.\d+)?$/.test(x))) return null;
  return Math.round(p.reduce((n, x) => n * 60 + Number(x), 0));
}
export const toClock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};
