import type { BanEntry, LogKind, LogLine } from './types';

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m|§[0-9a-fklmnorx]`, 'gi');
const LINE = /^\[?(\d{2}:\d{2}:\d{2})(?:\] \[[^\]]*\/| )(INFO|WARN|ERROR|FATAL|DEBUG|TRACE)\](?: \[[^\]]+\])?:?\s*(.*)$/;
const JOIN = /^(?:\[.*?\] )?([\w.]{1,32})(?: \(formerly known as [\w.]+\))? (joined|left) the game\b/i;
const ADDRESS = /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/g;
const V6 = /\[[\da-f:]*:[\da-f:]+\](?::\d+)?|(?:[\da-f]{0,4}:){3,}[\da-f:]*|::[\da-f]+/gi;
const UUID = /\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/gi;

function scrub(text: string): string {
  return text.replace(ADDRESS, '[IP]').replace(V6, '[IP]').replace(UUID, '[ID]');
}

function kindOf(level: string, action: 'Masuk' | 'Keluar' | null): LogKind {
  if (action) return action;
  if (level === 'WARN') return 'Warn';
  if (level === 'ERROR' || level === 'FATAL') return 'Error';
  if (level === 'INFO') return 'Info';
  return 'Lainnya';
}

/** Membaca latest.log (maksimal 2 MiB terakhir) tanpa mengirim apa pun ke server. */
export function parseLog(raw: string, offset = 0): LogLine[] {
  const text = raw.replace(ANSI, '');
  const source = (offset ? text.slice(text.indexOf('\n') + 1) : text)
    .split(/\r?\n/)
    .filter(line => line.trim())
    .slice(-5000);
  let recognised = false;
  const lines = source.map(line => {
    const clipped = line.slice(0, 2000);
    const match = LINE.exec(clipped);
    const message = scrub(match?.[3] ?? clipped);
    const joined = JOIN.exec(message);
    const action = joined ? (joined[2].toLowerCase() === 'joined' ? 'Masuk' : 'Keluar') : null;
    const level = match?.[2] ?? '';
    if (match) recognised = true;
    return {
      time: match?.[1] ?? '',
      level,
      kind: kindOf(level, action),
      message,
      player: joined?.[1] ?? null,
      action,
    } satisfies LogLine;
  });
  if (!recognised) throw new Error('Format log tidak dikenali. Pilih logs/latest.log dari Paper.');
  return lines.reverse();
}

const BAN_FORMAT = 'Format ban tidak valid. Pilih banned-players.json dari Paper.';

/** Ban permanen di Paper memakai expires "forever"; nilai lain berupa tanggal lokal. */
export function parseBans(raw: string): BanEntry[] {
  let items: unknown;
  try {
    items = JSON.parse(raw);
  } catch {
    throw new Error('JSON tidak valid. Unduh ulang banned-players.json.');
  }
  if (!Array.isArray(items)) throw new Error(BAN_FORMAT);
  const now = Date.now();
  const active = new Map<string, BanEntry & { until: number }>();
  for (const item of items) {
    const ban = item as { name?: unknown; reason?: unknown; expires?: unknown; uuid?: unknown };
    if (typeof ban?.name !== 'string' || !ban.name.trim() || typeof ban.expires !== 'string') {
      throw new Error(BAN_FORMAT);
    }
    const expires = ban.expires.trim();
    const permanent = expires === 'forever' || expires === '';
    const iso = expires.replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-]\d\d)(\d\d)$/, '$1T$2$3:$4');
    const until = permanent ? Infinity : Date.parse(iso);
    if (Number.isNaN(until)) throw new Error(BAN_FORMAT);
    if (until <= now) continue;
    const key = typeof ban.uuid === 'string' && ban.uuid ? ban.uuid.toLowerCase() : ban.name.toLowerCase();
    const previous = active.get(key);
    if (previous && previous.until >= until) continue;
    active.set(key, {
      name: ban.name.slice(0, 64),
      reason: typeof ban.reason === 'string' ? ban.reason.slice(0, 400) : '',
      permanent,
      expires: permanent ? null : expires,
      until,
    });
  }
  return [...active.values()].map(({ until: _until, ...entry }) => entry);
}
