// Limite sous le plafond de 4,5 Mo d'une requête vers une fonction Vercel.
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** Vérifie la signature JPEG réelle, pas seulement le type annoncé par le client. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}
