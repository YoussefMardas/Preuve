"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageBar } from "@/components/ui/PageBar";
import { PhotoCamera } from "./PhotoCamera";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success" }
  | { kind: "duplicate"; id?: string }
  | { kind: "error"; message: string };

export function CaptureFlow({ code, isAdmin }: { code: string; isAdmin: boolean }) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Reste identique d'un essai à l'autre : le serveur reconnaît une nouvelle tentative.
  const requestId = useRef("");

  useEffect(() => {
    if (!photo) return setPreview("");
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  // Avertit avant de quitter tant que la preuve n'est pas enregistrée.
  useEffect(() => {
    if (!photo || status.kind === "success" || status.kind === "duplicate") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [photo, status.kind]);

  async function save() {
    if (!photo) return;
    requestId.current ||= crypto.randomUUID();
    setStatus({ kind: "sending" });
    const form = new FormData();
    form.set("orderCode", code);
    form.set("requestId", requestId.current);
    form.set("photo", photo, "preuve.jpg");

    try {
      const res = await fetch("/api/orders", { method: "POST", body: form, signal: AbortSignal.timeout(30000) });
      const body = await res.json().catch(() => null);
      // Succès affiché uniquement sur confirmation explicite du serveur.
      if (res.ok && body?.ok === true && body.id) return setStatus({ kind: "success" });
      if (body?.duplicate) return setStatus({ kind: "duplicate", id: body.id });
      setStatus({
        kind: "error",
        message: res.status === 413 ? "Photo trop volumineuse." : body?.error || "L'enregistrement a échoué.",
      });
    } catch {
      setStatus({ kind: "error", message: "Connexion interrompue : la preuve n'est pas confirmée. Réessayez." });
    }
  }

  if (status.kind === "success")
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 p-4 text-center">
        <p className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand text-5xl font-bold">✓</p>
        <h1 className="text-2xl font-bold">Preuve enregistrée</h1>
        <p className="font-mono text-lg">{code}</p>
        <Link href="/scanner" className="btn btn-primary min-h-24 text-xl">SCANNER LA SUIVANTE</Link>
        <Link href="/dashboard" className="btn btn-secondary">Accueil</Link>
      </main>
    );

  return (
    <>
      <PageBar href="/scanner" title="Photo de la commande" />
      <main className="mx-auto flex max-w-lg flex-col gap-3 p-4">
      <h1 className="card text-center">
        <span className="block text-sm text-muted">Commande</span>
        <span className="break-all font-mono text-2xl font-bold">{code}</span>
      </h1>

      {status.kind === "duplicate" ? (
        <div role="alert" className="card flex flex-col gap-3 border-brand bg-brand-soft">
          <p className="font-semibold">Cette commande possède déjà une preuve. La photo précédente est conservée.</p>
          {isAdmin && status.id && <Link href={`/orders/${status.id}`} className="btn btn-secondary">Voir la preuve existante</Link>}
          <Link href="/scanner" className="btn btn-primary">Scanner une autre commande</Link>
        </div>
      ) : !photo ? (
        <PhotoCamera onPhoto={(p) => { requestId.current = ""; setStatus({ kind: "idle" }); setPhoto(p); }} />
      ) : (
        <>
          {preview && <img src={preview} alt="Aperçu de la commande" className="w-full rounded-3xl" />}
          {status.kind === "error" && <p role="alert" className="card border-red-300 bg-red-50 text-red-800">{status.message}</p>}
          <button className="btn btn-primary min-h-20 text-xl" onClick={save} disabled={status.kind === "sending"}>
            {status.kind === "sending" ? "Enregistrement…" : status.kind === "error" ? "Réessayer" : "VALIDER"}
          </button>
          <button className="btn btn-secondary" onClick={() => setPhoto(null)} disabled={status.kind === "sending"}>
            Reprendre la photo
          </button>
        </>
      )}
      </main>
    </>
  );
}
