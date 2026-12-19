/** Kontrak data dari layanan aura-web (/api/status dan /api/sse). */

export interface PlayerList {
  online?: number;
  max?: number;
  list?: Array<{ name?: string; uuid?: string }>;
}

export interface PublicStatus {
  online?: boolean;
  version?: string;
  software?: string;
  players?: PlayerList;
  motd?: { clean?: string[] };
  debug?: { cachetime?: number; cacheexpire?: number };
}

export interface PanelResources {
  memory_bytes?: number;
  disk_bytes?: number;
  cpu_absolute?: number;
  network_rx_bytes?: number;
  network_tx_bytes?: number;
  uptime?: number;
}

export interface PanelLimits {
  memory?: number;
  disk?: number;
  cpu?: number;
  swap?: number;
}

export interface PanelResourcePayload {
  resources?: PanelResources;
  limits?: PanelLimits;
  current_state?: string;
  is_suspended?: boolean;
}

export interface ServerProperties {
  level_name?: string;
  online_mode?: string;
  max_players?: string;
  difficulty?: string;
  gamemode?: string;
  pvp?: string;
  hardcore?: string;
  white_list?: string;
  motd?: string;
  view_distance?: string;
  simulation_distance?: string;
}

export interface BanEntry {
  name: string;
  reason?: string;
  permanent?: boolean;
  expires?: string | null;
}

export interface LogLine {
  time: string;
  level: string;
  kind: LogKind;
  message: string;
  player?: string | null;
  action?: 'Masuk' | 'Keluar' | null;
}

export type LogKind = 'Masuk' | 'Keluar' | 'Info' | 'Warn' | 'Error' | 'Lainnya';

export interface ServerSnapshot {
  address: string | null;
  bedrock: string | null;
  key_ok: boolean;
  panel_live: boolean;
  panel_error: string | null;
  status: PublicStatus | null;
  status_at: number;
  resources: PanelResourcePayload | null;
  stats: {
    cpu_pct?: number | null;
    uptime_ms?: number | null;
    cpu_limit?: number | null;
    memory_limit_bytes?: number | null;
    disk_limit_bytes?: number | null;
  } | null;
  bans: BanEntry[] | null;
  bans_total: number | null;
  properties: ServerProperties | null;
  log_lines: LogLine[];
  log_at: number | null;
  log_error: string | null;
  server_state?: string | null;
  version: number;
}

export interface ConnectionState {
  phase: 'connecting' | 'live' | 'error';
  attempt: number;
}
