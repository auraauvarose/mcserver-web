import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { clampPercent } from '../lib/format';
import { Icon } from './Icons';
import styles from './Resources.module.css';

interface GaugeProps {
  icon: 'chip' | 'ram' | 'disk';
  label: string;
  value: ReactNode;
  detail?: string;
  percent: number | null;
  tone?: 'sky' | 'gold';
}

export function Gauge({ icon, label, value, detail, percent, tone }: GaugeProps) {
  const reduce = useReducedMotion();
  return (
    <div>
      <p className={styles.gaugeLabel}>
        <span><Icon name={icon} />{label}</span>
        <b>{value}{detail && <small> / {detail}</small>}</b>
      </p>
      {percent != null && <div className={styles.rail} aria-hidden="true">
        <motion.i
          className={tone && styles[tone]}
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: clampPercent(percent) / 100 }}
          transition={{ duration: reduce ? 0 : .55, ease: [0.22, 0.9, 0.28, 1] }}
        />
      </div>}
    </div>
  );
}

export function CountUp({ value, format }: { value: number | null; format: (value: number | null) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const previous = useRef(value);
  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === null || value === null || from === value || reduce) {
      setShown(value);
      return;
    }
    const controls = animate(from, value, {
      duration: .55,
      ease: [0.22, 0.9, 0.28, 1],
      onUpdate: setShown,
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <>{format(shown)}</>;
}
