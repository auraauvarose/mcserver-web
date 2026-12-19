"""Notifikasi kunjungan ke Telegram untuk dasbor MabarMC.

Dipisah dari app.py supaya bisa dites tanpa jaringan dan tanpa panel.
Kunci dibaca dari /etc/aura-web/secrets.env (gaya sama dengan app.py):
    TELEGRAM_BOT_TOKEN=...
    TELEGRAM_CHAT_ID=...
Kalau salah satu kosong, modul tidak melakukan apa pun.
"""
import ipaddress
import json
import threading
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

SECRETS = Path('/etc/aura-web/secrets.env')
UNKNOWN = 'unknown'

# Penjaga burst: dua kiriman dalam hitungan detik (mis. double-submit) diabaikan.
# Bukan jeda 6 jam — setiap kunjungan sungguhan tetap dilaporkan realtime.
DEDUP_SECONDS = 3
_seen = {}
_seen_lock = threading.Lock()

MONTHS_ID = ('Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
             'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des')


def read_secrets(path=SECRETS):
    data = {}
    try:
        for line in Path(path).read_text('utf-8').splitlines():
            line = line.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            name, value = line.split('=', 1)
            data[name.strip()] = value.strip().strip('"').strip("'")
    except OSError:
        pass
    return data


def client_ip(headers, fallback):
    """Cloudflare menaruh IP asli di CF-Connecting-IP; tunnel meneruskannya."""
    for name in ('CF-Connecting-IP', 'X-Forwarded-For', 'X-Real-IP'):
        value = (headers.get(name) or '').split(',')[0].strip()
        if value:
            return value[:64]
    return (fallback or UNKNOWN)[:64]


def short_ip(ip):
    """IPv6 panjang diringkas agar pesan Telegram tetap satu baris."""
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return ip
    if addr.version == 6:
        parts = addr.compressed.split(':')
        if len(parts) > 5:
            return ':'.join(parts[:3]) + ':…:' + ':'.join(parts[-2:])
    return addr.compressed


def visit_location(headers):
    country = (headers.get('CF-IPCountry') or '').strip().upper()
    region = (headers.get('CF-IPRegion') or '').strip()
    city = (headers.get('CF-IPCity') or '').strip()
    parts = [p for p in (country, region, city) if p]
    return ' - '.join(parts) if parts else 'Tidak terdeteksi'


def ua_info(ua):
    low = (ua or '').lower()
    if 'ipad' in low or 'tablet' in low:
        device = 'Tablet'
    elif 'iphone' in low or 'mobile' in low or 'android' in low:
        device = 'Mobile'
    else:
        device = 'Desktop'

    probes = (
        ('iPhone', ('iphone',)), ('iPad', ('ipad',)), ('Samsung', ('samsung', 'sm-')),
        ('Xiaomi', ('xiaomi', 'redmi', 'mi 1', 'mi 9', 'mi a')), ('POCO', ('poco',)),
        ('OPPO', ('oppo', 'cph')), ('vivo', ('vivo',)), ('realme', ('realme',)),
        ('Huawei', ('huawei', 'hmscore')), ('HONOR', ('honor',)), ('Pixel', ('pixel',)),
        ('OnePlus', ('oneplus',)), ('Asus', ('asus',)), ('Lenovo', ('lenovo',)),
        ('Motorola', ('motorola', 'moto ')), ('Infinix', ('infinix',)),
    )
    brand = next((label for label, needles in probes if any(n in low for n in needles)), 'Tidak terdeteksi')

    if 'edg/' in low:
        browser = 'Edge'
    elif 'opr/' in low or 'opera' in low:
        browser = 'Opera'
    elif 'firefox/' in low or 'fxios' in low:
        browser = 'Firefox'
    elif 'chrome/' in low or 'crios' in low:
        browser = 'Chrome'
    elif 'safari/' in low:
        browser = 'Safari'
    else:
        brand, device, browser = brand, device, 'Browser'
    return brand, device, browser


def wib_now():
    return datetime.now(timezone(timedelta(hours=7)))


def visit_message(ip, path, referrer, headers, ua, now=None):
    now = now or wib_now()
    brand, device, browser = ua_info(ua)
    when = f"{now.day:02d} {MONTHS_ID[now.month - 1]} {now.year}, {now:%H.%M} WIB"
    lines = [
        '👀 Ada yang membuka website MabarMC',
        '',
        f'Waktu     : {when}',
        f'IP        : {short_ip(ip)}',
        f'Merek     : {brand}',
        f'Perangkat : {device} · {browser}',
        f'Lokasi    : {visit_location(headers)}',
        f'Halaman   : {path}',
    ]
    if referrer:
        lines.append(f'Referer   : {referrer}')
    return '\n'.join(lines)


def should_notify(ip, now=None):
    """True kalau IP ini belum dinotifikasi dalam jendela DEDUP_SECONDS."""
    now = now if now is not None else time.time()
    with _seen_lock:
        last = _seen.get(ip)
        if last is not None and now - last < DEDUP_SECONDS:
            return False
        _seen[ip] = now
        if len(_seen) > 5000:
            cutoff = now - DEDUP_SECONDS
            for key, stamp in list(_seen.items()):
                if stamp < cutoff:
                    del _seen[key]
        return True


def send_telegram(text, secrets=None):
    data = secrets if secrets is not None else read_secrets()
    token = (data.get('TELEGRAM_BOT_TOKEN') or '').strip()
    chat_id = (data.get('TELEGRAM_CHAT_ID') or '').strip()
    if not token or not chat_id:
        return False
    payload = json.dumps({
        'chat_id': chat_id,
        'text': text,
        'disable_web_page_preview': True,
    }).encode('utf-8')
    request = urllib.request.Request(
        f'https://api.telegram.org/bot{token}/sendMessage',
        data=payload,
        headers={'Content-Type': 'application/json'},
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status == 200
    except Exception as exc:
        # URL memuat token; cukup cetak nama kelasnya.
        print(f'telegram: {type(exc).__name__}', flush=True)
        return False


def notify_visit(headers, fallback_ip, path, referrer='', ua=''):
    """Kirim satu notifikasi. Tidak pernah melempar; situs tetap jalan."""
    try:
        ip = client_ip(headers, fallback_ip)
        if not ip or ip == UNKNOWN:
            return False
        secrets = read_secrets()
        if not secrets.get('TELEGRAM_BOT_TOKEN') or not secrets.get('TELEGRAM_CHAT_ID'):
            return False
        if not should_notify(ip):
            print(f'visit: burst dilewati {ip[:24]}', flush=True)
            return False
        safe_path = (path or '/')[:200]
        safe_ref = ' '.join((referrer or '').split())[:200]
        sent = send_telegram(visit_message(ip, safe_path, safe_ref, headers, ua), secrets)
        print(f'visit: {"terkirim" if sent else "GAGAL"} {ip[:24]} {visit_location(headers)} {safe_path}', flush=True)
        return sent
    except Exception as exc:
        print(f'visit: gagal {type(exc).__name__}', flush=True)
        return False

