import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Banner } from './components/Banner';
import { ConsoleRoom } from './components/ConsoleRoom';
import { Music } from './components/Music';
import { BanList, Players } from './components/Panels';
import { Resources } from './components/Resources';
import { Tiles } from './components/Tiles';
import { Icon, Sprite } from './components/Icons';
import { useServerStream } from './hooks/useServerStream';
import { usePublicStatus } from './hooks/usePublicStatus';
import { parseBans, parseLog } from './lib/local';
import { reportVisit } from './lib/visits';
import { t } from './lib/i18n';
import type { TranslationKey } from './lib/i18n';
import { setLang, useLang } from './lib/useT';
import type { Lang } from './lib/i18n';
import type { BanEntry } from './lib/types';
import shared from './styles/shared.module.css';
import styles from './App.module.css';

type View = 'ringkasan' | 'pemain' | 'ban' | 'log' | 'musik';

const MENU: Array<{ id: View; label: TranslationKey; icon: 'grid' | 'users' | 'ban' | 'terminal' | 'music' }> = [
  { id: 'ringkasan', label: 'menuSummary', icon: 'grid' },
  { id: 'pemain', label: 'menuPlayers', icon: 'users' },
  { id: 'ban', label: 'menuBans', icon: 'ban' },
  { id: 'log', label: 'menuLog', icon: 'terminal' },
  { id: 'musik', label: 'menuMusic', icon: 'music' },
];

const TITLES: Record<View, TranslationKey> = {
  ringkasan: 'titleSummary', pemain: 'titlePlayers', ban: 'titleBans', log: 'titleLog', musik: 'titleMusic',
};

const LANGS: Array<{ id: Lang; label: TranslationKey }> = [
  { id: 'id', label: 'langId' },
  { id: 'en', label: 'langEn' },
];

const isView = (hash: string): hash is View => MENU.some(item => item.id === hash);

