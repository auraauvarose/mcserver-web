import { useCallback, useEffect, useRef, useState } from 'react';
import type { BanEntry, ConnectionState, LogLine, ServerSnapshot } from '../lib/types';

const MAX_LINES = 400;
const MAX_LOCAL = 5000;

export interface LogItem extends LogLine {
  uid: number;
}

export interface StreamResult {
  snapshot: ServerSnapshot | null;
  log: LogItem[];
  local: boolean;
  connection: ConnectionState;
  reconnect: () => void;
  setLocalLog: (lines: LogLine[]) => void;
  setLocalBans: (bans: BanEntry[]) => void;
}

export const ARCHIVE_LOG: LogLine[] = [];

function withUid(lines: LogLine[], offset: number): LogItem[] {
  return lines.map((line, index) => ({ ...line, uid: offset + index }));
}

/**
 * Membaca /api/sse. Setiap pesan berisi potret lengkap server, jadi tidak ada
 * state yang perlu digabung di sisi klien.
 */
export function useServerStream(): StreamResult {
  const [snapshot, setSnapshot] = useState<ServerSnapshot | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const [connection, setConnection] = useState<ConnectionState>({ phase: 'connecting', attempt: 0 });
  const [local, setLocal] = useState(false);
  const seen = useRef(new Set<string>());
  const uid = useRef(0);

  const remember = useCallback((lines: LogLine[]) => {
    const fresh: LogItem[] = [];
    for (const line of lines) {
      const key = `${line.time}|${line.message}|${line.player ?? ''}|${line.action ?? ''}`;
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      uid.current += 1;
      fresh.push({ ...line, uid: uid.current });
    }
    if (!fresh.length) return;
    setLog(current => {
      const merged = [...current, ...fresh];
      return merged.length > MAX_LINES ? merged.slice(-MAX_LINES) : merged;
    });
  }, []);

  const setLocalLog = useCallback((lines: LogLine[]) => {
    setLog(withUid(lines, 0).slice(-MAX_LOCAL));
    setLocal(true);
  }, []);

  const setLocalBans = useCallback(() => setLocal(true), []);

  const reconnect = useCallback(() => {
    setConnection(state => ({ phase: 'connecting', attempt: state.attempt + 1 }));
  }, []);

  useEffect(() => {
    const source = new EventSource('/api/sse');
    source.onopen = () => setConnection(state => ({ phase: 'live', attempt: state.attempt }));
    source.onmessage = (event: MessageEvent<string>) => {
      let payload: ServerSnapshot;
      try {
        payload = JSON.parse(event.data) as ServerSnapshot;
      } catch {
        return;
      }
      setSnapshot(payload);
      if (payload.log_lines?.length) remember(payload.log_lines);
      setConnection(state => (state.phase === 'live' ? state : { phase: 'live', attempt: state.attempt }));
    };
    source.onerror = () => setConnection(state => ({ phase: 'error', attempt: state.attempt }));
    return () => source.close();
  }, [remember]);

  return { snapshot, log, local, connection, reconnect, setLocalLog, setLocalBans };
}

/** Detak sederhana untuk penghitung di antarmuka. */
export function useTicker(intervalMs = 1000): number {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTicks(value => value + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return ticks;
}
