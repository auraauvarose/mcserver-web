import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { JSX } from 'react';
import { IconConsole, IconSearch } from './Icons';
import type { LogKind } from '../lib/types';
import type { LogItem } from '../hooks/useServerStream';
import shared from '../styles/shared.module.css';
import styles from './ConsoleRoom.module.css';

const KINDS: Array<LogKind | ''> = ['', 'Masuk', 'Keluar', 'Info', 'Warn', 'Error', 'Lainnya'];

interface ConsoleRoomProps {
  lines: LogItem[];
  address: string | null;
  live: boolean;
}

/** Konsol langsung: baris baru masuk dengan gerakan pendek, lalu menempel di bawah. */
export function ConsoleRoom({ lines, address, live }: ConsoleRoomProps): JSX.Element {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<LogKind | ''>('');
  const [stuck, setStuck] = useState(true);
  const logRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return lines.filter((line) => {
      if (kind && line.kind !== kind) return false;
      if (!needle) return true;
      return `${line.time} ${line.message} ${line.player ?? ''} ${line.action ?? ''}`.toLowerCase().includes(needle);
    });
  }, [lines, kind, query]);

  useEffect(() => {
    if (!stuck) return;
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [filtered.length, stuck]);

  const onScroll = () => {
    const node = logRef.current;
    if (!node) return;
    setStuck(node.scrollHeight - node.scrollTop - node.clientHeight < 24);
  };

  const jumpToLatest = () => {
    const node = logRef.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    setStuck(true);
  };

  return (
    <section className={styles.section} aria-labelledby="console-title">
      <header className={styles.head}>
        <h2 id="console-title" className={styles.title}>
          <IconConsole aria-hidden="true" />
          Konsol langsung
        </h2>
        <span className={`${shared.tag} ${live ? shared.tagLive : shared.tagWait}`}>
          {live ? 'terhubung' : address ? 'menunggu data' : 'alamat belum diatur'}
        </span>
      </header>

      <div className={styles.controls}>
        <label className={`${styles.field} ${styles.search}`}>
          Cari di konsol
          <IconSearch aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nama pemain, pesan, atau jam"
            maxLength={80}
            autoComplete="off"
          />
        </label>
        <label className={`${styles.field} ${styles.kind}`}>
          Jenis pesan
          <select value={kind} onChange={(event) => setKind(event.target.value as LogKind | '')}>
            {KINDS.map((option) => (
              <option key={option || 'semua'} value={option}>
                {option || 'Semua jenis'}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={`${styles.log} ${shared.scrollbar}`} ref={logRef} onScroll={onScroll} role="log" aria-live="polite">
        {filtered.length === 0 ? (
          <p className={styles.empty}>
            {lines.length === 0
              ? 'Belum ada baris konsol. Data muncul begitu panel tersambung dan server menulis log baru.'
              : 'Tidak ada baris yang cocok dengan filter ini.'}
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {filtered.map((line) => (
              <motion.div
                key={line.uid}
                className={styles.row}
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 0.9, 0.28, 1] }}
                layout={!reduce}
              >
                <time className={styles.time}>{line.time || '--:--:--'}</time>
                <span className={`${styles.level} ${styles[line.action ?? line.kind] ?? ''}`}>
                  {line.action ?? line.kind}
                </span>
                <span className={styles.message}>
                  {line.player && line.action ? (
                    <>
                      <b>{line.player}</b>
                      {line.action === 'Masuk' ? ' bergabung ke server' : ' keluar dari server'}
                    </>
                  ) : (
                    line.message
                  )}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <div className={styles.footer}>
        <p className={shared.note}>
          {filtered.length === lines.length
            ? `${lines.length} baris tersimpan di tab ini`
            : `${filtered.length} dari ${lines.length} baris cocok`}
        </p>
        {!stuck && filtered.length ? (
          <button type="button" className={styles.jump} onClick={jumpToLatest}>
            Ke baris terbaru
          </button>
        ) : null}
      </div>
    </section>
  );
}
