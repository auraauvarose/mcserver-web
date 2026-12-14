import { motion, useReducedMotion } from 'framer-motion';
import type { JSX } from 'react';
import { IconAlert, IconCheck, IconCopy, IconCube, IconSpin } from './Icons';
import { PixelScene } from './PixelScene';
import type { ConnectionState, ServerSnapshot } from '../lib/types';
import { clockTime } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Banner.module.css';

interface BannerProps {
  snapshot: ServerSnapshot | null;
  connection: ConnectionState;
  onCopy: () => void;
  copied: boolean;
}

const connectionLabel: Record<ConnectionState['phase'], string> = {
  connecting: 'Menyambung ke layanan',
  live: 'Aliran langsung',
  error: 'Aliran terputus',
};

export function Banner({ snapshot, connection, onCopy, copied }: BannerProps): JSX.Element {
  const reduce = useReducedMotion();
  const online = snapshot?.status?.online === true;
  const offline = snapshot?.status?.online === false;
  const state = online ? 'on' : offline ? 'off' : 'wait';
  const label = online ? 'Online' : offline ? 'Offline' : 'Belum pasti';

  const players = online ? snapshot?.status?.players?.online : null;
  const max = online ? snapshot?.status?.players?.max : null;

  return (
    <section className={styles.banner} aria-labelledby="hero-title">
      <PixelScene />
      <div className={styles.veil} aria-hidden="true" />

      <div className={styles.copy}>
        <motion.header
          className={styles.head}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 0.9, 0.28, 1] }}
        >
          <span className={styles.kicker}>
            <IconCube aria-hidden="true" />
            Server Minecraft
          </span>
          <h1 id="hero-title" className={styles.title}>
            Aura
          </h1>
          <p className={styles.meta}>
            <span className={styles.state}>
              <span className={`${styles.beacon} ${styles[state]}`} aria-hidden="true" />
              {label}
            </span>
            <span className={styles.divider} aria-hidden="true" />
            <span>Java Edition</span>
            <span className={styles.divider} aria-hidden="true" />
            <span>{snapshot?.address ?? 'alamat belum diatur'}</span>
          </p>
        </motion.header>

        <motion.div
          className={styles.actions}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 0.9, 0.28, 1] }}
        >
          <button type="button" className={styles.copy} onClick={onCopy} disabled={!snapshot?.address}>
            {copied ? <IconCheck aria-hidden="true" /> : <IconCopy aria-hidden="true" />}
            {copied ? 'Tersalin' : 'Salin alamat server'}
          </button>
          <span
            className={`${shared.tag} ${
              connection.phase === 'live' ? shared.tagLive : connection.phase === 'error' ? shared.tagOff : shared.tagWait
            }`}
            title={`Percobaan koneksi ke-${connection.attempt}`}
          >
            {connection.phase === 'live' ? (
              <IconSpin className={styles.spin} aria-hidden="true" />
            ) : (
              <IconAlert aria-hidden="true" />
            )}
            {connectionLabel[connection.phase]}
          </span>
        </motion.div>

        <motion.dl
          className={styles.facts}
          initial={reduce ? false : 'hidden'}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }}
        >
          <Fact label="Pemain sekarang" value={players === null ? '—' : String(players)} suffix={max ? `/ ${max}` : ''} />
          <Fact label="Cek status" value={clockTime(snapshot?.status_at)} />
          <Fact label="Baris konsol" value={String(snapshot?.log_lines?.length ?? 0)} />
        </motion.dl>
      </div>
    </section>
  );
}

function Fact({ label, value, suffix }: { label: string; value: string; suffix?: string }): JSX.Element {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={styles.fact}
      variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
      transition={{ duration: reduce ? 0 : 0.35 }}
    >
      <dt>{label}</dt>
      <dd>
        {value}
        {suffix ? <small>{suffix}</small> : null}
      </dd>
    </motion.div>
  );
}
