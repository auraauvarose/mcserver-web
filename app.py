#!/usr/bin/env python3
"""Aura — dasbor server Minecraft, hanya stdlib.

Sumber data:
  * api.mcsrvstat.us — status publik (online, pemain, versi, MOTD), cache 5 menit
  * Altare API (console.altare.gg/api) — berkas server lewat Files API:
    logs/latest.log, server.properties, banned-players.json; batas resource dan
    status dari /analytics

Kunci Altare dibaca dari /etc/aura-web/secrets.env (ALTARE_TOKEN) dan tidak
pernah dikirim ke peramban.
"""
import hmac
import json
import os
import re
import secrets
import signal
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlparse

import aura_visits

ROOT = Path(__file__).resolve().parent
FRONTEND = ROOT / 'dist'
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff',
         '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
         '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
         '.webmanifest': 'application/manifest+json'}
CONFIG_FILE = Path('/etc/aura-web/config.json')
SECRETS = Path('/etc/aura-web/secrets.env')
SETUP_FILE = ROOT / 'setup-token.txt'
ADDR = os.environ.get('AURA_ADDR', '127.0.0.1')
PORT = int(os.environ.get('AURA_PORT', '8097'))
ALTARE_API = 'https://console.altare.gg/api'
DEFAULT_SERVER = '253dab6b-b011-44a1-b5dc-43865cf837ab'
DEFAULT_ADDRESS = 'mc.auraauvarose.my.id'
DEFAULT_BEDROCK = 'mc.auraauvarose.my.id:25600'
UA = 'aura-dashboard/2.0 (+https://mcserver.auraauvarose.my.id)'
STATUS_BASE = 'https://api.mcsrvstat.us/3/'
LOG_POLL = 20          # berkas log game: 3 permintaan/menit, jauh di bawah batas 600
LIVE_POLL = 5          # /resources panel Pterodactyl: murah dan realtime
FILES_POLL = 180       # properties + daftar ban jarang berubah
STATUS_POLL = 60       # mcsrvstat punya cache 5 menit di sisi mereka
ANALYTICS_POLL = 300   # batas resource nyaris tetap

STATE: dict = {
    'address': None,
    'bedrock': None,
    'tenant': None,
    'server': None,
    'key_ok': False,
    'panel_error': None,
    'resources': None,
    'stats': None,
    'bans': None,
    'properties': None,
    'caps': None,
    'status': None,
    'status_at': 0,
    'log_lines': [],
    'log_at': None,
    'log_error': None,
    'limits': None,
    'live': None,
    'live_state': None,
    'analytics_usage': None,
    'analytics_state': None,
}
STATE_LOCK = threading.Lock()
BROADCAST = threading.Condition()
CONFIG = {}


def log(message):
    print(message, flush=True)


def read_config():
    data = {}
    if CONFIG_FILE.is_file():
        try:
            data = json.loads(CONFIG_FILE.read_text('utf-8'))
        except (OSError, ValueError) as exc:
            log(f'config.json tidak terbaca: {exc}')
    for line in _secret_lines():
        if '=' in line:
            name, value = line.split('=', 1)
            data.setdefault(name.strip(), value.strip())
    return data


def _secret_lines():
    try:
        return SECRETS.read_text('utf-8').splitlines()
    except OSError:
        return []


def token():
    return str(os.environ.get('ALTARE_TOKEN') or CONFIG.get('ALTARE_TOKEN') or '').strip()


def sanitize(value, limit=64):
    return re.sub(r'[^A-Za-z0-9_.:-]', '', str(value or ''))[:limit]


class PanelError(Exception):
    pass


