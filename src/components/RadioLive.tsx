"use client";
import { useEffect, useState } from "react";
import { Pause, Play, Radio } from "lucide-react";
import { useAudio } from "@/components/AudioPlayer";
import { RADIO_KINDS, fmtDuration, type RadioKind } from "@/lib/radio";
import type { RadioNow } from "@/lib/radio-server";

const hm = (ms: number) => new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Page de la webradio : ce qui passe, la suite de la grille, et le bouton d'écoute. */
export function RadioLive({ initial }: { initial: RadioNow | null }) {
  const [r, setR] = useState(initial);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const { track, playing, toggle, playRadio, radioError } = useAudio();
  const listening = !!track?.live && playing;

  // Rafraîchit la grille toutes les 30 s (et à la fin de la piste en cours).
  useEffect(() => {
    let stop = false;
    const load = async () => {
      const t0 = Date.now();
      const x = await fetch("/api/v1/radio", { cache: "no-store" }).then((res) => res.json()).catch(() => null) as RadioNow | null;
      if (stop || !x) return;
      setR(x); setSkew(x.serverTime ? x.serverTime - (t0 + Date.now()) / 2 : 0);
    };
    void load();
    const id = setInterval(load, 30_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { stop = true; clearInterval(id); clearInterval(tick); };
  }, []);

  const cur = r?.now;
  const t = now + skew;
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!cur || t < cur.endsAt + 1500 || reload === cur.endsAt) return;
    setReload(cur.endsAt);
    void fetch("/api/v1/radio", { cache: "no-store" }).then((x) => x.json()).then((x: RadioNow) => setR(x)).catch(() => {});
  }, [cur, t, reload]);
  const progress = cur ? Math.min(1, Math.max(0, (t - cur.startsAt) / (cur.endsAt - cur.startsAt))) : 0;

  return (
    <>
      <section className="bg-gradient-to-br from-msa-deep via-msa-blue to-msa-violet py-12 text-white">
        <div className="container-page max-w-3xl text-center">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${r?.onAir ? "bg-red-600" : "bg-white/20"}`}>
            <Radio className="h-3.5 w-3.5" /> {r?.onAir ? "À L'ANTENNE" : "HORS ANTENNE"}
          </span>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{r?.name ?? "Radio MSA"}</h1>
          {r?.tagline ? <p className="mx-auto mt-2 max-w-2xl text-white/85">{r.tagline}</p> : null}

          {cur ? (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl bg-white/10 p-6 text-left ring-1 ring-white/15 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wide text-msa-gold">{[RADIO_KINDS[cur.kind as RadioKind] ?? "En ce moment", cur.theme].filter(Boolean).join(" · ")}</p>
              <p className="mt-1 text-xl font-bold">{cur.title}</p>
              {cur.artist ? <p className="text-white/80">{cur.artist}</p> : null}
              {cur.series ? <p className="mt-1 text-sm text-white/70">Série « {cur.series} »{cur.part ? ` · épisode ${cur.part}` : ""}</p> : null}
              {cur.summary ? <p className="mt-2 text-sm leading-6 text-white/85">{cur.summary}</p> : null}
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-msa-gold transition-all" style={{ width: `${progress * 100}%` }} /></div>
              <div className="mt-1 flex justify-between text-xs text-white/70"><span>{hm(cur.startsAt)}</span><span>{hm(cur.endsAt)}</span></div>
              <button onClick={() => (track?.live ? toggle() : void playRadio())} className="btn btn-gold mt-5 w-full py-3 text-base">
                {listening ? <><Pause className="h-5 w-5" /> Pause</> : <><Play className="h-5 w-5" /> Écouter en direct</>}
              </button>
              <p className="mt-2 text-center text-xs text-white/70">L&apos;écoute continue pendant que vous naviguez sur le site, et écran verrouillé.</p>
            </div>
          ) : (
            <p className="mx-auto mt-8 max-w-xl rounded-2xl bg-white/10 p-6 text-white/85">
              La radio n&apos;est pas à l&apos;antenne pour le moment. Revenez bientôt.
            </p>
          )}
          {radioError ? <p className="mt-3 text-sm text-red-200">{radioError}</p> : null}
        </div>
      </section>

      {r && r.next.length > 0 && (
        <div className="container-page max-w-3xl py-10">
          <h2 className="section-title">À suivre</h2>
          <ol className="card mt-4 divide-y divide-slate-100">
            {r.next.map((n, i) => (
              <li key={`${n.id}-${i}`} className="flex items-center gap-4 px-5 py-3">
                <span className="w-12 shrink-0 font-mono text-sm font-semibold text-msa-blue">{hm(n.startsAt)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-msa-deep">{n.title}</p>
                  <p className="truncate text-xs text-slate-500">{[RADIO_KINDS[n.kind as RadioKind], n.artist, n.series && `${n.series}${n.part ? ` (${n.part})` : ""}`].filter(Boolean).join(" · ")}</p>
                </div>
                <span className="text-xs text-slate-400">{fmtDuration(n.duration)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
