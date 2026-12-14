import type { JSX } from 'react';
import { IconCpu } from './Icons';
import { CountUp, Gauge } from './Gauge';
import type { ServerSnapshot } from '../lib/types';
import { count, gib, ratio } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Resources.module.css';

interface ResourcesProps {
  snapshot: ServerSnapshot | null;
}

const MIB = 1024 * 1024;

/** Pemakaian CPU, RAM, disk, dan jaringan dari panel. */
export function Resources({ snapshot }: ResourcesProps): JSX.Element {
  const live = Boolean(snapshot?.key_ok && snapshot.resources);
  const usage = snapshot?.resources?.resources;
  const limits = snapshot?.resources?.limits;
  const cpuPercent = snapshot?.stats?.cpu_pct ?? null;

  // Batas datang dari stats (panel Solare tidak mengirim objek limits).
  const memoryMax = snapshot?.stats?.memory_limit_bytes ?? (limits?.memory ? limits.memory * MIB : null);
  const diskMax = snapshot?.stats?.disk_limit_bytes ?? (limits?.disk ? limits.disk * MIB : null);
  const cpuLimit = snapshot?.stats?.cpu_limit ?? limits?.cpu ?? null;
  const rx = usage?.network_rx_bytes ?? null;
  const tx = usage?.network_tx_bytes ?? null;
  const networkTotal = rx === null && tx === null ? null : (rx ?? 0) + (tx ?? 0);

  const tone = cpuPercent === null ? 'grass' : cpuPercent >= 85 ? 'red' : cpuPercent >= 60 ? 'gold' : 'grass';

  return (
    <section className={styles.section} aria-labelledby="resources-title">
      <header className={styles.head}>
        <h2 id="resources-title" className={styles.title}>
          <IconCpu aria-hidden="true" />
          Pemakaian server
        </h2>
        <span className={`${shared.tag} ${live ? shared.tagLive : shared.tagWait}`}>
          {live ? 'panel · live' : 'panel · tertunda'}
        </span>
      </header>

      {live ? (
        <div className={styles.grid}>
          <Gauge
            label="CPU"
            value={cpuPercent === null ? '—' : `${count(cpuPercent, 1)}%`}
            detail={cpuLimit ? `Batas ${cpuLimit}% CPU` : 'Persen dari satu inti CPU'}
            percent={cpuPercent}
            tone={tone}
          />
          <Gauge
            label="RAM"
            value={<CountUp value={usage?.memory_bytes ?? null} format={(v) => gib(v)} />}
            detail={memoryMax ? `dari ${gib(memoryMax)}` : 'Batas memori tidak dilaporkan panel'}
            percent={ratio(usage?.memory_bytes ?? null, memoryMax)}
            tone="sky"
          />
          <Gauge
            label="Disk"
            value={<CountUp value={usage?.disk_bytes ?? null} format={(v) => gib(v)} />}
            detail={diskMax ? `dari ${gib(diskMax)}` : 'Batas disk tidak dilaporkan panel'}
            percent={ratio(usage?.disk_bytes ?? null, diskMax)}
            tone="gold"
          />
          <Gauge
            label="Jaringan"
            value={
              networkTotal === null
                ? '—'
                : networkTotal < MIB
                  ? `${count(networkTotal / 1024, 0)} KiB`
                  : `${count(networkTotal / MIB, 1)} MiB`
            }
            detail={
              networkTotal === null
                ? 'Menunggu data panel'
                : `Turun ${count((rx ?? 0) / MIB, 1)} · naik ${count((tx ?? 0) / MIB, 1)} MiB`
            }
            percent={networkTotal ? ((rx ?? 0) / networkTotal) * 100 : null}
            tone="sky"
          />
        </div>
      ) : (
        <p className={styles.note}>
          {snapshot?.panel_error
            ? `Panel menjawab: ${snapshot.panel_error}. Angka pemakaian muncul setelah kunci panel terpasang.`
            : 'Menunggu kunci panel. Status publik tetap berjalan tanpa kunci.'}
        </p>
      )}
    </section>
  );
}
