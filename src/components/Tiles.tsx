import type { ReactNode } from 'react';
import { Icon } from './Icons';
import type { PublicStatus } from '../lib/types';
import { clockTime, integer } from '../lib/format';
import shared from '../styles/shared.module.css';
import styles from './Tiles.module.css';

interface TilesProps {
  status: PublicStatus | null;
  checked: number | null;
  bans: number | null;
  local: boolean;
  loading: boolean;
  onImport: () => void;
  onRefresh: () => void;
}

export function Tiles({ status, checked, bans, local, loading, onImport, onRefresh }: TilesProps) {
  const players = status?.online ? status.players : null;
  const version = status?.online && status.version;
  const software = status?.software;
  const title = version && software && !version.includes(software) ? `${software} ${version}` : version;
  const empty = loading ? '…' : '–';
  return (
    <section className={styles.tiles} aria-label="Ringkasan server">
      <Metric icon="face" label="Pemain online">
        {players?.online == null ? empty : integer(players.online)}
        {players?.max != null && <small> / {integer(players.max)}</small>}
      </Metric>
      <Metric icon="stop" label={local ? 'Ban aktif · lokal' : 'Ban aktif'}>
        {bans !== null ? integer(bans) : (
          <button type="button" className={shared.link} onClick={onImport}>Impor data <Icon name="next" /></button>
        )}
      </Metric>
      <Metric icon="book" label="Versi server">
        <span className={title && title.length > 12 ? styles.compact : undefined}>{title || empty}</span>
      </Metric>
      <Metric icon="clock" label={loading ? 'Memeriksa…' : 'Cek terakhir'} action={
        <button type="button" className={shared.iconButton} disabled={loading} onClick={onRefresh}
          aria-label="Cek ulang status server" title="Cek ulang status server">
          <Icon name="refresh" />
        </button>
      }>
        {checked ? clockTime(checked).replaceAll('.', ':') : empty}
      </Metric>
    </section>
  );
}

function Metric({ icon, label, children, action }: {
  icon: 'face' | 'stop' | 'book' | 'clock'; label: string; children: ReactNode; action?: ReactNode;
}) {
  return (
    <div className={styles.metric}>
      <Icon className={shared.pixel} name={icon} />
      <dl><dt>{label}</dt><dd>{children}</dd></dl>
      {action}
    </div>
  );
}
