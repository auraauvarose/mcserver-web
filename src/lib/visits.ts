/**
 * Lapor kunjungan ke /api/visit segera saat modul dievaluasi — tanpa jeda.
 *
 * Dedup hanya per pemuatan (sessionStorage), supaya pindah halaman di tab yang
 * sama tidak mengirim beruntun. Server tetap punya penjaga anti-spam sendiri.
 *
 * Yang dikirim cuma path dan referer; IP, lokasi, dan perangkat dibaca server
 * dari header Cloudflare, jadi peramban tidak bisa memalsukan IP. Kegagalan
 * diabaikan diam-diam — dasbor tetap jalan walau endpoint tidak ada.
 */
const KEY = 'mabarmc-visit';

export function reportVisit(): void {
  if (typeof window === 'undefined') return;

  try {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, '1');
  } catch {
    // Storage diblokir: tetap kirim, server yang menahan duplikat.
  }

  const referrer = document.referrer && !document.referrer.startsWith(location.origin)
    ? document.referrer
    : '';

  void fetch('/api/visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: location.pathname + location.search, referrer }),
    keepalive: true,
  }).catch(() => undefined);
}
