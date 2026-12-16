// Pure helpers: validation and other logic without HTTP or the database.
// Kept separate so they are easy to unit-test (test/logic.test.js).

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const bad = (msg) => new HttpError(400, msg);

/** Removes control characters and extra spaces. Throws a 400 if the result is empty or too long. */
export function cleanText(input, { field = 'text', max = 200 } = {}) {
  if (typeof input !== 'string') throw bad(`${field} is required`);
  const s = input.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (s.length < 1 || s.length > max) throw bad(`${field} must be 1-${max} characters`);
  return s;
}

export const cleanName = (name) => cleanText(name, { field: 'name', max: 32 });

export function todayIn(timezone, now = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function isValidTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return typeof tz === 'string' && tz.length < 64;
  } catch {
    return false;
  }
}

/**
 * Shortens an IP address for the security log (personal data, so we keep only the network):
 * IPv4 keeps the first 3 parts (1.2.3.4 -> 1.2.3.0), IPv6 the first 3 groups (2001:db8:1:2::5 -> 2001:db8:1::).
 * Returns null for anything that isn't a plain IP address.
 */
export function truncateIp(ip) {
  if (typeof ip !== 'string') return null;
  const s = ip.trim();
  const v4 = s.match(/^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/i);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  if (!s.includes(':') || !/^[0-9a-f:]+$/i.test(s) || s.split('::').length > 2) return null;
  const [head, tail] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = s.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  if (groups.length !== 8 || groups.some((g) => !g || g.length > 4)) return null;
  return groups.slice(0, 3).map((g) => parseInt(g, 16).toString(16)).join(':') + '::';
}

// ---------- EXAMPLE FEATURE: shared list ----------
export const cleanItemText = (text) => cleanText(text, { field: 'text', max: 120 });

/** Order for the list: not done first, then newest first. */
export function sortItems(items) {
  return [...items].sort((a, b) => a.done - b.done || b.id - a.id);
}
