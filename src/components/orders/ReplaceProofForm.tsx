"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { fileToJpeg } from "@/components/camera/compress";

export function ReplaceProofForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setBusy(true);
    setMessage("");
    try {
      const file = form.get("photo");
      if (file instanceof File && file.size > 0) form.set("photo", await fileToJpeg(file), "preuve.jpg");
      else form.delete("photo");
      const res = await fetch(`/api/orders/${orderId}/replace`, { method: "POST", body: form });
      const body = await res.json();
      if (!res.ok || !body.ok) return setMessage(body.error || "La correction a échoué.");
      element.reset();
      setMessage("Correction enregistrée.");
      router.refresh();
    } catch {
      setMessage("La correction n'est pas confirmée. Rechargez la page pour vérifier.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="card">
      <summary className="cursor-pointer font-semibold">Correction exceptionnelle</summary>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <p className="text-sm text-slate-500">L'ancienne photo est conservée et l'action est journalisée.</p>
        <input className="field" name="orderCode" placeholder="Nouveau code (facultatif)" />
        <label className="text-sm">Nouvelle photo (facultatif)<input className="field" type="file" name="photo" accept="image/*" /></label>
        <textarea className="field" name="reason" placeholder="Motif (obligatoire)" required minLength={5} />
        <button className="btn btn-primary" disabled={busy}>{busy ? "Envoi…" : "Enregistrer la correction"}</button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
