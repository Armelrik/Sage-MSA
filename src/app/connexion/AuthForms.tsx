"use client";
import { useActionState } from "react";
import { loginAction, registerAction } from "./actions";

export function AuthForms({ next, churches }: { next: string; churches: { id: string; name: string }[] }) {
  const [loginState, login, loggingIn] = useActionState(loginAction, {});
  const [regState, register, registering] = useActionState(registerAction, {});
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <form action={login} className="card space-y-3 p-6">
        <h2 className="font-semibold text-msa-deep">Se connecter</h2>
        <input type="hidden" name="next" value={next} />
        <input className="input" name="email" type="email" placeholder="E-mail" aria-label="E-mail" autoComplete="email" required />
        <input className="input" name="password" type="password" placeholder="Mot de passe" aria-label="Mot de passe" autoComplete="current-password" required />
        {loginState.error && <p role="alert" className="text-sm text-red-700">{loginState.error}</p>}
        <button className="btn btn-primary w-full" disabled={loggingIn}>Connexion</button>
      </form>
      <form action={register} className="card space-y-3 p-6">
        <h2 className="font-semibold text-msa-deep">Créer un compte</h2>
        <input type="hidden" name="next" value={next} />
        <input className="input" name="name" placeholder="Nom et prénom" autoComplete="name" required />
        <input className="input" name="email" type="email" placeholder="E-mail" aria-label="E-mail" autoComplete="email" required />
        <input className="input" name="password" type="password" placeholder="Mot de passe (10 caractères min.)" aria-label="Mot de passe (10 caractères minimum)" autoComplete="new-password" minLength={10} required />
        <select className="input" name="churchId" defaultValue=""><option value="">Église de rattachement (facultatif)</option>{churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        {regState.error && <p role="alert" className="text-sm text-red-700">{regState.error}</p>}
        <button className="btn btn-gold w-full" disabled={registering}>Créer mon compte</button>
      </form>
    </div>
  );
}
