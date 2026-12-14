import { Icon } from './Icons';
import { CountUp, Gauge } from './Gauge';
import { ConfigList } from './Panels';
import type { ServerSnapshot } from '../lib/types';
import { count, duration, GIB, MIB, ratio } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Resources.module.css';

const archive = {
  cpu_absolute: 1.5,
  memory_bytes: 901.89 * MIB,
  disk_bytes: 441.59 * MIB,
  uptime: (12 * 3600 + 56 * 60 + 40) * 1000,
};

function size(value: number | null | undefined) {
  if (value == null) return '–';
  const [scale, unit] = value >= GIB ? [GIB, 'GiB'] : value >= MIB ? [MIB, 'MiB'] : [1024, 'KiB'];
  return `${(value / scale).toLocaleString('id-ID', { maximumFractionDigits: 2 })} ${unit}`;
}

export function Resources({ snapshot, archived, live }: {
  snapshot: ServerSnapshot | null; archived: boolean; live: boolean;
}) {
  const usage = snapshot?.resources?.resources;
  const data = archived ? archive : usage;
  const limits = snapshot?.resources?.limits;
  const stats = snapshot?.stats;
  const cpu = stats?.cpu_pct ?? data?.cpu_absolute ?? null;
  const cpuLimit = archived ? 100 : stats?.cpu_limit ?? limits?.cpu;
  const memoryMax = archived ? 5 * GIB : stats?.memory_limit_bytes ?? (limits?.memory && limits.memory * MIB);
  const diskMax = archived ? 25 * GIB : stats?.disk_limit_bytes ?? (limits?.disk && limits.disk * MIB);
  const rx = usage?.network_rx_bytes;
  const tx = usage?.network_tx_bytes;
  const state = archived ? 'Arsip Solare' : !snapshot ? 'Memuat' : live && usage ? 'Solare' : 'Tertunda';

  return (
    <section className={shared.pane} aria-labelledby="resources-title">
      <div className={shared.paneHead}>
        <h2 id="resources-title" className={shared.paneTitle}><Icon name="chip" />Sumber daya</h2>
        <span className={shared.tag}>{state}</span>
      </div>
      {data ? (
        <>
          <div className={styles.grid}>
            <Gauge label="CPU" icon="chip" value={cpu == null ? '–' : `${count(cpu, 1)}%`}
              detail={cpuLimit ? `${cpuLimit}%` : undefined} percent={cpuLimit ? ratio(cpu, cpuLimit) : cpu} />
            <Gauge label="RAM" icon="ram" value={<CountUp value={data.memory_bytes ?? null} format={size} />}
              detail={memoryMax ? size(memoryMax) : undefined} percent={ratio(data.memory_bytes, memoryMax)} tone="sky" />
            <Gauge label="Disk" icon="disk" value={<CountUp value={data.disk_bytes ?? null} format={size} />}
              detail={diskMax ? size(diskMax) : undefined} percent={ratio(data.disk_bytes, diskMax)} tone="gold" />
          </div>
          <dl className={styles.details}>
            <dt>Waktu aktif</dt><dd>{duration(stats?.uptime_ms ?? data.uptime)}</dd>
            {archived && <><dt>Build Paper</dt><dd>26.3-277</dd></>}
            {(rx != null || tx != null) && <>
              <dt>Jaringan{rx != null && tx != null && ` · ${size(rx + tx)}`}</dt>
              <dd>↓ {size(rx)} · ↑ {size(tx)}</dd>
            </>}
          </dl>
        </>
      ) : (
        <p className={shared.empty}>{!snapshot ? 'Membaca pemakaian server…' : snapshot.panel_error
          ? 'Panel tidak merespons. Coba cek ulang status server.' : 'Panel belum membagikan data pemakaian.'}</p>
      )}
      {snapshot && <ConfigList properties={snapshot.properties} />}
    </section>
  );
}
