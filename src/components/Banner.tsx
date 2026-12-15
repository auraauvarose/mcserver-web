import { useEffect, useRef, useState } from 'react';
import { Icon, PixelText } from './Icons';
import { PixelScene } from './PixelScene';
import { useT } from '../lib/useT';
import type { PublicStatus } from '../lib/types';
import shared from '../styles/shared.module.css';
import styles from './Banner.module.css';

interface BannerProps {
  status: PublicStatus | null;
  address: string;
  loading: boolean;
}

export function Banner({ status, address, loading }: BannerProps) {
  const t = useT();
  const ip = useRef<HTMLElement>(null);
  const [feedback, setFeedback] = useState('');
  const online = status?.online;
  const label = online === true ? 'Online' : online === false ? 'Offline' : loading ? t('checking') : t('unknown');

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(''), 3000);
    return () => window.clearTimeout(id);
  }, [feedback]);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setFeedback(t('copied'));
    } catch {
      if (ip.current) {
        const range = document.createRange();
        range.selectNodeContents(ip.current);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setFeedback(t('copyHint'));
    }
  }

  const copied = feedback === t('copied');
  return (
    <section className={styles.banner} aria-label={t('connectionAria')}>
      <PixelScene />
      <h1>
        <span className={shared.visuallyHidden}>MabarMC</span>
        <PixelText text="MabarMC" />
      </h1>
      <div className={styles.meta}>
        <span className={styles.status} data-online={online} role="status">
          <Icon name="signal" />{label}
        </span>
        <span>Java Edition</span>
        <span><Icon name="pin" />Amsterdam 03</span>
      </div>
      <div className={styles.address}>
        <code ref={ip}>{address}</code>
        <button type="button" onClick={copyAddress} className={styles.primary}>
          <Icon key={String(copied)} name={copied ? 'check' : 'copy'} />
          {copied ? t('copied') : t('copyIp')}
        </button>
      </div>
      <span role="status" className={copied ? shared.visuallyHidden : styles.hint}>{feedback}</span>
    </section>
  );
}