def request(path, params='', timeout=20, binary=False):
    """GET ke Altare API. path relatif terhadap ALTARE_API."""
    url = ALTARE_API + path
    if params:
        url = f'{url}?{params}'
    req = urllib.request.Request(url, headers={
        'Accept': 'application/json',
        'User-Agent': UA,
        'Authorization': f'Bearer {token()}',
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            body = response.read()
    except urllib.error.HTTPError as exc:
        detail = ''
        try:
            detail = exc.read().decode('utf-8', 'replace')[:120]
        except OSError:
            pass
        raise PanelError(f'HTTP {exc.code} {detail}'.strip()) from None
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise PanelError(str(exc.reason if hasattr(exc, 'reason') else exc)) from None
    if binary:
        return body
    try:
        return json.loads(body.decode('utf-8', 'replace'))
    except ValueError:
        raise PanelError('Balasan bukan JSON') from None


def server_path(suffix):
    tenant = STATE['tenant']
    server = STATE['server']
    if not tenant or not server:
        raise PanelError('tenant/server belum diketahui')
    return f'/tenants/{tenant}/servers/{server}{suffix}'


def read_file(name, timeout=25):
    """Baca berkas server lewat Files API (bukan endpoint /logs, yang kosong
    untuk server dari template)."""
    data = request(server_path('/files/contents') + '?path=' + quote(name, safe=''), timeout=timeout)
    if isinstance(data, dict):
        return str(data.get('content') or '')
    return data.decode('utf-8', 'replace') if isinstance(data, bytes) else ''


def resolve_server():
    """tenantId dari /api-tokens/self, serverId dari config atau daftar server."""
    data = request('/api-tokens/self')
    team = (data or {}).get('team') or {}
    tenant = sanitize(team.get('id'), 40)
    if not tenant:
        raise PanelError('token tidak memuat team')
    with STATE_LOCK:
        STATE['tenant'] = tenant
    wanted = sanitize(CONFIG.get('ALTARE_SERVER') or DEFAULT_SERVER, 40)
    listing = request(f'/tenants/{tenant}/servers')
    items = (listing or {}).get('items') or []
    ids = {sanitize(item.get('id'), 40) for item in items}
    if wanted and wanted in ids:
        return wanted
    if items:
        return sanitize(items[0].get('id'), 40)
    raise PanelError('tidak ada server di tim ini')


def fetch_address():
    return str(CONFIG.get('MC_ADDRESS') or DEFAULT_ADDRESS).strip()


def fetch_bedrock():
    return str(CONFIG.get('MC_BEDROCK') or DEFAULT_BEDROCK).strip()


def poll_status():
    address = STATE['address']
    if not address:
        return
    url = STATUS_BASE + quote(address, safe='.:-')
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            data = json.loads(response.read().decode('utf-8', 'replace'))
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        log(f'status publik gagal: {exc}')
        return
    with STATE_LOCK:
        STATE['status'] = data
        STATE['status_at'] = time.time()
    refresh_resources()


def number(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value))
    except (TypeError, ValueError):
        return None


def fetch_analytics():
    """Batas resource + keadaan server dari Altare. Titik pemakaian CPU/RAM di
    sini baru terisi setelah Altare sempat mengumpulkannya."""
    data = request(server_path('/analytics'), timeout=25)
    limits = (data or {}).get('limits') or {}
    memory = number(limits.get('memoryMb'))
    disk = number(limits.get('diskMb'))
    cpu = number(limits.get('cpuPercent'))
    points = (data or {}).get('points') or []
    latest = None
    for point in reversed(points):
        if point.get('memoryAvg') is not None or point.get('cpuAvg') is not None:
            latest = point
            break
    state = None
    for period in reversed((data or {}).get('periods') or []):
        if period.get('state'):
            state = period['state']
            break

    usage = {
        'memory_bytes': int(latest['memoryAvg'] * 1024 * 1024) if latest and latest.get('memoryAvg') is not None else None,
        'cpu_absolute': latest.get('cpuAvg') if latest else None,
        'disk_bytes': int(latest['diskAvg'] * 1024 * 1024) if latest and latest.get('diskAvg') is not None else None,
        'network_rx_bytes': int(latest['rxBytes']) if latest and latest.get('rxBytes') is not None else None,
        'network_tx_bytes': int(latest['txBytes']) if latest and latest.get('txBytes') is not None else None,
        'uptime': None,
    }
    with STATE_LOCK:
        STATE['limits'] = {'memory': memory, 'disk': disk, 'cpu': cpu}
        STATE['analytics_state'] = state
        STATE['analytics_usage'] = usage if latest else None
    refresh_resources()


def panel_key():
    return str(CONFIG.get('PTERO_API_KEY') or '').strip()


def panel_request(path, timeout=15):
    """GET ke panel Pterodactyl Altare (panel.altare.global) dengan kunci klien
    ptlc_ — hanya dipakai untuk /resources (pemakaian langsung)."""
    base = str(CONFIG.get('PTERO_PANEL') or 'https://panel.altare.global').rstrip('/')
    req = urllib.request.Request(base + path, headers={
        'Accept': 'application/json',
        'User-Agent': UA,
        'Authorization': f"Bearer {panel_key()}",
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            return json.loads(response.read().decode('utf-8', 'replace'))
    except urllib.error.HTTPError as exc:
        raise PanelError(f'HTTP {exc.code}') from None
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise PanelError(str(exc.reason if hasattr(exc, 'reason') else exc)) from None


def fetch_live_resources():
    """Pemakaian RAM/CPU/disk/jaringan realtime dari panel."""
    ident = sanitize(CONFIG.get('PTERO_SERVER') or 'ab414889', 40)
    data = panel_request(f'/api/client/servers/{ident}/resources')
    attrs = (data or {}).get('attributes') or {}
    res = attrs.get('resources') or {}
    if not isinstance(res, dict):
        raise PanelError('resources tidak berbentuk objek')
    usage = {
        'memory_bytes': number(res.get('memory_bytes')),
        'cpu_absolute': number(res.get('cpu_absolute')),
        'disk_bytes': number(res.get('disk_bytes')),
        'network_rx_bytes': number(res.get('network_rx_bytes')),
        'network_tx_bytes': number(res.get('network_tx_bytes')),
        'uptime': number(res.get('uptime')),
    }
    with STATE_LOCK:
        STATE['live'] = usage
        STATE['live_state'] = str(attrs.get('current_state') or '') or None
    refresh_resources()


def refresh_resources():
    with STATE_LOCK:
        limits = STATE['limits'] or {}
        usage = STATE['live'] or STATE['analytics_usage'] or {
            'memory_bytes': None, 'cpu_absolute': None, 'disk_bytes': None,
            'network_rx_bytes': None, 'network_tx_bytes': None, 'uptime': None,
        }
        state = STATE['live_state'] or STATE['analytics_state']
        if not state and STATE['status']:
            state = 'running' if STATE['status'].get('online') else 'offline'
        memory, disk, cpu = limits.get('memory'), limits.get('disk'), limits.get('cpu')
        STATE['resources'] = {
            'current_state': state or 'unknown',
            'is_suspended': False,
            'resources': usage,
            'limits': {'memory': memory, 'disk': disk, 'cpu': cpu},
        }
        uptime = usage.get('uptime')
        STATE['stats'] = {
            'uptime_ms': int(uptime) if uptime and uptime > 0 else None,
            'cpu_pct': usage.get('cpu_absolute'),
            'cpu_limit': int(cpu) if cpu else None,
            'memory_limit_bytes': int(memory * 1024 * 1024) if memory else None,
            'disk_limit_bytes': int(disk * 1024 * 1024) if disk else None,
        }


def strip_format(text):
    plain = re.sub(r'\x1b\[[0-9;]*[A-Za-z]', '', text)
    plain = re.sub(r'§.', '', plain)
    return re.sub(r'\s+$', '', plain)


def mask_line(line):
    line = re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b', '[IP]', line)
    line = re.sub(r'\[[\da-fA-F:]{2,}\](?::\d+)?', '[IP]', line)
    line = re.sub(r'\b[\da-fA-F]{8}-(?:[\da-fA-F]{4}-){3}[\da-fA-F]{12}\b', '[ID]', line)
    return line[:700]


def parse_log_line(raw):
    line = strip_format(raw)
    if not line.strip():
        return None
    # Jam dan label jenis boleh tidak ada; keduanya opsional.
    match = re.match(
        r'^\[?(\d{2}:\d{2}:\d{2})\]?\s*(?:\[[^\]]*/)?\s*(INFO|WARN|ERROR|FATAL|DEBUG|TRACE)?\]?\s*:?\s*(.*)$',
        line,
    )
    if match:
        clock = match.group(1)
        level = match.group(2) or ''
        message = match.group(3) or ''
    else:
        clock, level, message = time.strftime('%H:%M:%S'), '', line
    # Paper 26.x menulis "System chat: nama joined the game" untuk peristiwa pemain.
    event = re.search(r'(?:^|: )([\w.]{1,16}) (joined|left) the game\b', message)
    kinds = {'INFO': 'Info', 'WARN': 'Warn', 'ERROR': 'Error', 'FATAL': 'Error', 'DEBUG': 'Lainnya', 'TRACE': 'Lainnya'}
    return {
        'time': clock,
        'level': level or 'LOG',
        'kind': kinds.get(level, 'Lainnya'),
        'message': mask_line(message),
        'player': event.group(1) if event else None,
        'action': ('Masuk' if event.group(2) == 'joined' else 'Keluar') if event else None,
    }


def fetch_logs():
    text = read_file('/logs/latest.log').replace('\r\n', '\n')
    lines = [l for l in text.split('\n') if l.strip()][-800:]
    with STATE_LOCK:
        STATE['log_lines'] = [l for l in (parse_log_line(x) for x in lines) if l][-400:]
        STATE['log_at'] = time.time()
        STATE['log_error'] = None


def fetch_bans():
    items = json.loads(read_file('/banned-players.json', timeout=20) or '[]')
    now = time.time()
    active = {}
    for entry in items if isinstance(items, list) else []:
        name = str(entry.get('name') or '').strip()
        expires = str(entry.get('expires') or '')
        if not name or not expires:
            continue
        until = None
        if expires != 'forever':
            iso = re.sub(r'^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-]\d\d)(\d\d)$', r'\1T\2\3:\4', expires)
            try:
                until = time.mktime(time.strptime(iso.replace('T', ' ')[:19], '%Y-%m-%d %H:%M:%S'))
                zone = re.search(r'([+-])(\d\d):?(\d\d)$', iso)
                if zone:
                    offset = int(zone.group(2)) * 3600 + int(zone.group(3)) * 60
                    until -= offset if zone.group(1) == '+' else -offset
            except ValueError:
                until = None
        if until is not None and until <= now:
            continue
        key = str(entry.get('uuid') or name).lower()
        candidate = {
            'name': name,
            'reason': str(entry.get('reason') or '')[:300],
            'permanent': expires == 'forever',
            'expires': None if expires == 'forever' else expires,
        }
        if key not in active or (not candidate['permanent'] and active[key]['permanent']):
            active[key] = candidate
    with STATE_LOCK:
        STATE['bans'] = sorted(active.values(), key=lambda b: b['name'].lower())[:500]


def fetch_properties():
    props = {}
    for line in read_file('/server.properties', timeout=20).splitlines():
        if '=' in line and not line.startswith('#'):
            key, value = line.split('=', 1)
            props[key.strip()] = value.strip()
    safe = {
        'level_name': props.get('level-name', ''),
        'online_mode': props.get('online-mode', ''),
        'max_players': props.get('max-players', ''),
        'difficulty': props.get('difficulty', ''),
        'gamemode': props.get('gamemode', ''),
        'pvp': props.get('pvp', ''),
        'hardcore': props.get('hardcore', ''),
        'white_list': props.get('white-list', ''),
        'motd': props.get('motd', '')[:120],
        'view_distance': props.get('view-distance', ''),
        'simulation_distance': props.get('simulation-distance', ''),
    }
    with STATE_LOCK:
        STATE['properties'] = safe


def fetch_caps():
    data = request(server_path('/files') + '?path=%2F', timeout=20)
    names = {item.get('name') for item in (data or {}).get('items') or []}
    with STATE_LOCK:
        STATE['caps'] = {
            'bans': 'banned-players.json' in names,
            'properties': 'server.properties' in names,
        }
    return STATE['caps']


def worker():
    """Satu putaran: log tiap 20 detik, pemakaian live tiap 5 detik bila kunci
    panel ada, berkas lain sesuai jadwalnya."""
    ready = False
    # Sebar permintaan pertama supaya tidak menabrak API berbarengan:
    # berkas pada detik ke-15, analytics pada detik ke-30, lalu tiap jeda normal.
    now = time.time()
    files_at = now - FILES_POLL + 15
    analytics_at = now - ANALYTICS_POLL + 30
    logs_at = 0.0
    live_at = 0.0
    backoff = 0.0
    live_error = None
    while True:
        started = time.time()
        try:
            if not ready or not STATE['server']:
                STATE['server'] = resolve_server()
                ready = True
                log(f"server Altare: {STATE['server']}")
                fetch_caps()
            if time.time() - logs_at >= LOG_POLL:
                logs_at = time.time()
                fetch_logs()
            if time.time() - files_at > FILES_POLL:
                files_at = time.time()
                if STATE['caps'] and STATE['caps'].get('bans'):
                    fetch_bans()
                if STATE['caps'] and STATE['caps'].get('properties'):
                    fetch_properties()
            if time.time() - analytics_at > ANALYTICS_POLL:
                analytics_at = time.time()
                fetch_analytics()
            with STATE_LOCK:
                STATE['key_ok'] = True
                STATE['panel_error'] = None
            backoff = 0.0
        except PanelError as exc:
            message = str(exc)
            transient = message.startswith(('HTTP 429', 'HTTP 5')) or 'timed out' in message
            with STATE_LOCK:
                STATE['panel_error'] = message
                STATE['log_error'] = message
                # 429/5xx bukan salah token: data lama tetap ditampilkan.
                if not transient:
                    STATE['key_ok'] = False
            log(f'altare gagal: {message}')
            if message.startswith(('HTTP 401', 'HTTP 403', 'HTTP 404')):
                ready = False
                time.sleep(25)
            elif transient:
                # Altare membatasi permintaan; mundur dua kali lipat sampai 5 menit.
                backoff = min(300.0, (backoff or 20.0) * 2)
                log(f'mundur {int(backoff)} detik')
                time.sleep(backoff)
        except Exception as exc:  # noqa: BLE001 - pelacakan sederhana
            log(f'putaran gagal: {exc!r}')
        if panel_key() and time.time() - live_at >= LIVE_POLL:
            live_at = time.time()
            try:
                fetch_live_resources()
                live_error = None
            except PanelError as exc:
                if str(exc) != live_error:
                    log(f'panel live gagal: {exc}')
                live_error = str(exc)
        if time.time() - STATE['status_at'] > STATUS_POLL:
            try:
                poll_status()
            except Exception as exc:  # noqa: BLE001
                log(f'status gagal: {exc!r}')
        bump()
        tick = LIVE_POLL if panel_key() else LOG_POLL
        time.sleep(max(1.0, tick - (time.time() - started)))


def bump():
    with BROADCAST:
        BROADCAST.notify_all()


def snapshot():
    with STATE_LOCK:
        data = {
            'address': STATE['address'],
            'bedrock': STATE['bedrock'],
            'key_ok': STATE['key_ok'],
            'panel_error': STATE['panel_error'],
            'panel_live': STATE['key_ok'],
            'resources': STATE['resources'],
            'stats': STATE['stats'],
            'bans': STATE['bans'],
            'properties': STATE['properties'],
            'status': STATE['status'],
            'status_at': STATE['status_at'],
            'log_at': STATE['log_at'],
            'log_error': STATE['log_error'],
            'log_lines': STATE['log_lines'],
            'server_state': STATE['live_state'] or STATE['analytics_state'],
            'version': int(time.time()),
        }
    data['bans_total'] = None if data['bans'] is None else len(data['bans'])
    return data


class Handler(BaseHTTPRequestHandler):
    server_version = 'aura'
    sys_version = ''

    def log_message(self, *_args):
        pass

    def send_bytes(self, body, status=200, ctype='application/json; charset=utf-8', long_cache=False):
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable' if long_cache else 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def send_json(self, data, status=200):
        self.send_bytes(json.dumps(data, ensure_ascii=False).encode('utf-8'), status)

    def do_POST(self):
        path = urlparse(self.path).path
        if path == '/api/setup':
            return self.setup_submit()
        if path == '/api/visit':
            return self.visit_beacon()
        return self.send_json({'error': 'tidak ditemukan'}, 404)

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ('/', '/index.html'):
            return self.static_file('index.html', 'text/html; charset=utf-8', long_cache=False)
        if path.startswith('/assets/') or path == '/favicon.ico' or path == '/robots.txt':
            return self.static_file(path.lstrip('/'))
        if path in ('/setup', '/setup.html'):
            return self.setup_page()
        if path == '/favicon.svg':
            return self.static_file('favicon.svg')
        if path == '/api/status':
            return self.send_json(snapshot())
        if path == '/api/sse':
            return self.stream()
        if path == '/healthz':
            return self.send_json({'ok': True})
        return self.send_json({'error': 'tidak ditemukan'}, 404)

    def visit_beacon(self):
        """Catat kunjungan lalu kirim ke Telegram di latar belakang.

        Selalu menjawab 204 supaya peramban tidak menunggu dan tidak pernah
        melihat galat walau Telegram sedang tidak bisa dihubungi.
        """
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        body = {}
        if 0 < length <= 4096:
            try:
                body = json.loads(self.rfile.read(length).decode('utf-8', 'replace'))
            except (ValueError, UnicodeDecodeError):
                body = {}
        path = str(body.get('path') or '/')[:200]
        if not path.startswith('/'):
            path = '/'
        referrer = ' '.join(str(body.get('referrer') or '').split())[:200]
        threading.Thread(
            target=aura_visits.notify_visit,
            args=(self.headers, self.client_address[0], path, referrer,
                  self.headers.get('User-Agent') or ''),
            daemon=True,
        ).start()
        self.send_response(204)
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

    def setup_token(self):
        try:
            name = SETUP_FILE.read_text('utf-8').strip()
        except OSError:
            return ''
        return name if len(name) >= 20 else ''

    def save_config_key(self, key):
        """Tulis kunci ke config.json dengan izin ketat."""
        data = {}
        if CONFIG_FILE.is_file():
            try:
                data = json.loads(CONFIG_FILE.read_text('utf-8'))
            except (OSError, ValueError):
                data = {}
        data['ALTARE_TOKEN'] = key
        data.pop('PTERO_API_KEY', None)
        payload = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
        flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC
        handle = os.open(CONFIG_FILE, flags, 0o640)
        try:
            os.write(handle, payload)
        finally:
            os.close(handle)
        try:
            os.chmod(CONFIG_FILE, 0o640)
        except OSError:
            pass

    def setup_page(self):
        template = FRONTEND / 'pages' / 'setup.html'
        if not template.is_file():
            return self.send_json({'error': 'halaman setup tidak ada di dist/pages/'}, 404)
        html = template.read_text('utf-8').replace('__CSRF__', self.setup_token())
        return self.send_bytes(html.encode('utf-8'), ctype='text/html; charset=utf-8', long_cache=False)

    def setup_submit(self):
        expected = self.setup_token()
        if not expected:
            return self.send_json({'ok': False, 'message': 'Penyiapan sudah tidak berlaku. Hapus /opt/aura-web/setup-token.txt bila perlu mengulang.'}, 403)
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 4096:
            return self.send_json({'ok': False, 'message': 'Permintaan tidak wajar.'}, 400)
        try:
            payload = json.loads(self.rfile.read(length).decode('utf-8', 'replace'))
        except (ValueError, UnicodeDecodeError):
            return self.send_json({'ok': False, 'message': 'Data terkirim tidak terbaca.'}, 400)
        given = str(payload.get('csrf') or '')
        key = str(payload.get('key') or '').strip()
        if not hmac.compare_digest(given, expected):
            return self.send_json({'ok': False, 'message': 'Token tidak cocok. Muat ulang halaman.'}, 403)
        if not 20 <= len(key) <= 200 or not re.fullmatch(r'[A-Za-z0-9._-]+', key):
            return self.send_json({'ok': False, 'message': 'Kunci tidak berbentuk kunci API Altare (huruf, angka, titik, garis).'}, 400)
        try:
            self.save_config_key(key)
        except OSError as exc:
            return self.send_json({'ok': False, 'message': f'Gagal menulis konfigurasi: {exc}'}, 500)
        # Halaman penyiapan bersifat sekali pakai: token dimusnahkan setelah dipakai.
        try:
            SETUP_FILE.unlink()
        except OSError:
            pass
        return self.send_json({'ok': True, 'message': 'Kunci tersimpan. Layanan dimuat ulang untuk memakainya.'})

    def static_file(self, name, ctype=None, long_cache=True):
        try:
            target = (FRONTEND / name).resolve()
            target.relative_to(FRONTEND.resolve())
        except (ValueError, OSError):
            return self.send_json({'error': 'tidak ditemukan'}, 404)
        if not target.is_file():
            return self.send_json({'error': 'tidak ditemukan'}, 404)
        # Nama berkas Vite sudah memuat hash, jadi aman disimpan lama.
        return self.send_bytes(target.read_bytes(), ctype=ctype or TYPES.get(target.suffix, 'application/octet-stream'),
                               long_cache=long_cache)

    def stream(self):
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Accel-Buffering', 'no')
        self.end_headers()
        last = 0
        try:
            first = snapshot()
            self.wfile.write(f'data: {json.dumps(first, ensure_ascii=False)}\n\n'.encode('utf-8'))
            self.wfile.flush()
            while True:
                with BROADCAST:
                    BROADCAST.wait(timeout=8)
                payload = snapshot()
                if payload['version'] != last:
                    last = payload['version']
                    self.wfile.write(f'data: {json.dumps(payload, ensure_ascii=False)}\n\n'.encode('utf-8'))
                else:
                    self.wfile.write(b': tetap\n\n')
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass


def main():
    global CONFIG
    CONFIG = read_config()
    STATE['address'] = fetch_address()
    STATE['bedrock'] = fetch_bedrock()
    if not token():
        log('ALTARE_TOKEN belum diisi di /etc/aura-web/secrets.env')
    threading.Thread(target=worker, daemon=True, name='worker').start()
    # Halaman /setup menulis kunci ke config.json; muat ulang agar langsung dipakai.
    def watch_config():
        stamp = CONFIG_FILE.stat().st_mtime if CONFIG_FILE.is_file() else 0
        while True:
            time.sleep(10)
            try:
                latest = CONFIG_FILE.stat().st_mtime if CONFIG_FILE.is_file() else 0
            except OSError:
                continue
            if latest != stamp:
                stamp = latest
                log('config.json berubah, memuat ulang layanan')
                os.execv(sys.executable, [sys.executable, str(ROOT / 'app.py')])

    threading.Thread(target=watch_config, daemon=True, name='watch-config').start()
    server = ThreadingHTTPServer((ADDR, PORT), Handler)
    server.daemon_threads = True
    signal.signal(signal.SIGTERM, lambda *_: server.shutdown())
    log(f'aura-web mendengarkan di http://{ADDR}:{PORT}')
    server.serve_forever()


if __name__ == '__main__':
    main()
