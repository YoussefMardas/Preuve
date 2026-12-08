"use client";

import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { useEffect, useRef, useState } from "react";
import { cameraErrorMessage } from "@/components/camera/camera-errors";

const FORMATS = [
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.PDF_417,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_93,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.EAN_13,
];

export function BarcodeScanner({ onDetected }: { onDetected: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onDetected);
  callback.current = onDetected;
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let controls: IScannerControls | undefined;
    let stopped = false;
    let found = false;
    setError("");
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 12000);
    const hints = new Map<DecodeHintType, unknown>([
      [DecodeHintType.POSSIBLE_FORMATS, FORMATS],
      [DecodeHintType.TRY_HARDER, true],
    ]);

    new BrowserMultiFormatReader(hints)
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false },
        videoRef.current!,
        (result, _error, active) => {
          if (!result || found || stopped) return;
          found = true;
          active.stop();
          navigator.vibrate?.(80);
          callback.current(result.getText());
        },
      )
      .then((c) => {
        if (stopped) c.stop();
        else controls = c;
      })
      .catch((e) => !stopped && setError(cameraErrorMessage(e)));

    return () => {
      stopped = true;
      clearTimeout(timer);
      controls?.stop();
    };
  }, [attempt]);

  if (error)
    return (
      <div role="alert" className="card flex flex-col gap-3">
        <p className="text-red-700">{error}</p>
        <button className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>Réessayer la caméra</button>
      </div>
    );
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} className="aspect-[3/4] w-full object-cover" playsInline muted />
        <div className="pointer-events-none absolute inset-x-8 top-1/4 bottom-1/4 rounded-3xl border-4 border-brand" />
      </div>
      <p className="mt-2 text-center text-sm text-muted">
        {slow ? "Code impossible à lire ? Nettoyez l'objectif rapprochez-vous et évitez les reflets." : "Placez le code dans le cadre."}
      </p>
    </div>
  );
}
