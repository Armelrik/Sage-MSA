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

// ── Programmation automatique ────────────────────────────────────────────────

export const RADIO_THEMES = [
  "Foi", "Prière", "Guérison et délivrance", "Saint-Esprit", "Sagesse", "Salut et grâce", "Sainteté",
  "Combat spirituel", "Prophétie", "Famille et couple", "Travail et prospérité", "Espérance", "Église et service",
  "Adoration", "Louange et célébration", "Autre",
] as const;
export type ProgramMode = "manuel" | "theme" | "serie";
export const PROGRAM_MODES: Record<ProgramMode, string> = {
  manuel: "Manuel (ordre choisi à la main)",
  theme: "Par thème : les messages d'un même thème se suivent",
  serie: "Par série : chaque série passe en entier, dans l'ordre des épisodes",
};

export type Programmable = { id: string; title: string; kind: RadioKind; theme: string | null; series: string | null; part: number | null; active: boolean };

const norm = (s: string | null) => (s ?? "").trim().toLowerCase();
const byTitle = (a: Programmable, b: Programmable) => a.title.localeCompare(b.title, "fr", { numeric: true });

/**
 * Ordre de diffusion : les messages (prédications, enseignements…) sont
 * regroupés par série (épisodes dans l'ordre) puis par thème ou par série selon
 * le mode ; la louange et les annonces sont réparties entre les messages.
 * Les pistes inactives gardent leur place en fin de liste.
 */
export function smartOrder<T extends Programmable>(tracks: T[], mode: Exclude<ProgramMode, "manuel">): T[] {
  const live = tracks.filter((t) => t.active);
  const music = live.filter((t) => t.kind === "louange").sort(byTitle);
  const ads = live.filter((t) => t.kind === "annonce").sort(byTitle);
  const talks = live.filter((t) => t.kind !== "louange" && t.kind !== "annonce");

  // Unités : une série entière, ou un message seul.
  const series = new Map<string, T[]>();
  const units: T[][] = [];
  for (const t of talks) {
    const k = norm(t.series);
    if (!k) { units.push([t]); continue; }
    if (!series.has(k)) { series.set(k, []); units.push(series.get(k)!); }
    series.get(k)!.push(t);
  }
  for (const u of series.values()) u.sort((a, b) => (a.part ?? 999) - (b.part ?? 999) || byTitle(a, b));
  const theme = (u: T[]) => {
    const counts = new Map<string, number>();
    for (const t of u) counts.set(t.theme ?? "Autre", (counts.get(t.theme ?? "Autre") ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
  };
  const rank = (th: string) => { const i = (RADIO_THEMES as readonly string[]).indexOf(th); return i < 0 ? 99 : i; };
  units.sort((a, b) => {
    if (mode === "serie") {
      const sa = a.length > 1 || !!a[0].series ? 0 : 1, sb = b.length > 1 || !!b[0].series ? 0 : 1;
      if (sa !== sb) return sa - sb;
      if (sa === 0) return norm(a[0].series).localeCompare(norm(b[0].series), "fr");
    }
    return rank(theme(a)) - rank(theme(b)) || byTitle(a[0], b[0]);
  });
  // En mode série, les messages isolés s'intercalent entre les séries.
  let order = units;
  if (mode === "serie") {
    const s = units.filter((u) => u.length > 1 || u[0].series), one = units.filter((u) => !(u.length > 1 || u[0].series));
    order = [];
    while (s.length || one.length) { if (s.length) order.push(s.shift()!); if (one.length) order.push(one.shift()!); }
  }

  // Chaque piste figure une seule fois dans la grille : la louange et les annonces
  // sont réparties régulièrement entre les messages (même thème de préférence).
  const flat = order.flat();
  const out: T[] = [];
  const left = [...music];
  const spread = (i: number, count: number) => Math.floor(((i + 1) * count) / flat.length) - Math.floor((i * count) / flat.length);
  flat.forEach((t, i) => {
    out.push(t);
    for (let k = spread(i, music.length); k > 0 && left.length; k--) {
      const j = Math.max(0, left.findIndex((m) => !!t.theme && m.theme === t.theme));
      out.push(left.splice(j, 1)[0]);
    }
    for (let k = spread(i, ads.length); k > 0; k--) out.push(ads[out.filter((x) => x.kind === "annonce").length]);
  });
  if (!flat.length) out.push(...music, ...ads);
  const seen = new Set<string>();
  const unique = out.filter((t) => t && (seen.has(t.id) ? false : (seen.add(t.id), true)));
  for (const t of live) if (!seen.has(t.id)) unique.push(t);
  return [...unique, ...tracks.filter((t) => !t.active)];
}
