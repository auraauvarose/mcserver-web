/**
 * Kamus dua bahasa (id/en). Setiap entri berpasangan [Indonesia, Inggris] supaya
 * tidak mungkin ada kunci yang tertinggal di satu bahasa saja.
 *
 * Modul ini sengaja bebas React: parser di lib/local.ts memakainya, dan uji Node
 * tidak perlu memuat React. Komponen memakai hook di lib/useT.ts.
 */
import { setLocale } from './format.ts';

export type Lang = 'id' | 'en';

const STRINGS = {
  // Kepala halaman
  menuSummary: ['Ringkasan', 'Summary'],
  menuPlayers: ['Pemain', 'Players'],
  menuBans: ['Daftar ban', 'Ban list'],
  menuLog: ['Log server', 'Server log'],
  menuMusic: ['Musik', 'Music'],
  titleSummary: ['Ringkasan', 'Summary'],
  titlePlayers: ['Pemain', 'Players'],
  titleBans: ['Daftar ban', 'Ban list'],
  titleLog: ['Log server', 'Server log'],
  titleMusic: ['Musik Minecraft', 'Minecraft music'],
  skipToContent: ['Lewati ke isi', 'Skip to content'],
  brandSub: ['DASBOR SERVER', 'SERVER DASHBOARD'],
  brandLabel: ['MabarMC — ringkasan', 'MabarMC — summary'],
  mainMenu: ['Menu utama', 'Main menu'],
  openMenu: ['Buka menu', 'Open menu'],
  closeMenu: ['Tutup menu', 'Close menu'],
  pages: ['Halaman', 'Pages'],
  langLabel: ['Bahasa', 'Language'],
  langId: ['Indonesia', 'Indonesian'],
  langEn: ['Inggris', 'English'],

  // Status panel di bilah samping
  panelState: ['Panel: {state}', 'Panel: {state}'],
  panelLive: ['Altare · langsung', 'Altare · live'],
  panelDelayed: ['Altare · tertunda', 'Altare · delayed'],
  panelReject: ['Altare menolak kunci', 'Altare rejected the key'],
  panelNoKey: ['Altare belum diatur', 'Altare not configured yet'],
  panelAsleep: ['Server tidur · join untuk membangunkan', 'Server asleep · join to wake it'],
  connecting: ['Menghubungkan', 'Connecting'],
  localNotice: ['Sebagian data berasal dari file lokal.', 'Some data comes from local files.'],

  // Banner
  checking: ['Memeriksa', 'Checking'],
  unknown: ['Belum pasti', 'Not sure'],
  copied: ['Tersalin', 'Copied'],
  copyHint: ['Pilih Salin atau tekan Ctrl+C.', 'Select it and press Ctrl+C.'],
  copyIp: ['Salin IP', 'Copy IP'],
  copyBedrock: ['Salin Bedrock', 'Copy Bedrock'],
  regionLabel: ['Singapura', 'Singapore'],
  connectionAria: ['Koneksi server', 'Server connection'],

  // Papan angka
  tilesAria: ['Ringkasan server', 'Server summary'],
  playersOnline: ['Pemain online', 'Players online'],
  bansActive: ['Ban aktif', 'Active bans'],
  bansActiveLocal: ['Ban aktif · lokal', 'Active bans · local'],
  importData: ['Impor data', 'Import data'],
  serverVersion: ['Versi server', 'Server version'],
  checkingEllipsis: ['Memeriksa…', 'Checking…'],
  lastCheck: ['Cek terakhir', 'Last check'],
  refreshAria: ['Cek ulang status server', 'Refresh server status'],

  // Konsol & log
  logTitle: ['Log server', 'Server log'],
  logSourceArchive: ['Log Altare', 'Altare log'],
  logSourceLocal: ['Log lokal', 'Local log'],
  viewAll: ['Lihat semua', 'View all'],
  toLatest: ['Ke baris terbaru', 'To newest line'],
  searchLog: ['Cari log', 'Search log'],
  searchPlaceholder: ['Nama pemain atau pesan', 'Player name or message'],
  kindLabel: ['Jenis', 'Kind'],
  kindAll: ['Semua', 'All'],
  kindMasuk: ['Masuk', 'Joined'],
  kindKeluar: ['Keluar', 'Left'],
  kindInfo: ['Info', 'Info'],
  kindWarn: ['Warn', 'Warn'],
  kindError: ['Error', 'Error'],
  kindOther: ['Lainnya', 'Other'],
  joinedServer: ['bergabung ke server.', 'joined the server.'],
  leftServer: ['keluar dari server.', 'left the server.'],
  logListAria: ['Pesan server, terbaru di atas', 'Server messages, newest on top'],
  noMatch: ['Tidak ada log yang cocok. Ubah kata kunci atau jenis.', 'No matching log lines. Change the keyword or kind.'],
  noMessages: ['Server belum menulis pesan.', 'The server has not written any messages yet.'],
  showMore: ['Tampilkan lagi', 'Show more'],
  logFooter: ['{shown} dari {total} baris · Terbaru di atas · {source}', '{shown} of {total} lines · Newest on top · {source}'],
  refreshLog: ['Muat ulang', 'Reload'],

  // Pemain & ban
  checkingPlayers: ['Memeriksa pemain…', 'Checking players…'],
  noStatus: ['Status belum tersedia. Coba cek ulang.', 'Status unavailable. Try checking again.'],
  serverOffline: ['Server sedang offline.', 'The server is offline.'],
  noneOnline: ['Belum ada pemain online.', 'No players online yet.'],
  partialNames: ['Server mungkin hanya membagikan sebagian nama.', 'The server may only share some names.'],
  hiddenNames: ['Server tidak membagikan nama pemain.', 'The server does not share player names.'],
  playerCount: ['{n} online', '{n} online'],
  playerCountMax: ['{n} online dari {max} slot', '{n} online of {max} slots'],
  playerActivity: ['Aktivitas pemain', 'Player activity'],
  activityNote: ['Maksimal 100 aktivitas terbaru dari log, bukan daftar pemain online.', 'At most 100 recent activities from the log, not the list of online players.'],
  noActivity: ['Belum ada catatan masuk atau keluar. Impor log untuk melihat riwayat.', 'No join or leave records yet. Import a log to see the history.'],
  activeBans: ['Daftar ban aktif', 'Active bans'],
  importFile: ['Impor file', 'Import file'],
  readingBans: ['Membaca daftar ban…', 'Reading the ban list…'],
  bansNoPanel: ['Panel belum menyediakan daftar ban. Impor banned-players.json dari folder utama server.', 'The panel does not provide a ban list. Import banned-players.json from the server root folder.'],
  localFile: ['File lokal', 'Local file'],
  panelSolare: ['Berkas Altare', 'Altare files'],
  bansCount: ['{n} pemain dengan ban aktif.', '{n} players with active bans.'],
  noBanned: ['Tidak ada pemain yang diblokir.', 'No players are blocked.'],
  expiredIgnored: ['Ban kedaluwarsa tidak dihitung.', 'Expired bans are not counted.'],

  // Konfigurasi server
  serverConfig: ['Konfigurasi server', 'Server configuration'],
  noConfig: ['Panel belum mengirim konfigurasi. Coba cek ulang nanti.', 'The panel has not sent any configuration. Check again later.'],
  cfgOnlineMode: ['Verifikasi nama (online-mode)', 'Name verification (online-mode)'],
  cfgMaxPlayers: ['Slot maksimum', 'Max slots'],
  cfgDifficulty: ['Kesulitan', 'Difficulty'],
  cfgGamemode: ['Mode permainan', 'Game mode'],
  cfgPvp: ['PvP', 'PvP'],
  cfgHardcore: ['Hardcore', 'Hardcore'],
  cfgWhitelist: ['Whitelist', 'Whitelist'],
  cfgLevelName: ['Nama dunia', 'World name'],
  cfgViewDistance: ['Jarak pandang', 'View distance'],
  cfgSimulationDistance: ['Jarak simulasi', 'Simulation distance'],

  // Sumber daya
  resourcesTitle: ['Sumber daya', 'Resources'],
  loadingState: ['Memuat', 'Loading'],
  delayedState: ['Tertunda', 'Delayed'],
  archiveState: ['Menunggu data Altare', 'Waiting for Altare data'],
  uptime: ['Waktu aktif', 'Uptime'],
  network: ['Jaringan', 'Network'],
  readingUsage: ['Membaca pemakaian server…', 'Reading server usage…'],
  panelNoResponse: ['Altare tidak merespons. Coba cek ulang status server.', 'Altare is not responding. Try refreshing the server status.'],
  panelNoUsage: ['Altare belum mengumpulkan data pemakaian. Angka muncul setelah server sempat berjalan.', 'Altare has not collected usage data yet. Numbers appear after the server has been running.'],

  // Musik
  musicTitle: ['Musik Minecraft', 'Minecraft music'],
  musicIntro: ['Lagu asli C418 dari akun resminya. Pemutar dimuat dari SoundCloud saat kamu menekan putar.', 'Original C418 tracks from his official account. The player loads from SoundCloud when you press play.'],
  chooseAlbum: ['Pilih album', 'Choose album'],
  playerTitle: ['Pemutar SoundCloud {album} oleh C418', 'SoundCloud player {album} by C418'],
  openAlbum: ['Buka album penuh di SoundCloud', 'Open the full album on SoundCloud'],
  c418Bandcamp: ['Bandcamp milik C418', 'C418 on Bandcamp'],
  musicCredit: ['Musik © C418. Situs ini hanya menanam pemutar resmi dan tidak menyimpan salinan audio.', 'Music © C418. This site only embeds the official player and stores no audio copies.'],

  // Impor berkas
  importLog: ['Impor log', 'Import log'],
  importBans: ['Impor ban', 'Import bans'],
  importLogAria: ['Impor log server', 'Import server log'],
  importBansAria: ['Impor banned-players.json', 'Import banned-players.json'],
  errLogType: ['Pilih file .log atau .txt dari folder logs.', 'Choose a .log or .txt file from the logs folder.'],
  logLoaded: ['{n} baris log dimuat.', '{n} log lines loaded.'],
  errBanType: ['Pilih banned-players.json maksimal 1 MiB.', 'Choose a banned-players.json file of 1 MiB or less.'],
  bansUpdated: ['Daftar diperbarui. {n} pemain dengan ban aktif.', 'List updated. {n} players with active bans.'],
  errRead: ['File gagal dibaca. Pilih ulang file.', 'The file could not be read. Choose it again.'],

  // Parser (lib/local.ts)
  errLogFormat: ['Format log tidak dikenali. Pilih logs/latest.log dari Paper.', 'Unrecognised log format. Choose logs/latest.log from Paper.'],
  errBanFormat: ['Format ban tidak valid. Pilih banned-players.json dari Paper.', 'Invalid ban format. Choose banned-players.json from Paper.'],
  errBanJson: ['JSON tidak valid. Unduh ulang banned-players.json.', 'Invalid JSON. Download banned-players.json again.'],

  // Lain-lain
  pauseAnim: ['Jeda animasi', 'Pause animation'],
  resumeAnim: ['Lanjutkan animasi', 'Resume animation'],
  footerNote: ['Status publik mcsrvstat (cache 5 menit) · log dibaca dari Altare tiap 20 detik · halaman ini publik', 'Public mcsrvstat status (5-minute cache) · log read from Altare every 20 seconds · this page is public'],
} as const;