/** Dua tombol bahasa; aria-pressed menandai bahasa aktif. */
function LangSwitch() {
  const lang = useLang();
  return (
    <div className={styles.lang} role="group" aria-label={t('langLabel')}>
      {LANGS.map(item => (
        <button key={item.id} type="button" aria-pressed={lang === item.id}
          aria-label={t(item.label)} title={t(item.label)} onClick={() => setLang(item.id)}>
          {item.id.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const lang = useLang();
  const { snapshot, log, local, setLocalLog, setLocalBans } = useServerStream();
  const { status, checked, loading, refresh } = usePublicStatus();
  const [view, setView] = useState<View>('ringkasan');
  const [bans, setBans] = useState<BanEntry[] | null>(null);
  const [banLocal, setBanLocal] = useState(false);
  const [logSource, setLogSource] = useState<'archive' | 'local'>('archive');
  const source = t(logSource === 'local' ? 'logSourceLocal' : 'logSourceArchive');
  const [toast, setToast] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const logFile = useRef<HTMLInputElement>(null);
  const banFile = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace('#', '');
      setView(isView(hash) ? hash : 'ringkasan');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    document.title = `MabarMC | ${t(TITLES[view])}`;
  }, [view, lang]);

  // Menu geser hanya untuk layar sempit; tutup saat pindah halaman atau tekan Escape.
  useEffect(() => {
    setNavOpen(false);
  }, [view]);

  useEffect(() => {
    if (!navOpen) return;
    drawerClose.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setNavOpen(false);
      burger.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  // Satu laporan per pemuatan halaman; server menahan duplikat per IP 6 jam.
  useEffect(() => {
    reportVisit();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const remoteBans = snapshot?.bans ?? null;
  const shownBans = banLocal ? bans : bans ?? remoteBans;
  const panelState = snapshot
    ? snapshot.key_ok
      ? snapshot.server_state === 'offline' && !snapshot.status?.online
        ? t('panelAsleep')
        : snapshot.panel_live ? t('panelLive') : t('panelDelayed')
      : snapshot.panel_error ? t('panelReject') : t('panelNoKey')
    : t('connecting');

  const readFile = useCallback(async (event: ChangeEvent<HTMLInputElement>, kind: 'log' | 'ban') => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (kind === 'log') {
        if (!/\.(log|txt)$/i.test(file.name)) throw new Error(t('errLogType'));
        const start = Math.max(0, file.size - 2 * 1024 * 1024);
        const text = await file.slice(start).text();
        const lines = parseLog(text, start);
        setLocalLog(lines);
        setLogSource('local');
        window.location.hash = 'log';
        setToast(t('logLoaded', { n: lines.length }));
      } else {
        if (!/\.json$/i.test(file.name) || file.size > 1024 * 1024) throw new Error(t('errBanType'));
        const entries = parseBans(await file.text());
        setBans(entries);
        setBanLocal(true);
        setLocalBans(entries);
        window.location.hash = 'ban';
        setToast(t('bansUpdated', { n: entries.length }));
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : t('errRead'));
    }
  }, [setLocalBans, setLocalLog]);

  return (
    <>
      <Sprite />
      <a className={styles.skip} href="#isi">{t('skipToContent')}</a>

      <div className={styles.wrap}>
        <header className={styles.top}>
          <a href="#ringkasan" className={styles.brand} aria-label={t('brandLabel')}>
            <Icon name="block" className={styles.brandBlock} />
            <strong>MabarMC</strong>
            <span>{t('brandSub')}</span>
          </a>
          <div className={styles.actions}>
            <nav className={styles.menu} aria-label={t('mainMenu')}>
              {MENU.map(item => (
                <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                  <Icon name={item.icon} /><span>{t(item.label)}</span>
                </a>
              ))}
            </nav>
            <LangSwitch />
            <button ref={burger} type="button" className={styles.burger} aria-expanded={navOpen}
              aria-controls="mobile-nav" aria-label={t('openMenu')} title={t('openMenu')}
              onClick={() => setNavOpen(open => !open)}>
              <Icon name="menu" />
            </button>
          </div>
        </header>

        <AnimatePresence>
          {navOpen && (
            <motion.button key="scrim" type="button" className={styles.scrim} aria-label={t('closeMenu')}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.18 }} onClick={() => setNavOpen(false)} />
          )}
          {navOpen && (
            <motion.nav key="drawer" id="mobile-nav" className={styles.drawer} aria-label={t('mainMenu')}
              initial={reduce ? false : { x: 26, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 26, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: [0.22, 0.9, 0.28, 1] }}>
              <div className={styles.drawerHead}>
                <strong>{t('mainMenu')}</strong>
                <button ref={drawerClose} type="button" className={shared.iconButton}
                  aria-label={t('closeMenu')} title={t('closeMenu')} onClick={() => setNavOpen(false)}>
                  <Icon name="close" />
                </button>
              </div>
              {MENU.map(item => (
                <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}
                  onClick={() => setNavOpen(false)}>
                  <Icon name={item.icon} /><span>{t(item.label)}</span>
                </a>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>

        <main className={styles.page} id="isi">
          <Banner status={status ?? snapshot?.status ?? null} address={snapshot?.address ?? 'sg-sgp10.altare.global:25543'} bedrock={snapshot?.bedrock ?? 'sg-sgp10.altare.global:25600'} loading={loading} />
          <Tiles status={status ?? snapshot?.status ?? null} checked={checked ?? snapshot?.status_at ?? null}
            bans={shownBans?.length ?? null} local={banLocal} loading={loading} onImport={() => banFile.current?.click()} onRefresh={refresh} />

          <div className={styles.layout}>
            <aside className={styles.side}>
              <nav className={styles.sidebar} aria-label={t('pages')}>
                {MENU.map(item => (
                  <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                    <Icon name={item.icon} /><span>{t(item.label)}</span>
                  </a>
                ))}
              </nav>
              <p className={styles.panelState}>{t('panelState', { state: panelState })}</p>
              {local && <p className={styles.panelState}>{t('localNotice')}</p>}
            </aside>

            <div className={styles.views}>
              <motion.div key={view} className={styles.stack}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 0.9, 0.28, 1] }}>
                {view === 'ringkasan' && (
                  <>
                    <Players status={status ?? snapshot?.status ?? null} loading={loading} lines={log} source={source} />
                    <ConsoleRoom lines={log.slice(-7)} source={source} full={false} notice="" />
                  </>
                )}
                {view === 'pemain' && <Players status={status ?? snapshot?.status ?? null} loading={loading} lines={log} source={source} />}
                {view === 'ban' && <BanList bans={shownBans} local={banLocal} loading={loading} onImport={() => banFile.current?.click()} />}
                {view === 'log' && <ConsoleRoom lines={log} source={source} full notice="" />}
                {view === 'musik' && <Music />}
              </motion.div>

              {view !== 'musik' && (
                <div className={styles.imports}>
                  <input ref={logFile} type="file" accept=".log,.txt" className={shared.visuallyHidden} aria-label={t('importLogAria')} onChange={event => void readFile(event, 'log')} />
                  <input ref={banFile} type="file" accept=".json" className={shared.visuallyHidden} aria-label={t('importBansAria')} onChange={event => void readFile(event, 'ban')} />
                  <button type="button" onClick={() => logFile.current?.click()}><Icon name="upload" />{t('importLog')}</button>
                  <button type="button" onClick={() => banFile.current?.click()}><Icon name="upload" />{t('importBans')}</button>
                </div>
              )}
            </div>
          </div>

          <Resources snapshot={snapshot} archived={!snapshot?.resources} live={Boolean(snapshot?.key_ok)} />

          <footer className={styles.footer}>
            <span>{t('footerNote')}</span>
            <a href="https://www.minecraft.net" target="_blank" rel="noreferrer noopener">Minecraft.net</a>
          </footer>
        </main>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.p key="toast" className={styles.toast} role="status"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <Icon name="check" />{toast}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}