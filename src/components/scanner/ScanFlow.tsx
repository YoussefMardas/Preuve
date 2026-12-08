"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";
import { BarcodeScanner } from "./BarcodeScanner";

type State =
  | { step: "input" }
  | { step: "checking"; code: string }
  | { step: "duplicate"; code: string; id?: string }
  | { step: "error"; message: string; code?: string };

export function ScanFlow({ startManual }: { startManual: boolean }) {
  const router = useRouter();
  const [manual, setManual] = useState(startManual);
  const [state, setState] = useState<State>({ step: "input" });

  async function handleCode(raw: string) {
    const code = normalizeOrderCode(raw);
    const problem = orderCodeError(code);
    if (problem) return setState({ step: "error", message: problem });

    setState({ step: "checking", code });
    try {
      const res = await fetch(`/api/orders/check?code=${encodeURIComponent(code)}`, {
        signal: AbortSignal.timeout(10000),
      });
      const body = await res.json();
      if (!res.ok) return setState({ step: "error", message: body.error, code });
      if (body.exists) return setState({ step: "duplicate", code, id: body.id });
      router.push(`/capture?code=${encodeURIComponent(code)}`);
    } catch {
      setState({ step: "error", message: "Pas de connexion. Vérifiez le réseau puis réessayez.", code });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleCode(String(new FormData(event.currentTarget).get("code") ?? ""));
  }

  const restart = () => setState({ step: "input" });

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <Link href="/dashboard" className="text-sm text-slate-600 underline">← Accueil</Link>

      {state.step === "checking" && (
        <p className="card text-center">Vérification du code <strong className="font-mono">{state.code}</strong>…</p>
      )}

      {state.step === "duplicate" && (
        <div role="alert" className="card flex flex-col gap-3 border-amber-400 bg-amber-50">
          <p className="font-semibold">Cette commande possède déjà une preuve.</p>
          <p className="font-mono">{state.code}</p>
          {state.id && <Link href={`/orders/${state.id}`} className="btn btn-secondary">Voir la preuve existante</Link>}
          <button className="btn btn-primary" onClick={restart}>Scanner une autre commande</button>
        </div>
      )}

      {state.step === "error" && (
        <div role="alert" className="card flex flex-col gap-3 border-red-300 bg-red-50">
          <p>{state.message}</p>
          {state.code && <button className="btn btn-primary" onClick={() => handleCode(state.code!)}>Réessayer</button>}
          <button className="btn btn-secondary" onClick={restart}>Recommencer</button>
        </div>
      )}

      {state.step === "input" && (
        <>
          {!manual && <BarcodeScanner onDetected={handleCode} />}
          {manual ? (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <label htmlFor="code" className="font-semibold">Code de commande</label>
              <input id="code" name="code" className="field font-mono text-xl uppercase" autoFocus autoComplete="off" autoCapitalize="characters" />
              <button className="btn btn-primary">Continuer</button>
              <button type="button" className="btn btn-secondary" onClick={() => setManual(false)}>Utiliser le scanner</button>
            </form>
          ) : (
            <button className="btn btn-secondary" onClick={() => setManual(true)}>Saisir le code manuellement</button>
          )}
        </>
      )}
    </main>
  );
}