export type TranslationKey = keyof typeof STRINGS;

const BASE = 0;
const STORE_KEY = 'mabarmc-lang';
// Di Node (uji parser) tidak ada window: bahasa tetap 'id' dan tanpa localStorage.
const browser = typeof window !== 'undefined';
const listeners = new Set<() => void>();

function read(): Lang {
  if (!browser) return 'id';
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // localStorage diblokir (mode privat): pakai bahasa peramban.
  }
  const nav = typeof navigator === 'undefined' ? '' : navigator.language ?? '';
  return nav.toLowerCase().startsWith('en') ? 'en' : 'id';
}

let lang: Lang = read();

function apply() {
  setLocale(lang === 'en' ? 'en-US' : 'id-ID');
  if (!browser) return;
  try {
    localStorage.setItem(STORE_KEY, lang);
    document.documentElement.lang = lang;
  } catch {
    // Tanpa localStorage pun bahasa tetap berlaku untuk sesi ini.
  }
}

apply();

export const getLang = (): Lang => lang;

export function setLang(next: Lang): void {
  if (next === lang) return;
  lang = next;
  apply();
  listeners.forEach(fn => fn());
}

export function subscribeLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key: TranslationKey, vars?: Record<string, string | number>): string {
  const text: string = STRINGS[key][lang === 'id' ? BASE : 1];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}