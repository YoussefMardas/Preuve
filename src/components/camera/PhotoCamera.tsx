"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { cameraErrorMessage } from "./camera-errors";
import { fileToJpeg, toJpeg } from "./compress";

export function PhotoCamera({ onPhoto }: { onPhoto: (photo: Blob) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    setError("");
    setReady(false);

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
      } catch (e) {
        if (!cancelled) setError(cameraErrorMessage(e));
      }
    })();

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);

  async function shoot() {
    const video = videoRef.current!;
    try {
      onPhoto(await toJpeg(video, video.videoWidth, video.videoHeight));
    } catch {
      setError("La photo n'a pas pu être prise. Réessayez.");
    }
  }

  // Secours uniquement si la caméra intégrée échoue : ouvre l'appareil photo du téléphone.
  async function fromDevice(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      onPhoto(await fileToJpeg(file));
    } catch {
      setError("Format de photo non accepté. Reprenez la photo.");
    }
  }

  if (error)
    return (
      <div role="alert" className="card flex flex-col gap-3">
        <p className="text-red-700">{error}</p>
        <button className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>Réessayer la caméra</button>
        <label className="btn btn-secondary">
          Utiliser l'appareil photo du téléphone
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={fromDevice} />
        </label>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <video ref={videoRef} onPlaying={() => setReady(true)} className="w-full rounded-3xl bg-black" playsInline muted />
      <button className="btn btn-primary min-h-20 text-xl" onClick={shoot} disabled={!ready}>Prendre la photo</button>
    </div>
  );
}
