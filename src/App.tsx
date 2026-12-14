import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { JSX } from 'react';
import { Banner } from './components/Banner';
import { ConsoleRoom } from './components/ConsoleRoom';
import { Resources } from './components/Resources';
import { Tiles } from './components/Tiles';
import { BanList, ConfigList } from './components/Panels';
import { IconAlert, IconCheck, IconShield } from './components/Icons';
import { useServerStream } from './hooks/useServerStream';
import shared from './styles/shared.module.css';
import styles from './App.module.css';

export default function App(): JSX.Element {
  const { snapshot, log, connection, reconnect } = useServerStream();
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(id);
  }, [copied]);

  useEffect(() => {
    if (!hint) return;
    const id = window.setTimeout(() => setHint(null), 3600);
    return () => window.clearTimeout(id);
  }, [hint]);

  const copyAddress = async () => {
    const address = snapshot?.address;
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setHint(`Alamat ${address} disalin.`);
    } catch {
      setHint(`Salin manual: ${address}`);
    }
  };

  const explainPanelKey = () => {
    setHint('Data ban, konsol, dan pemakaian server butuh kunci API panel di /etc/aura-web/secrets.env pada VPS.');
  };

  const insecure = snapshot?.properties?.online_mode === 'false';
  const playerCount = snapshot?.status?.online ? snapshot.status.players?.online ?? 0 : null;

  return (
    <>
      <header className={styles.header}>
        <div className={`${shared.shell} ${styles.bar}`}>
          <div className={styles.brand}>
            <span className={styles.mark} aria-hidden="true" />
            <span className={styles.brandText}>
              <h1>Aura</h1>
              <span>Dasbor server</span>
            </span>
          </div>
          <div className={styles.headerMeta}>
            <span className={styles.pill}>
              pemain <b>{playerCount === null ? '—' : playerCount}</b>
            </span>
            <span className={styles.pill}>
              baris <b>{snapshot?.log_lines?.length ?? log.length}</b>
            </span>
          </div>
        </div>
      </header>

      <main className={`${shared.shell} ${styles.page}`}>
        <Banner snapshot={snapshot} connection={connection} onCopy={copyAddress} copied={copied} />

        <Tiles snapshot={snapshot} onNeedPanelKey={explainPanelKey} />

        <Resources snapshot={snapshot} />

        <ConsoleRoom lines={log} address={snapshot?.address ?? null} live={Boolean(snapshot?.key_ok)} />

        <div className={styles.columns}>
          <BanList bans={snapshot?.bans ?? null} />
          <ConfigList properties={snapshot?.properties ?? null} />
        </div>

        {insecure ? (
          <p className={styles.notice} role="status">
            <IconShield aria-hidden="true" />
            <span>
              <b>Peringatan dari server.properties:</b> online-mode=false. Server tidak memverifikasi nama pemain,
              sehingga siapa pun bisa memakai nama orang lain.
            </span>
          </p>
        ) : null}

        <footer className={styles.footer}>
          <span>
            Status publik via mcsrvstat.us (cache 5 menit) · aliran panel tiap beberapa detik saat tab aktif
          </span>
          <span className={styles.footerLinks}>
            <span>Halaman publik — konsol dan daftar ban terlihat siapa pun</span>
          </span>
        </footer>
      </main>

      <AnimatePresence>
        {hint ? (
          <motion.p
            className={styles.toast}
            role="status"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
          >
            <IconCheck aria-hidden="true" />
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {connection.phase === 'error' ? (
          <motion.aside
            className={styles.retry}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.24 }}
          >
            <IconAlert aria-hidden="true" />
            <span>Aliran terputus. Percobaan ke-{connection.attempt}.</span>
            <button type="button" onClick={reconnect}>
              Sambung ulang
            </button>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
