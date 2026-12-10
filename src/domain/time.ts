/**
 * Singapore time (UTC+8, no daylight saving). Everything here is done by hand on UTC
 * fields: no local-time APIs and no Intl, so the result never depends on the machine's zone.
 */

const SGT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A4: date, time with optional seconds, no fractions, and an explicit offset. */
const ISO_WITH_OFFSET = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:(Z)|([+-])(\d{2}):(\d{2}))$/;

/** The CMS's datetime-local value, an SGT wall clock without an offset. */
const SGT_WALL_CLOCK = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2})?$/;

const pad = (n: number) => String(n).padStart(2, "0");

/** A4, R3.2: epoch milliseconds for an ISO time with an offset, or null when it isn't one. */
export function parseInstant(iso: string): number | null {
  const m = ISO_WITH_OFFSET.exec(iso);
  if (!m) return null;
  const [year, month, day, hour, minute] = [m[1], m[2], m[3], m[4], m[5]].map(Number) as [
    number, number, number, number, number,
  ];
  const second = m[6] === undefined ? 0 : Number(m[6]);
  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return null;

  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second);
  // Date.UTC rolls 30 Feb over into March: a valid day survives the round trip.
  const check = new Date(wallClock);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }

  let offsetMs = 0;
  if (m[7] !== "Z") {
    const offsetHours = Number(m[9]);
    const offsetMinutes = Number(m[10]);
    if (offsetHours > 23 || offsetMinutes > 59) return null;
    offsetMs = (offsetHours * 60 + offsetMinutes) * 60 * 1000 * (m[8] === "-" ? -1 : 1);
  }
  const ms = wallClock - offsetMs;
  // A4: the year in SGT must be 1000-9999, so the +08:00 form is itself a valid time and reads back intact.
  const sgtYear = sgtFields(ms).year;
  return sgtYear < 1000 || sgtYear > 9999 ? null : ms;
}

/** The SGT wall-clock fields of an instant. */
function sgtFields(ms: number) {
  const d = new Date(ms + SGT_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

function wallClockOf(ms: number): string {
  const f = sgtFields(ms);
  return `${f.year}-${pad(f.month + 1)}-${pad(f.day)}T${pad(f.hour)}:${pad(f.minute)}:${pad(f.second)}`;
}

/** Epoch milliseconds of a time that is already valid (a stored campaign time); throws otherwise. */
export function instantMs(iso: string): number {
  const ms = parseInstant(iso);
  if (ms === null) throw new Error(`Not an ISO time with an offset: ${iso}`);
  return ms;
}

/** Epoch ms of the SGT midnight that starts the SGT day `ms` falls on. */
export function sgtMidnightMs(ms: number): number {
  return Math.floor((ms + SGT_OFFSET_MS) / DAY_MS) * DAY_MS - SGT_OFFSET_MS;
}

/** R3.1, A4: the same instant written with +08:00, or null when the input isn't valid. */
export function toSgtIso(iso: string): string | null {
  const ms = parseInstant(iso);
  return ms === null ? null : `${wallClockOf(ms)}+08:00`;
}

/** A11, CAL-5: "1 Dec 2026, 00:00" in SGT. The UI adds the "SGT" label. */
export function formatSgt(iso: string): string {
  const f = sgtFields(instantMs(iso));
  return `${f.day} ${MONTHS[f.month]} ${f.year}, ${pad(f.hour)}:${pad(f.minute)}`;
}

/**
 * CMS-3: the form's SGT wall clock ("2026-12-01T09:30") as ISO with +08:00.
 * Anything else goes out unchanged, so the server rejects it with its field message (A13).
 */
export function sgtInputToIso(value: string): string {
  const m = SGT_WALL_CLOCK.exec(value);
  return m ? `${m[1]}${m[2] ?? ":00"}+08:00` : value;
}

/** CMS-3: an instant as the edit form's SGT wall-clock value ("2026-12-01T09:30:00"). */
export function isoToSgtInput(iso: string): string {
  return wallClockOf(instantMs(iso));
}
