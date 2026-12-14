import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConnectionState, LogLine, ServerSnapshot } from '../lib/types';

const MAX_LINES = 400;

/** Baris log dengan kunci tetap, supaya animasi tidak diulang tiap kiriman. */
export interface LogItem extends LogLine {
  uid: number;
}

interface StreamResult {
  snapshot: ServerSnapshot | null;
  log: LogItem[];
  connection: ConnectionState;
  reconnect: () => void;
}

/**
 * Membaca /api/sse. Setiap pesan berisi potret lengkap server, jadi tidak ada
 * state yang perlu digabung di sisi klien.
 */
export function useServerStream(): StreamResult {
  const [snapshot, setSnapshot] = useState<ServerSnapshot | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const [connection, setConnection] = useState<ConnectionState>({ phase: 'connecting', attempt: 0 });
  const sourceRef = useRef<EventSource | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const uidRef = useRef(0);

  const remember = useCallback((lines: LogLine[]) => {
    if (!lines.length) return;
    const seen = seenRef.current;
    const appended: LogItem[] = [];
    for (const line of lines) {
      const key = `${line.time}|${line.message}|${line.player ?? ''}|${line.action ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uidRef.current += 1;
      appended.push({ ...line, uid: uidRef.current });
    }
    if (!appended.length) return;
    setLog((current) => {
      const merged = [...current, ...appended];
      return merged.length > MAX_LINES ? merged.slice(-MAX_LINES) : merged;
    });
  }, []);

  const connect = useCallback(() => {
    sourceRef.current?.close();
    const source = new EventSource('/api/sse');
    sourceRef.current = source;
    setConnection((state) => ({ phase: 'connecting', attempt: state.attempt + 1 }));
    seenRef.current = new Set();
    setLog([]);

    source.onopen = () => setConnection((state) => ({ phase: 'live', attempt: state.attempt }));
    source.onmessage = (event: MessageEvent<string>) => {
      let payload: ServerSnapshot;
      try {
        payload = JSON.parse(event.data) as ServerSnapshot;
      } catch {
        return;
      }
      setSnapshot(payload);
      if (payload.log_lines?.length) remember(payload.log_lines);
      setConnection((state) => (state.phase === 'live' ? state : { phase: 'live', attempt: state.attempt }));
    };
    source.onerror = () => setConnection((state) => ({ phase: 'error', attempt: state.attempt }));
  }, [remember]);

  useEffect(() => {
    connect();
    return () => sourceRef.current?.close();
  }, [connect]);

  return { snapshot, log, connection, reconnect: connect };
}

/** Detak sederhana untuk penghitung di antarmuka. */
export function useTicker(intervalMs = 1000): number {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTicks((value) => value + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return ticks;
}
