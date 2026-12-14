/**
 * Lapor satu kunjungan ke /api/visit setelah halaman tenang.
 *
 * Yang dikirim hanya path dan referer; IP, lokasi, dan perangkat dibaca server
 * dari header Cloudflare, jadi peramban tidak perlu (dan tidak bisa) memalsukan
 * IP. Server juga menahan duplikat per IP selama 6 jam.
 *
 * Kalau endpoint tidak ada (mis. `npm run dev` tanpa backend), kegagalan
 * diabaikan diam-diam — dasbor tetap berjalan normal.
 */
const DELAY_MS = 450;

export function reportVisit(): void {
  if (typeof window === 'undefined') return;
  const referrer = document.referrer && !document.referrer.startsWith(location.origin)
    ? document.referrer
    : '';

  window.setTimeout(() => {
    void fetch('/api/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: location.pathname + location.search, referrer }),
      keepalive: true,
    }).catch(() => undefined);
  }, DELAY_MS);
}
