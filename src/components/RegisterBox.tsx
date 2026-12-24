"use client";
import { useActionState } from "react";
import Link from "next/link";
import { CalendarPlus, CheckCircle2, Ticket } from "lucide-react";
import { registerAction } from "@/app/programmes/actions";

type Props = {
  slug: string; open: boolean; loggedIn: boolean; maxSeats: number; seatsLeft: number | null;
  mine: { seats: number; phone: string | null } | null;
};

/** « Je participe » : inscription, nombre de places, rappel. */
export function RegisterBox({ slug, open, loggedIn, maxSeats, seatsLeft, mine }: Props) {
  const [state, run, pending] = useActionState(registerAction, {});
  const registered = state.registered ?? Boolean(mine);
  const max = Math.min(maxSeats, (seatsLeft ?? 99) + (mine?.seats ?? 0));
  const calendar = <a href={`/programmes/${slug}/calendrier`} className="btn btn-ghost"><CalendarPlus className="h-4 w-4" /> Ajouter à mon agenda</a>;
  return (
    <div className="card mt-6 border border-msa-gold/30 p-5">
      <p className="flex items-center gap-2 font-semibold text-msa-deep"><Ticket className="h-5 w-5 text-msa-gold" /> Inscription</p>
      {seatsLeft !== null && <p className="mt-1 text-sm text-slate-600">{seatsLeft > 0 ? `${seatsLeft} place${seatsLeft > 1 ? "s" : ""} restante${seatsLeft > 1 ? "s" : ""}` : "Complet"}</p>}
      {registered ? (
        <form action={run} className="mt-3 space-y-3">
          <p className="flex items-center gap-2 text-emerald-800"><CheckCircle2 className="h-5 w-5" /> Vous participez{mine && mine.seats > 1 ? ` (${mine.seats} places)` : ""}. Un rappel vous sera envoyé la veille et le jour même.</p>
          <input type="hidden" name="slug" value={slug} />
          <div className="flex flex-wrap gap-2">
            {calendar}
            <button name="intent" value="annuler" className="btn btn-ghost text-red-700" disabled={pending}>Annuler mon inscription</button>
          </div>
        </form>
      ) : !open ? (
        <p className="mt-2 text-sm text-slate-600">Les inscriptions sont closes.</p>
      ) : !loggedIn ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`/connexion?next=/programmes/${slug}`} className="btn btn-gold">Je participe</Link>{calendar}
        </div>
      ) : (
        <form action={run} className="mt-3 space-y-3">
          <input type="hidden" name="slug" value={slug} />
          <div className="flex flex-wrap items-end gap-3">
            <label className="block"><span className="label">Places</span>
              <select name="seats" className="input w-24" defaultValue={1}>{Array.from({ length: Math.max(max, 1) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}</select>
            </label>
            <label className="block flex-1"><span className="label">Téléphone (facultatif)</span><input name="phone" className="input" maxLength={30} autoComplete="tel" placeholder="+225 …" /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-gold" disabled={pending}>{pending ? "…" : "Je participe"}</button>{calendar}
          </div>
        </form>
      )}
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </div>
  );
}
