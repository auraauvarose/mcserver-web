import { motion } from 'framer-motion';
import type { JSX } from 'react';
import { IconBan, IconServer } from './Icons';
import type { BanEntry, ServerProperties } from '../lib/types';
import { banUntil } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Panels.module.css';

interface BanListProps {
  bans: BanEntry[] | null;
}

export function BanList({ bans }: BanListProps): JSX.Element {
  return (
    <section className={shared.pane} aria-labelledby="ban-title">
      <header className={shared.paneHead}>
        <h2 id="ban-title" className={shared.paneTitle}>
          <IconBan aria-hidden="true" />
          Daftar ban aktif
        </h2>
        <span className={`${shared.tag} ${bans ? shared.tagLive : shared.tagWait}`}>
          {bans ? `${bans.length} aktif` : 'menunggu panel'}
        </span>
      </header>
      <div className={styles.body}>
        {bans === null ? (
          <p className={styles.empty}>
            Daftar ban dibaca dari banned-players.json lewat panel. Ban yang sudah kedaluwarsa tidak dihitung.
          </p>
        ) : bans.length === 0 ? (
          <p className={styles.empty}>Tidak ada pemain yang sedang diblokir.</p>
        ) : (
          <ul className={styles.list}>
            {bans.map((entry) => (
              <motion.li
                key={`${entry.name}-${entry.expires ?? 'permanen'}-${entry.reason ?? ''}`}
                className={styles.item}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
              >
                <div className={styles.rowTop}>
                  <span className={styles.name}>{entry.name}</span>
                  <span className={styles.until}>{banUntil(entry)}</span>
                </div>
                {entry.reason ? <p className={styles.reason}>{entry.reason}</p> : null}
              </motion.li>
            ))}
          </ul>
        )}
      </div>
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

interface ConfigListProps {
  properties: ServerProperties | null;
}

export function ConfigList({ properties }: ConfigListProps): JSX.Element {
  const rows = properties
    ? LABELS.filter(([key]) => {
        const value = properties[key];
        return value !== undefined && value !== '';
      })
    : [];

  return (
    <section className={shared.pane} aria-labelledby="config-title">
      <header className={shared.paneHead}>
        <h2 id="config-title" className={shared.paneTitle}>
          <IconServer aria-hidden="true" />
          Konfigurasi server
        </h2>
        <span className={shared.tag}>server.properties</span>
      </header>
      <div className={styles.body}>
        {properties === null ? (
          <p className={styles.empty}>
            Dibaca dari server.properties lewat panel. Kata sandi RCON dan nilai sensitif lain tidak ditampilkan.
          </p>
        ) : (
          <dl className={styles.config}>
            {rows.map(([key, label]) => (
              <Row key={key} label={label} value={String(properties[key])} />
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}
