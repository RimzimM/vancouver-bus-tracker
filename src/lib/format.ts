/** "Now", "1 min", "12 min" until an arrival. */
export function minutesUntil(time: number, now: number): string {
  const mins = Math.floor((time - now) / 60);
  if (mins <= 0) return "Now";
  return `${mins} min`;
}

/** Spoken/long form for screen readers: "in 3 minutes". */
export function minutesUntilLong(time: number, now: number): string {
  const mins = Math.floor((time - now) / 60);
  if (mins <= 0) return "arriving now";
  return `in ${mins} minute${mins === 1 ? "" : "s"}`;
}

const clockFmt = new Intl.DateTimeFormat("en-CA", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Vancouver",
});

/** Local Vancouver clock time, e.g. "4:07 p.m.". */
export const clockTime = (unixSeconds: number) => clockFmt.format(new Date(unixSeconds * 1000));

/** "2 min late", "1 min early", "On time", or null when unknown. */
export function delayLabel(delay: number | null): string | null {
  if (delay == null) return null;
  const mins = Math.round(delay / 60);
  if (mins === 0) return "On time";
  return mins > 0 ? `${mins} min late` : `${-mins} min early`;
}

/** "just now", "45 s ago", "3 min ago". */
export function ago(unixSeconds: number, now: number): string {
  const s = Math.max(0, Math.round(now - unixSeconds));
  if (s < 10) return "just now";
  if (s < 90) return `${s} s ago`;
  return `${Math.round(s / 60)} min ago`;
}
