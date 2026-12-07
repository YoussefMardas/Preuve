export function cameraErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Accès à la caméra refusé. Autorisez la caméra dans les réglages du navigateur, puis réessayez.";
  if (name === "NotFoundError") return "Aucune caméra trouvée sur cet appareil.";
  if (name === "NotReadableError") return "La caméra est utilisée par une autre application. Fermez-la puis réessayez.";
  return "Caméra inaccessible.";
}
