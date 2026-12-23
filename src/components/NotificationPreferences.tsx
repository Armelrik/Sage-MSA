"use client";
import { useEffect, useRef, useState } from "react";
import { CHURCH_SCOPED, NOTIF_TYPES, defaultChannel, type NotifPrefs } from "@/lib/notify/prefs";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push-client";

const KEY = "sage-msa:notif-prefs:v2";
const COLS = [["inApp", "App"], ["push", "Push"], ["email", "E-mail"]] as const;
const PUSH_MSG: Record<string, string> = {
  ok: "Notifications push activées sur cet appareil.",
  unsupported: "Ce navigateur ne gère pas les notifications push (sur iPhone : ajoutez d'abord Sage MSA à l'écran d'accueil).",
  denied: "Autorisation refusée dans le navigateur.",
  unconfigured: "Les notifications push ne sont pas encore configurées sur le serveur.",
  error: "L'activation a échoué. Réessayez plus tard.",
};

export function NotificationPreferences({ synced, churches, emailEnabled = false }: { synced: boolean; churches: { id: string; name: string }[]; emailEnabled?: boolean }) {
  const cols = COLS.filter(([c]) => c !== "email" || emailEnabled);
  const [prefs, setPrefs] = useState<NotifPrefs>({ churchId: null, types: {} });
  const [status, setStatus] = useState("");
  const [pushOn, setPushOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      if (synced) {
        const res = await fetch("/api/notifications/preferences");
        if (res.ok) setPrefs(await res.json());
      } else {
        try { setPrefs(JSON.parse(localStorage.getItem(KEY) ?? "null") ?? { churchId: null, types: {} }); } catch { /* ignore */ }
      }
      setPushOn(Boolean(await currentSubscription()));
    })();
  }, [synced]);

  const save = (next: NotifPrefs) => {
    setPrefs(next);
    if (!synced) { localStorage.setItem(KEY, JSON.stringify(next)); return; }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await fetch("/api/notifications/preferences", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(next) });
      setStatus(res.ok ? "Préférences enregistrées." : "Enregistrement impossible.");
    }, 600);
  };
  const get = (k: string) => prefs.types[k] ?? defaultChannel(k);
  const setCell = async (k: string, c: (typeof COLS)[number][0], v: boolean) => {
    if (c === "push" && v && !pushOn) {
      const r = await enablePush();
      setStatus(PUSH_MSG[r]);
      if (r !== "ok") return;
      setPushOn(true);
    }
    save({ ...prefs, types: { ...prefs.types, [k]: { ...get(k), [c]: v } } });
  };

  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold text-msa-deep">Mes notifications</h2>
      <p className="mt-1 text-xs text-slate-500">Désactiver une notification n&apos;empêche jamais de consulter les contenus.</p>
      {!synced && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Connectez-vous pour recevoir les notifications push et e-mail.</p>}
      <table className="mt-4 w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2 font-normal">Type</th>{cols.map(([, l]) => <th key={l} className="font-normal">{l}</th>)}</tr></thead>
        <tbody>
          {NOTIF_TYPES.map(([k, label]) => (
            <tr key={k} className="border-t border-slate-100">
              <td className="py-2">{label}</td>
              {cols.map(([c, l]) => (
                <td key={c}><input type="checkbox" aria-label={`${label} — ${l}`} disabled={!synced && c !== "inApp"} checked={get(k)[c]} onChange={(e) => setCell(k, c, e.target.checked)} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <label className="mt-4 grid gap-1 text-sm">
        Témoignages et programmes de
        <select className="input" value={prefs.churchId ?? ""} disabled={!synced} onChange={(e) => save({ ...prefs, churchId: e.target.value || null })}>
          <option value="">Tout le réseau MSA</option>
          {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <p className="mt-1 text-xs text-slate-400">S&apos;applique à : {NOTIF_TYPES.filter(([k]) => CHURCH_SCOPED.includes(k)).map(([, l]) => l.toLowerCase()).join(", ")}.</p>
      {synced && pushSupported() && pushOn && (
        <button className="btn btn-ghost mt-4 w-full" onClick={async () => { await disablePush(); setPushOn(false); setStatus("Notifications push désactivées sur cet appareil."); }}>
          Désactiver le push sur cet appareil
        </button>
      )}
      {status && <p className="mt-2 text-xs text-slate-500" role="status">{status}</p>}
    </section>
  );
}
