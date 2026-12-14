import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import type { JSX } from 'react';
import { clampPercent, count } from '../lib/format';
import styles from './Resources.module.css';

interface GaugeProps {
  label: string;
  value: ReactNode;
  detail?: string;
  percent: number | null;
  tone?: 'grass' | 'sky' | 'gold' | 'red';
}

/** Bilah gaya blok: deretan potongan 8 px dengan isian beranimasi. */
export function Gauge({ label, value, detail, percent, tone = 'grass' }: GaugeProps): JSX.Element {
  const reduce = useReducedMotion();
  const width = clampPercent(percent);
  const toneClass = tone === 'grass' ? '' : styles[tone];

  return (
    <div>
      <p className={styles.gaugeLabel}>
        <span>{label}</span>
        <b>{value}</b>
      </p>
      <div className={styles.rail} role="presentation">
        <motion.i
          className={toneClass}
          initial={false}
          animate={{ width: `${width}%` }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 90, damping: 18 }}
        />
      </div>
      {detail ? <p className={styles.gaugeNote}>{detail}</p> : null}
    </div>
  );
}

interface CountUpProps {
  value: number | null;
  format?: (value: number | null) => string;
  decimals?: number;
}

/** Angka naik pelan saat nilainya berubah, agar mata sempat mengikuti. */
export function CountUp({ value, format, decimals = 0 }: CountUpProps): JSX.Element {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const previous = useRef<number | null>(value);

  useEffect(() => {
    if (value === previous.current) return;
    const from = previous.current;
    previous.current = value;
    if (from === null || value === null || reduce) {
      setShown(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.6,
      ease: [0.22, 0.9, 0.28, 1],
      onUpdate: (latest) => setShown(latest),
      onComplete: () => setShown(value),
    });
    return () => controls.stop();
  }, [value, reduce]);

  if (shown === null || shown === undefined || !Number.isFinite(shown)) return <>—</>;
  if (format) return <>{format(shown)}</>;
  return <>{count(shown, decimals)}</>;
}
