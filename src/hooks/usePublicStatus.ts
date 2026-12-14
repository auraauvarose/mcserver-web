import { useCallback, useEffect, useState } from 'react';
import type { PublicStatus } from '../lib/types';

interface Result {
  status: PublicStatus | null;
  checked: number | null;
  loading: boolean;
  refresh: () => void;
}

/** Status publik langsung dari backend; jejak terakhir dipertahankan saat gagal. */
export function usePublicStatus(): Result {
  const [status, setStatus] = useState<PublicStatus | null>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    fetch('/api/status', { signal: controller.signal, cache: 'no-store' })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((payload: { status?: PublicStatus | null; status_at?: number }) => {
        if (!alive) return;
        setStatus(payload.status ?? null);
        setChecked(payload.status_at ?? Math.floor(Date.now() / 1000));
      })
      .catch(() => {
        if (alive) setChecked(current => current ?? null);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [nonce]);

  const refresh = useCallback(() => setNonce(value => value + 1), []);
  return { status, checked, loading, refresh };
}
