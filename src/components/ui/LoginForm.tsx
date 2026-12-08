"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(data.get("email")),
      password: String(data.get("password")),
    });
    if (error) {
      setError(error.status === 400 ? "Email ou mot de passe incorrect." : "Connexion impossible. Vérifiez le réseau.");
      setBusy(false);
      return;
    }
    window.location.assign("/");
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
      <label className="flex flex-col gap-2 text-sm font-bold">
        Identifiant
        <input className="field bg-brand-soft font-normal" name="email" type="email" placeholder="votre@email.com" autoComplete="username" required />
      </label>
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-bold">Mot de passe</label>
        <div className="relative">
          <input id="password" className="field bg-brand-soft pr-14" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-14 cursor-pointer items-center justify-center text-muted"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {visible && <path d="M4 4l16 16" />}
            </svg>
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-primary mt-1" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
