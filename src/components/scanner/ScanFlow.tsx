"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";
import { PageBar } from "@/components/ui/PageBar";
import { BarcodeScanner } from "./BarcodeScanner";

type State =
  | { step: "input" }
  | { step: "checking"; code: string }
  | { step: "duplicate"; code: string; id?: string }
  | { step: "error"; message: string; code?: string };

export function ScanFlow() {
  const router = useRouter();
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

  const restart = () => setState({ step: "input" });

  return (
    <>
      <PageBar href="/dashboard" title="Scanner la commande" />
      <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">

      {state.step === "checking" && (
        <p className="card text-center">Vérification du code <strong className="font-mono">{state.code}</strong>…</p>
      )}

      {state.step === "duplicate" && (
        <div role="alert" className="card flex flex-col gap-3 border-brand bg-brand-soft">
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

      {state.step === "input" && <BarcodeScanner onDetected={handleCode} />}
      </main>
    </>
  );
}
