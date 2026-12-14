import { motion } from 'framer-motion';
import type { JSX, ReactNode } from 'react';
import { IconBan, IconClock, IconCube, IconServer } from './Icons';
import type { ServerSnapshot } from '../lib/types';
import { clockTime, integer } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Tiles.module.css';

interface TilesProps {
  snapshot: ServerSnapshot | null;
  onNeedPanelKey: () => void;
}

/** Baris angka utama: pemain, ban, versi, dan kesegaran data. */
export function Tiles({ snapshot, onNeedPanelKey }: TilesProps): JSX.Element {
  const online = snapshot?.status?.online === true;
  const players = online ? snapshot?.status?.players?.online : null;
  const max = online ? snapshot?.status?.players?.max : null;
  const bans = snapshot?.bans ?? null;
  const version = snapshot?.status?.version;
  const software = snapshot?.status?.software;
  const fresh = snapshot?.key_ok;

  return (
    <motion.section
      className={styles.tiles}
      aria-label="Angka utama server"
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
    >
      <Tile
        icon={<IconCube aria-hidden="true" />}
        label="Pemain online"
        value={players === null ? '—' : integer(players)}
        suffix={max ? `/ ${max}` : undefined}
        note={online ? (players === 0 ? 'Tidak ada pemain sekarang' : 'Server melaporkan daftar pemain') : 'Menunggu ping publik'}
      />
      <Tile
        icon={<IconBan aria-hidden="true" />}
        label="Ban aktif"
        value={bans === null ? '—' : integer(bans.length)}
        note={bans === null ? 'Perlu kunci panel' : bans.length ? 'Ban kedaluwarsa tidak dihitung' : 'Tidak ada ban aktif'}
        action={bans === null ? { label: 'Cara mengaktifkan', onClick: onNeedPanelKey } : undefined}
      />
      <Tile
        icon={<IconServer aria-hidden="true" />}
        label="Versi server"
        value={version ? `${software ? `${software} ` : ''}${version}` : '—'}
        note={version ? 'Dari ping publik' : 'Belum ada laporan versi'}
        compact
      />
      <Tile
        icon={<IconClock aria-hidden="true" />}
        label="Data panel"
        value={fresh ? 'Live' : 'Tertunda'}
        note={fresh ? `Cek ${clockTime(snapshot?.status_at)}` : snapshot?.panel_error ?? 'Menunggu kunci panel'}
        tag={fresh ? { text: 'live', kind: 'live' } : { text: 'tertunda', kind: 'wait' }}
      />
    </motion.section>
  );
}

interface TileProps {
  icon: ReactNode;
  label: string;
  value: string;
  suffix?: string;
  note: string;
  compact?: boolean;
  tag?: { text: string; kind: 'live' | 'wait' };
  action?: { label: string; onClick: () => void };
}

function Tile({ icon, label, value, suffix, note, compact, tag, action }: TileProps): JSX.Element {
  return (
    <motion.article
      className={styles.tile}
      variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.42, ease: [0.22, 0.9, 0.28, 1] }}
      whileHover={{ y: -3 }}
    >
      <header className={styles.tileHead}>
        <span className={styles.tileIcon}>{icon}</span>
        <h3>{label}</h3>
        {tag ? (
          <span className={`${shared.tag} ${tag.kind === 'live' ? shared.tagLive : shared.tagWait}`}>{tag.text}</span>
        ) : null}
      </header>
      <p className={`${styles.tileValue} ${compact ? styles.compactValue : ''}`}>
        {value}
        {suffix ? <small>{suffix}</small> : null}
      </p>
      <p className={styles.tileNote}>{note}</p>
      {action ? (
        <button type="button" className={styles.tileAction} onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </motion.article>
  );
}
