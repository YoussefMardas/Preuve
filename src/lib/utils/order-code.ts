export const MIN_CODE_LENGTH = Math.max(3, Number(process.env.NEXT_PUBLIC_ORDER_CODE_MIN_LENGTH) || 4);
export const MAX_CODE_LENGTH = 64;

export function normalizeOrderCode(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

/** Renvoie un message d'erreur, ou null si le code (normalisé) est acceptable. */
export function orderCodeError(code: string): string | null {
  if (!code) return "Saisissez le code de la commande.";
  if (code.length < MIN_CODE_LENGTH)
    return `Code trop court (${MIN_CODE_LENGTH} caractères minimum). Utilisez le code complet de la commande.`;
  if (code.length > MAX_CODE_LENGTH) return "Code trop long.";
  if (!/^[A-Z0-9#_./-]+$/.test(code)) return "Ce code contient des caractères non reconnus.";
  return null;
}
