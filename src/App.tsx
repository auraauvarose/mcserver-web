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
import type { BanEntry } from './lib/types';
import shared from './styles/shared.module.css';
import styles from './App.module.css';

type View = 'ringkasan' | 'pemain' | 'ban' | 'log' | 'musik';

const MENU: Array<{ id: View; label: string; icon: 'grid' | 'users' | 'ban' | 'terminal' | 'music' }> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: 'grid' },
  { id: 'pemain', label: 'Pemain', icon: 'users' },
  { id: 'ban', label: 'Daftar ban', icon: 'ban' },
  { id: 'log', label: 'Log server', icon: 'terminal' },
  { id: 'musik', label: 'Musik', icon: 'music' },
];

const TITLES: Record<View, string> = {
  ringkasan: 'Ringkasan', pemain: 'Pemain', ban: 'Daftar ban', log: 'Log server', musik: 'Musik Minecraft',
};

const isView = (hash: string): hash is View => MENU.some(item => item.id === hash);

export default function App() {
  const { snapshot, log, local, setLocalLog, setLocalBans } = useServerStream();
  const { status, checked, loading, refresh } = usePublicStatus();
  const [view, setView] = useState<View>('ringkasan');
  const [bans, setBans] = useState<BanEntry[] | null>(null);
  const [banLocal, setBanLocal] = useState(false);
  const [logSource, setLogSource] = useState('Arsip Solare');
  const [toast, setToast] = useState('');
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
    document.title = `MabarMC | ${TITLES[view]}`;
  }, [view]);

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
    ? snapshot.key_ok ? (snapshot.panel_live ? 'Solare · langsung' : 'Solare · tertunda') : snapshot.panel_error ? 'Panel menolak kunci' : 'Panel belum diatur'
    : 'Menghubungkan';

  const readFile = useCallback(async (event: ChangeEvent<HTMLInputElement>, kind: 'log' | 'ban') => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (kind === 'log') {
        if (!/\.(log|txt)$/i.test(file.name)) throw new Error('Pilih file .log atau .txt dari folder logs.');
        const start = Math.max(0, file.size - 2 * 1024 * 1024);
        const text = await file.slice(start).text();
        const lines = parseLog(text, start);
        setLocalLog(lines);
        setLogSource('Log lokal');
        window.location.hash = 'log';
        setToast(`${lines.length} baris log dimuat.`);
      } else {
        if (!/\.json$/i.test(file.name) || file.size > 1024 * 1024) throw new Error('Pilih banned-players.json maksimal 1 MiB.');
        const entries = parseBans(await file.text());
        setBans(entries);
        setBanLocal(true);
        setLocalBans(entries);
        window.location.hash = 'ban';
        setToast(`Daftar diperbarui. ${entries.length} pemain dengan ban aktif.`);
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'File gagal dibaca. Pilih ulang file.');
    }
  }, [setLocalBans, setLocalLog]);

  return (
    <>
      <Sprite />
      <a className={styles.skip} href="#isi">Lewati ke isi</a>

      <div className={styles.wrap}>
        <header className={styles.top}>
          <a href="#ringkasan" className={styles.brand} aria-label="MabarMC — ringkasan">
            <Icon name="block" className={styles.brandBlock} />
            <strong>MabarMC</strong>
            <span>DASBOR SERVER</span>
          </a>
          <nav className={styles.menu} aria-label="Menu utama">
            {MENU.map(item => (
              <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                <Icon name={item.icon} /><span>{item.label}</span>
              </a>
            ))}
          </nav>
        </header>

        <main className={styles.page} id="isi">
          <Banner status={status ?? snapshot?.status ?? null} address={snapshot?.address ?? '164.152.123.74:25951'} loading={loading} />
          <Tiles status={status ?? snapshot?.status ?? null} checked={checked ?? snapshot?.status_at ?? null}
            bans={shownBans?.length ?? null} local={banLocal} loading={loading} onImport={() => banFile.current?.click()} onRefresh={refresh} />

          <div className={styles.layout}>
            <aside className={styles.side}>
              <nav className={styles.sidebar} aria-label="Halaman">
                {MENU.map(item => (
                  <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined}>
                    <Icon name={item.icon} /><span>{item.label}</span>
                  </a>
                ))}
              </nav>
              <p className={styles.panelState}>Panel: {panelState}</p>
              {local && <p className={styles.panelState}>Sebagian data berasal dari file lokal.</p>}
            </aside>

            <div className={styles.views}>
              <motion.div key={view} className={styles.stack}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 0.9, 0.28, 1] }}>
                {view === 'ringkasan' && (
                  <>
                    <Players status={status ?? snapshot?.status ?? null} loading={loading} lines={log} source={logSource} />
                    <ConsoleRoom lines={log.slice(-7)} source={logSource} full={false} notice="" />
                  </>
                )}
                {view === 'pemain' && <Players status={status ?? snapshot?.status ?? null} loading={loading} lines={log} source={logSource} />}
                {view === 'ban' && <BanList bans={shownBans} local={banLocal} loading={loading} onImport={() => banFile.current?.click()} />}
                {view === 'log' && <ConsoleRoom lines={log} source={logSource} full notice="" />}
                {view === 'musik' && <Music />}
              </motion.div>

              {view !== 'musik' && (
                <div className={styles.imports}>
                  <input ref={logFile} type="file" accept=".log,.txt" className={shared.visuallyHidden} aria-label="Impor log server" onChange={event => void readFile(event, 'log')} />
                  <input ref={banFile} type="file" accept=".json" className={shared.visuallyHidden} aria-label="Impor banned-players.json" onChange={event => void readFile(event, 'ban')} />
                  <button type="button" onClick={() => logFile.current?.click()}><Icon name="upload" />Impor log</button>
                  <button type="button" onClick={() => banFile.current?.click()}><Icon name="upload" />Impor ban</button>
                </div>
              )}
            </div>
          </div>

          <Resources snapshot={snapshot} archived={!snapshot?.resources} live={Boolean(snapshot?.key_ok)} />

          <footer className={styles.footer}>
            <span>Status publik mcsrvstat (cache 5 menit) · panel dibaca tiap beberapa detik · halaman ini publik</span>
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
