export const TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Africa/Casablanca";

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: TIMEZONE, dateStyle: "short" }).format(new Date(iso));

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: TIMEZONE, timeStyle: "medium" }).format(new Date(iso));

function offsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Instant UTC correspondant à 00:00 le jour donné (AAAA-MM-JJ) + addDays, dans le fuseau. */
export function startOfDayUtc(day: string, addDays = 0, timeZone = TIMEZONE): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const [y, m, d] = day.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d + addDays);
  if (Number.isNaN(wall)) return null;
  const first = wall - offsetMs(wall, timeZone);
  return new Date(wall - offsetMs(first, timeZone)).toISOString();
}

/** Dossier AAAA/MM de rangement des photos. */
export function monthFolder(now = new Date(), timeZone = TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}/${get("month")}`;
}
