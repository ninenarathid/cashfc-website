/**
 * A static's next session.
 *
 * A static is one room used night after night, and its start time is how its
 * lead says when the group meets next. Read off the board on 2026-12-17: the
 * UCOB static's lead moved the start to "17/12 20:30" the day before, and in
 * the same minute wrote "@ทุกคน วันนี่หยุดเจอกัน 17/12 20.30" in the room; the
 * other statics' starts were all moved on the day they played. So the start
 * IS the next session. The page calls it that, says when it has gone by, and
 * gives the lead one place to set the next one and tell the room.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const BKK = 7 * HOUR;

/** "2026-12-17" and "20:30" on the Thai clock, whatever the browser's zone. */
export function bangkokParts(iso: string | number | Date): { date: string; time: string } {
  const s = new Date(new Date(iso).getTime() + BKK).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}

/** The instant a Thai date and wall-clock time mean. Null for anything that is not one. */
export function fromBangkok(date: string, time: string): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const [y, m, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hh, mm] = [Number(t[1]), Number(t[2])];
  if (m < 1 || m > 12 || day < 1 || day > 31 || hh > 23 || mm > 59) return null;
  const at = new Date(Date.UTC(y, m - 1, day, hh - 7, mm));
  // 31/02 rolls into March in Date.UTC; a date that rolled is not the date typed.
  return bangkokParts(at).date === date ? at.toISOString() : null;
}

export type NextState = "ahead" | "playing" | "past";

/**
 * Where the group is with its session: still to come, being played now (from
 * its start to its planned end), or gone by with no next one set.
 */
export function nextState(
  p: { startsAt: string; lengthMinutes: number }, now = Date.now(),
): NextState {
  const start = Date.parse(p.startsAt);
  if (now < start) return "ahead";
  return now < start + Math.max(p.lengthMinutes, 30) * 60_000 ? "playing" : "past";
}

/**
 * The days a lead most often means, on the Thai calendar: today, tomorrow and
 * the day after. Today drops out once its usual hour has passed, because "today
 * 20:30" at 23:00 is a session already gone.
 */
export function quickDays(usualTime: string, now = Date.now()): string[] {
  const out: string[] = [];
  for (let i = 0; i < 4 && out.length < 3; i++) {
    const date = bangkokParts(now + i * DAY).date;
    const at = fromBangkok(date, usualTime);
    if (at && Date.parse(at) > now) out.push(date);
  }
  return out;
}

/** The clock time the group usually meets: the one its start already says. */
export const usualTime = (startsAt: string): string => bangkokParts(startsAt).time;
