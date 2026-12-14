import { Fragment } from 'react';
import { Icon } from './Icons';
import type { BanEntry, PublicStatus, ServerProperties } from '../lib/types';
import type { LogItem } from '../hooks/useServerStream';
import { banUntil } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Panels.module.css';

export function Players({ status, loading, lines, source }: {
  status: PublicStatus | null; loading: boolean; lines: LogItem[]; source: string;
}) {
  const players = status?.online ? status.players : null;
  const names = (players?.list ?? []).filter(player => player?.name).slice(0, 200);
  const events = lines.filter(line => line.player && line.action).slice(-100).reverse();
  const note = !status ? (loading ? 'Memeriksa pemain…' : 'Status belum tersedia. Coba cek ulang.')
    : !status.online ? 'Server sedang offline.'
    : players?.online === 0 ? 'Belum ada pemain online.'
    : names.length ? 'Server mungkin hanya membagikan sebagian nama.' : 'Server tidak membagikan nama pemain.';

  return (
    <>
      <section className={shared.pane} aria-labelledby="players-title">
        <div className={shared.paneHead}>
          <h2 className={shared.paneTitle} id="players-title"><Icon name="users" />Pemain online</h2>
          {players?.online != null && <span className={shared.note}>{players.online} online{players.max != null && ` dari ${players.max} slot`}</span>}
        </div>
        <ul className={styles.records}>
          {names.map((player, index) => <li key={player.uuid ?? index}><strong>{player.name}</strong></li>)}
        </ul>
        <p className={shared.empty}>{note}</p>
      </section>
      <section className={shared.pane} aria-labelledby="activity-title">
        <div className={shared.paneHead}>
          <h2 id="activity-title">Aktivitas pemain</h2><span className={shared.tag}>{source}</span>
        </div>
        <ul className={styles.records}>
          {events.map(line => <li key={line.uid}><strong>{line.player}</strong><span>{line.action}</span><time>{line.time}</time></li>)}
        </ul>
        <p className={shared.empty}>{events.length ? 'Maksimal 100 aktivitas terbaru dari log, bukan daftar pemain online.'
          : 'Belum ada catatan masuk atau keluar. Impor log untuk melihat riwayat.'}</p>
      </section>
    </>
  );
}

export function BanList({ bans, local, loading, onImport }: {
  bans: BanEntry[] | null; local: boolean; loading: boolean; onImport: () => void;
}) {
  return (
    <section className={shared.pane} aria-labelledby="ban-title">
      <div className={shared.paneHead}>
        <h2 id="ban-title" className={shared.paneTitle}><Icon name="ban" />Daftar ban aktif</h2>
        <button type="button" onClick={onImport}>Impor file</button>
      </div>
      <p className={shared.empty}>
        {bans === null ? (loading ? 'Membaca daftar ban…' : <>Panel belum menyediakan daftar ban. Impor <code>banned-players.json</code> dari folder utama server.</>) : (
          <>{local ? 'File lokal' : 'Panel Solare'} · {bans.length ? `${bans.length} pemain dengan ban aktif.` : 'Tidak ada pemain yang diblokir.'} Ban kedaluwarsa tidak dihitung.</>
        )}
      </p>
      <ul className={styles.records}>
        {bans?.map((entry, index) => (
          <li key={`${entry.name}-${index}`}>
            <strong>{entry.name}</strong>{entry.reason && <span>{entry.reason}</span>}<small>{banUntil(entry)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

const LABELS: Array<[keyof ServerProperties, string]> = [
  ['online_mode', 'Verifikasi nama (online-mode)'],
  ['max_players', 'Slot maksimum'],
  ['difficulty', 'Kesulitan'],
  ['gamemode', 'Mode permainan'],
  ['pvp', 'PvP'],
  ['hardcore', 'Hardcore'],
  ['white_list', 'Whitelist'],
  ['level_name', 'Nama dunia'],
  ['view_distance', 'Jarak pandang'],
  ['simulation_distance', 'Jarak simulasi'],
];

export function ConfigList({ properties }: { properties: ServerProperties | null }) {
  const rows = LABELS.filter(([key]) => properties?.[key] != null && properties[key] !== '');
  return (
    <details className={styles.config}>
      <summary>Konfigurasi server</summary>
      {properties && rows.length ? (
        <dl>
          {rows.map(([key, label]) => <Fragment key={key}><dt>{label}</dt><dd>{String(properties[key])}</dd></Fragment>)}
        </dl>
      ) : <p className={shared.empty}>Panel belum mengirim konfigurasi. Coba cek ulang nanti.</p>}
    </details>
  );
}
