export const GIB = 1024 ** 3;
export const MIB = 1024 ** 2;

/** Diatur i18n saat bahasa berubah; `${count(1.5)}` jadi "1,5" (id) atau "1.5" (en). */
let LOCALE = 'id-ID';

export function setLocale(value: string): void {
  LOCALE = value;
}

export const locale = (): string => LOCALE;

export function count(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function integer(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString(LOCALE, { maximumFractionDigits: 0 });
}

/** "752 MiB" — satuan dipilih agar angkanya tetap pendek. */
export function bytes(value: number | null | undefined, base = MIB, unit = 'MiB'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const scaled = value / base;
  return `${count(scaled, scaled >= 100 ? 0 : 2)} ${unit}`;
}

export function gib(value: number | null | undefined): string {
  return bytes(value, GIB, 'GiB');
}

/** 46560000 ms → "12j 56m" (id) / "12h 56m" (en) */
export function duration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return '–';
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const [day, hour] = LOCALE === 'id-ID' ? ['h', 'j'] : ['d', 'h'];
  const parts: string[] = [];
  if (days) parts.push(`${days}${day}`);
  if (hours) parts.push(`${hours}${hour}`);
  if (!days && minutes) parts.push(`${minutes}m`);
  return parts.join(' ') || '<1m';
}

export function clockTime(epochSeconds: number | null | undefined): string {
  if (!epochSeconds) return '—';
  return new Date(epochSeconds * 1000).toLocaleTimeString(LOCALE, {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/** Panel menulis "2026-12-30 00:00:00 +0700"; tampilkan tanpa zona. */
export function banUntil(entry: { permanent?: boolean; expires?: string | null }): string {
  if (entry.permanent) return LOCALE === 'id-ID' ? 'Permanen' : 'Permanent';
  if (!entry.expires) return LOCALE === 'id-ID' ? 'Tanpa kedaluwarsa' : 'No expiry';
  return entry.expires.replace(/\s[+-]\d{4}$/, '').replace(/:00$/, '');
}

export function ratio(part: number | null | undefined, whole: number | null | undefined): number | null {
  if (part === null || part === undefined || whole === null || whole === undefined) return null;
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return null;
  return Math.max(0, Math.min(100, (part / whole) * 100));
}

export function clampPercent(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}
