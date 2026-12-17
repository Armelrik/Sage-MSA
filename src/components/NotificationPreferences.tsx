"use client";
import { useEffect, useState } from "react";

const TYPES = [
  ["temoignage", "Nouveaux témoignages"], ["extrait", "Nouveaux extraits"], ["news", "Actualités du réseau"], ["programme", "Programmes"],
  ["bdm", "BDM Magazine"], ["plan_lecture", "Rappels bibliques"], ["meditation", "Rappels de méditation"], ["memorisation", "Rappels de mémorisation"],
] as const;
const KEY = "sage-msa:notif-prefs";

export function NotificationPreferences() {
  const [prefs, setPrefs] = useState<Record<string, { inApp: boolean; push: boolean; email: boolean }>>({});
  const [pushState, setPushState] = useState<string>("");
  useEffect(() => { try { setPrefs(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* ignore */ } }, []);
  const save = (next: typeof prefs) => { setPrefs(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const get = (k: string) => prefs[k] ?? { inApp: !["meditation", "memorisation"].includes(k), push: false, email: false };
  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold text-msa-deep">Mes notifications</h2>
      <p className="mt-1 text-xs text-slate-500">Désactiver une notification n&apos;empêche jamais de consulter les contenus.</p>
      <table className="mt-4 w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2 font-normal">Type</th><th className="font-normal">App</th><th className="font-normal">Push</th><th className="font-normal">E-mail</th></tr></thead>
        <tbody>
          {TYPES.map(([k, label]) => (
            <tr key={k} className="border-t border-slate-100">
              <td className="py-2">{label}</td>
              {(["inApp", "push", "email"] as const).map((c) => (
                <td key={c}><input type="checkbox" aria-label={`${label} — ${c}`} checked={get(k)[c]} onChange={(e) => save({ ...prefs, [k]: { ...get(k), [c]: e.target.checked } })} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <button className="btn btn-ghost mt-4 w-full" onClick={async () => {
        if (!("Notification" in window)) return setPushState("Ce navigateur ne gère pas les notifications.");
        const p = await Notification.requestPermission();
        setPushState(p === "granted" ? "Notifications du navigateur autorisées." : "Autorisation refusée.");
      }}>Activer les notifications du navigateur</button>
      {pushState && <p className="mt-2 text-xs text-slate-500">{pushState}</p>}
    </section>
  );
}
