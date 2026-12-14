import { useMemo, useRef, useState } from 'react';
import { Icon } from './Icons';
import type { LogKind } from '../lib/types';
import type { LogItem } from '../hooks/useServerStream';
import shared from '../styles/shared.module.css';
import styles from './ConsoleRoom.module.css';

const KINDS: Array<LogKind | ''> = ['', 'Masuk', 'Keluar', 'Info', 'Warn', 'Error', 'Lainnya'];

interface ConsoleRoomProps {
  lines: LogItem[];
  source: string;
  full: boolean;
  notice: string;
}

export function ConsoleRoom({ lines, source, full, notice }: ConsoleRoomProps) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<LogKind | ''>('');
  const [limit, setLimit] = useState(100);
  const list = useRef<HTMLUListElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!full || (!needle && !kind)) return lines;
    return lines.filter(line => {
      const type = line.action ?? line.kind;
      if (kind && type !== kind) return false;
      return `${line.time} ${type} ${line.message} ${line.player ?? ''}`.toLowerCase().includes(needle);
    });
  }, [lines, full, kind, query]);
  const rows = filtered.slice(-(full ? limit : 7)).reverse();

  function resetPage() {
    setLimit(100);
    list.current?.scrollTo(0, 0);
  }

  return (
    <section className={shared.pane} aria-labelledby="console-title">
      <div className={shared.paneHead}>
        <h2 id="console-title" className={shared.paneTitle}>
          <Icon name="terminal" />Log server <span className={shared.tag}>{source}</span>
        </h2>
        {!full && <a className={shared.link} href="#log-server">Lihat semua <Icon name="next" /></a>}
        {full && scrolled && (
          <button type="button" className={shared.link} onClick={() => list.current?.scrollTo(0, 0)}>Ke baris terbaru</button>
        )}
      </div>
      {full && (
        <div className={styles.controls}>
          <label>Cari log
            <input type="search" value={query} maxLength={100} autoComplete="off" placeholder="Nama pemain atau pesan"
              onChange={event => { setQuery(event.target.value); resetPage(); }} />
          </label>
          <label>Jenis
            <select value={kind} onChange={event => { setKind(event.target.value as LogKind | ''); resetPage(); }}>
              {KINDS.map(option => <option key={option} value={option}>{option || 'Semua'}</option>)}
            </select>
          </label>
        </div>
      )}
      {notice && <p className={shared.empty}>{notice}</p>}
      {rows.length > 0 ? (
        <ul className={styles.log} data-full={full} ref={list} tabIndex={full ? 0 : undefined}
          aria-label="Pesan server, terbaru di atas" onScroll={event => setScrolled(event.currentTarget.scrollTop > 24)}>
          {rows.map(line => (
            <li key={line.uid}>
              <time>{line.time || '--:--:--'}</time>
              <b data-kind={line.action ?? line.kind}>{line.action ?? line.kind}</b>
              <span>{line.player && line.action ? (
                <><strong>{line.player}</strong>{line.action === 'Masuk' ? ' bergabung ke server.' : ' keluar dari server.'}</>
              ) : line.message}</span>
            </li>
          ))}
        </ul>
      ) : lines.length || !notice ? (
        <p className={shared.empty}>{lines.length ? 'Tidak ada log yang cocok. Ubah kata kunci atau jenis.' : 'Server belum menulis pesan.'}</p>
      ) : null}
      {full && rows.length < filtered.length && (
        <button type="button" className={styles.more} onClick={() => setLimit(limit + 100)}>Tampilkan lagi</button>
      )}
      {lines.length > 0 && <p className={styles.footer} role="status">{rows.length} dari {filtered.length} baris · Terbaru di atas · {source}</p>}
    </section>
  );
}
