import type { JSX } from 'react';
import { IconCpu } from './Icons';
import { CountUp, Gauge } from './Gauge';
import type { ServerSnapshot } from '../lib/types';
import { gib, ratio } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Resources.module.css';

interface ResourcesProps {
  snapshot: ServerSnapshot | null;
}

/** Pemakaian CPU, RAM, disk, dan jaringan dari panel. */
export function Resources({ snapshot }: ResourcesProps): JSX.Element {
  const live = Boolean(snapshot?.key_ok && snapshot.resources);
  const usage = snapshot?.resources?.resources;
  const limits = snapshot?.resources?.limits;
  const cpuPercent = snapshot?.stats?.cpu_pct ?? null;

  const memoryMax = limits?.memory ? limits.memory * 1024 * 1024 : null;
  const diskMax = limits?.disk ? limits.disk * 1024 * 1024 : null;
  const networkTotal =
    usage?.network_rx_bytes !== undefined && usage?.network_tx_bytes !== undefined
      ? usage.network_rx_bytes + usage.network_tx_bytes
      : null;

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
            value={cpuPercent === null ? '—' : `${cpuPercent.toFixed(1)}%`}
            detail={limits?.cpu ? `Batas ${limits.cpu}% CPU` : 'Batas CPU tidak dilaporkan'}
            percent={cpuPercent}
            tone={tone === 'grass' ? 'grass' : tone}
          />
          <Gauge
            label="RAM"
            value={usage?.memory_bytes === undefined ? '—' : <CountUp value={usage.memory_bytes} format={(v) => gib(v)} />}
            detail={memoryMax ? `dari ${gib(memoryMax)}` : 'Batas memori tidak dilaporkan'}
            percent={ratio(usage?.memory_bytes ?? null, memoryMax)}
            tone="sky"
          />
          <Gauge
            label="Disk"
            value={usage?.disk_bytes === undefined ? '—' : <CountUp value={usage.disk_bytes} format={(v) => gib(v)} />}
            detail={diskMax ? `dari ${gib(diskMax)}` : 'Batas disk tidak dilaporkan'}
            percent={ratio(usage?.disk_bytes ?? null, diskMax)}
            tone="gold"
          />
          <Gauge
            label="Jaringan"
            value={
              networkTotal === null ? (
                '—'
              ) : networkTotal < 1024 * 1024 ? (
                `${(networkTotal / 1024).toFixed(0)} KiB`
              ) : (
                `${(networkTotal / 1024 / 1024).toFixed(1)} MiB`
              )
            }
            detail={
              usage?.network_rx_bytes === undefined
                ? 'Menunggu data panel'
                : `Turun ${(usage.network_rx_bytes / 1024 / 1024).toFixed(1)} · naik ${(
                    (usage.network_tx_bytes ?? 0) / 1024 / 1024
                  ).toFixed(1)} MiB`
            }
            percent={null}
            tone="grass"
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
