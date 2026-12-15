import { Fragment } from 'react';
import { Icon } from './Icons';
import type { BanEntry, PublicStatus, ServerProperties } from '../lib/types';
import type { LogItem } from '../hooks/useServerStream';
import type { TranslationKey } from '../lib/i18n';
import { banUntil } from '../lib/format';
import { useT } from '../lib/useT';
import shared from '../styles/shared.module.css';
import styles from './Panels.module.css';

export function Players({ status, loading, lines, source }: {
  status: PublicStatus | null; loading: boolean; lines: LogItem[]; source: string;
}) {
  const t = useT();
  const players = status?.online ? status.players : null;
  const names = (players?.list ?? []).filter(player => player?.name).slice(0, 200);
  const events = lines.filter(line => line.player && line.action).slice(-100).reverse();
  const note = !status ? (loading ? t('checkingPlayers') : t('noStatus'))
    : !status.online ? t('serverOffline')
    : players?.online === 0 ? t('noneOnline')
    : names.length ? t('partialNames') : t('hiddenNames');

  return (
    <>
      <section className={shared.pane} aria-labelledby="players-title">
        <div className={shared.paneHead}>
          <h2 className={shared.paneTitle} id="players-title"><Icon name="users" />{t('playersOnline')}</h2>
          {players?.online != null && <span className={shared.note}>{players.max != null
            ? t('playerCountMax', { n: players.online, max: players.max })
            : t('playerCount', { n: players.online })}</span>}
        </div>
        <ul className={styles.records}>
          {names.map((player, index) => <li key={player.uuid ?? index}><strong>{player.name}</strong></li>)}
        </ul>
        <p className={shared.empty}>{note}</p>
      </section>
      <section className={shared.pane} aria-labelledby="activity-title">
        <div className={shared.paneHead}>
          <h2 id="activity-title">{t('playerActivity')}</h2><span className={shared.tag}>{source}</span>
        </div>
        <ul className={styles.records}>
          {events.map(line => <li key={line.uid}><strong>{line.player}</strong><span>{line.action && t(line.action === 'Masuk' ? 'kindMasuk' : 'kindKeluar')}</span><time>{line.time}</time></li>)}
        </ul>
        <p className={shared.empty}>{events.length ? t('activityNote') : t('noActivity')}</p>
      </section>
    </>
  );
}

export function BanList({ bans, local, loading, onImport }: {
  bans: BanEntry[] | null; local: boolean; loading: boolean; onImport: () => void;
}) {
  const t = useT();
  return (
    <section className={shared.pane} aria-labelledby="ban-title">
      <div className={shared.paneHead}>
        <h2 id="ban-title" className={shared.paneTitle}><Icon name="ban" />{t('activeBans')}</h2>
        <button type="button" onClick={onImport}>{t('importFile')}</button>
      </div>
      <p className={shared.empty}>
        {bans === null ? (loading ? t('readingBans') : t('bansNoPanel')) : (
          <>{local ? t('localFile') : t('panelSolare')} · {bans.length ? t('bansCount', { n: bans.length }) : t('noBanned')} {t('expiredIgnored')}</>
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

const LABELS: Array<[keyof ServerProperties, TranslationKey]> = [
  ['online_mode', 'cfgOnlineMode'],
  ['max_players', 'cfgMaxPlayers'],
  ['difficulty', 'cfgDifficulty'],
  ['gamemode', 'cfgGamemode'],
  ['pvp', 'cfgPvp'],
  ['hardcore', 'cfgHardcore'],
  ['white_list', 'cfgWhitelist'],
  ['level_name', 'cfgLevelName'],
  ['view_distance', 'cfgViewDistance'],
  ['simulation_distance', 'cfgSimulationDistance'],
];

export function ConfigList({ properties }: { properties: ServerProperties | null }) {
  const t = useT();
  const rows = LABELS.filter(([key]) => properties?.[key] != null && properties[key] !== '');
  return (
    <details className={styles.config}>
      <summary>{t('serverConfig')}</summary>
      {properties && rows.length ? (
        <dl>
          {rows.map(([key, label]) => <Fragment key={key}><dt>{t(label)}</dt><dd>{String(properties[key])}</dd></Fragment>)}
        </dl>
      ) : <p className={shared.empty}>{t('noConfig')}</p>}
    </details>
  );
}