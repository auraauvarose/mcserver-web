#!/usr/bin/env python3
"""Uji mandiri untuk pembaca log aura-web.

Jalankan: python3 tests/test_parse.py
Hanya memakai fungsi murni dari app.py, tanpa menyalakan server atau jaringan.
"""
import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
spec = importlib.util.spec_from_file_location('aura_app', ROOT / 'app.py')
app = importlib.util.module_from_spec(spec)
spec.loader.exec_module(app)

kasus = 0


def cek(syarat, pesan):
    global kasus
    kasus += 1
    if not syarat:
        raise AssertionError(pesan)


baris_normal = app.parse_log_line('[16:16:43] [Server thread/INFO]: DahIcee joined the game')
cek(baris_normal is not None, 'baris Paper biasa harus terbaca')
cek(baris_normal['time'] == '16:16:43', 'jam harus utuh')
cek(baris_normal['kind'] == 'Info', 'jenis INFO -> Info')
cek(baris_normal['player'] == 'DahIcee', 'nama pemain harus terbaca')
cek(baris_normal['action'] == 'Masuk', 'peristiwa joined -> Masuk')

keluar = app.parse_log_line('[16:17:12] [Server thread/INFO]: DahIcee left the game')
cek(keluar['action'] == 'Keluar', 'peristiwa left -> Keluar')

peringatan = app.parse_log_line('[15:34:04] [Server thread/WARN]: **** SERVER IS RUNNING IN OFFLINE/INSECURE MODE!')
cek(peringatan['kind'] == 'Warn', 'jenis WARN -> Warn')
cek(peringatan['player'] is None, 'peringatan bukan peristiwa pemain')

tanpa_jenis = app.parse_log_line('[16:20:01] DahIcee joined the game')
cek(tanpa_jenis['time'] == '16:20:01', 'baris tanpa label tetap menyimpan jam')
cek(tanpa_jenis['action'] == 'Masuk', 'peristiwa tetap dikenali tanpa label')

kelebihan = app.parse_log_line('[16:20:02] [Server thread/INFO]: ' + 'x' * 900)
cek(len(kelebihan['message']) <= 700, 'pesan panjang harus dipotong')

berwarna = app.parse_log_line('\x1b[32m[16:21:00] [Server thread/INFO]: Warna ANSI dibersihkan\x1b[0m')
cek('\x1b' not in berwarna['message'], 'kode ANSI harus dibuang')
cek(berwarna['message'] == 'Warna ANSI dibersihkan', 'isi pesan tetap utuh')

ipv4 = app.parse_log_line('[16:22:00] [Server thread/INFO]: Pemain[/192.0.2.55:51234] logged in')
cek('192.0.2.55' not in ipv4['message'] and '[IP]' in ipv4['message'], 'IPv4 harus disamarkan')

ipv6 = app.parse_log_line('[16:22:01] [Server thread/WARN]: koneksi dari [2001:db8::1]:25565 ditolak')
cek('2001' not in ipv6['message'].replace('[IP]', ''), 'IPv6 harus disamarkan')

uuid = app.parse_log_line('[16:22:02] [Server thread/INFO]: uuid 00000000-0000-0000-0000-000000000001 terdaftar')
cek('00000000-0000' not in uuid['message'], 'UUID harus disamarkan')

cek(app.parse_log_line('   ') is None, 'baris kosong diabaikan')


# Format log Altare (Paper 26.3): peristiwa pemain ditulis "System chat: ...".
altare_masuk = app.parse_log_line('[16:07:02] [Server thread/INFO]: System chat: auraauvarose joined the game')
cek(altare_masuk['player'] == 'auraauvarose', 'nama pemain Altare terbaca')
cek(altare_masuk['action'] == 'Masuk', 'peristiwa Altare joined -> Masuk')

altare_keluar = app.parse_log_line('[16:08:52] [Server thread/INFO]: System chat: auraauvarose left the game')
cek(altare_keluar['action'] == 'Keluar', 'peristiwa Altare left -> Keluar')

altare_ip = app.parse_log_line('[16:07:02] [Server thread/INFO]: auraauvarose[/45.198.10.173:50166] logged in')
cek('45.198.10.173' not in altare_ip['message'], 'IP pemain Altare disamarkan')

print(f'lolos {kasus} pemeriksaan')
