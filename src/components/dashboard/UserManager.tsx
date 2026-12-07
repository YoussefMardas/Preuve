"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Profile } from "@/types/database";

export function UserManager({ users, currentId }: { users: Profile[]; currentId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(method: "POST" | "PATCH", body: object): Promise<boolean> {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/users", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      setMessage(res.ok ? "Enregistré." : result.error);
      router.refresh();
      return res.ok;
    } catch {
      setMessage("Connexion interrompue.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await send("POST", Object.fromEntries(new FormData(form)))) form.reset();
  }

  function resetPassword(user: Profile) {
    const password = window.prompt(`Nouveau mot de passe pour ${user.full_name} (10 caractères minimum)`);
    if (password) send("PATCH", { id: user.id, password });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={create} className="card flex flex-col gap-2">
        <h1 className="font-semibold">Créer un compte</h1>
        <input className="field" name="fullName" placeholder="Nom complet" required />
        <input className="field" name="email" type="email" placeholder="Email" required autoComplete="off" />
        <input className="field" name="password" type="password" placeholder="Mot de passe (10 caractères min.)" required minLength={10} autoComplete="new-password" />
        <select className="field" name="role" defaultValue="preparateur">
          <option value="preparateur">Préparateur</option>
          <option value="admin">Administrateur</option>
        </select>
        <button className="btn btn-primary" disabled={busy}>Créer</button>
      </form>
      {message && <p role="status" className="card">{message}</p>}
      <ul className="flex flex-col gap-2">
        {users.map((u) => (
          <li key={u.id} className="card flex flex-col gap-2">
            <p className="font-semibold">
              {u.full_name || "(sans nom)"}
              {!u.is_active && <span className="ml-2 text-sm text-red-700">Désactivé</span>}
            </p>
            <p className="text-sm text-slate-500">{u.role === "admin" ? "Administrateur" : "Préparateur"}</p>
            <div className="flex flex-wrap gap-2">
              {u.id !== currentId && (
                <>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => send("PATCH", { id: u.id, isActive: !u.is_active })}>
                    {u.is_active ? "Désactiver" : "Activer"}
                  </button>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => send("PATCH", { id: u.id, role: u.role === "admin" ? "preparateur" : "admin" })}>
                    {u.role === "admin" ? "Rendre préparateur" : "Rendre admin"}
                  </button>
                </>
              )}
              <button className="btn btn-secondary" disabled={busy} onClick={() => resetPassword(u)}>Mot de passe</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
