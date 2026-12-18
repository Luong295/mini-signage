export interface Schedulable {
  start?: string | null; // "HH:MM", local server time
  end?: string | null;
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function isActive(p: Schedulable, now: Date): boolean {
  if (!p.start || !p.end) return true; // no schedule = always-on fallback
  const t = now.getHours() * 60 + now.getMinutes();
  const s = toMinutes(p.start);
  const e = toMinutes(p.end);
  return s <= e ? t >= s && t < e : t >= s || t < e; // s > e means overnight, e.g. 22:00-06:00
}

/** Scheduled playlists win over always-on ones; ties go to the first in the list. */
export function pickPlaylist<T extends Schedulable>(list: T[], now: Date): T | undefined {
  const active = list.filter((p) => isActive(p, now));
  return active.find((p) => p.start && p.end) ?? active[0];
}
