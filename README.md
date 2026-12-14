# mcserver-web

Dasbor realtime untuk server Minecraft Aura. Frontend React + TypeScript (Vite),
dilayani oleh layanan Python stdlib yang mem-proxy panel Pterodactyl Solare.

- Situs: <https://mcserver.auraauvarose.my.id>
- Server game: `164.152.123.74:25951` (Paper 26.3, dihosting pihak ketiga)

## Arsitektur

```
peramban ──HTTPS──> Cloudflare (proxied) ──tunnel──> VPS2
                                                     ├── cloudflared
                                                     └── aura-web (127.0.0.1:8097)
                                                          ├── /api/sse   → potret server tiap ~5 detik
                                                          ├── /api/status → potret tunggal (JSON)
                                                          └── berkas statis (dist/)
                                   aura-web ──> api.mcsrvstat.us (status publik, cache 5 menit)
                                   aura-web ──> we.solare.cc (panel: resources, log, ban, properties)
```

Kunci API panel hanya hidup di `/etc/aura-web/secrets.env` pada VPS dan tidak pernah
dikirim ke peramban. Berkas server dibaca backend, bukan klien.

## Sumber data

| Data | Sumber | Kesegaran |
| --- | --- | --- |
| Online/offline, jumlah pemain, versi | `api.mcsrvstat.us/3/<alamat>` | cache 5 menit (batas layanan) |
| Konsol (`logs/latest.log`), CPU, RAM, disk, jaringan | panel Pterodactyl | tiap ~5 detik |
| Daftar ban, `server.properties` | panel (berkas) | tiap ~2 menit |

Endpoint `/logs` tidak tersedia di panel Solare (404), jadi konsol dibaca dari
`logs/latest.log` lewat endpoint berkas panel.

## Menjalankan lokal

```bash
npm install
npm run dev        # http://127.0.0.1:5173, /api diteruskan ke aura-web lokal
npm run build      # hasil ke dist/
npm run lint       # tsc --noEmit
```

Backend untuk pengembangan (dari repo ini tidak disertakan): letakkan `app.py`
di samping folder `dist/`, lalu:

```bash
AURA_PORT=8097 python3 app.py
```

Tanpa kunci panel, dasbor tetap hidup dengan status publik; kolom konsol, ban,
dan pemakaian menunggu sampai kunci tersedia.

## Penerapan

1. `npm run build`
2. Unggah `dist/` ke `/opt/aura-web/dist/` pada VPS2. Folder `dist/` sengaja ikut
   di-commit (meski ada di `.gitignore`) supaya VPS bisa mengambil hasil build
   lewat HTTPS tanpa memasang Node, misalnya:

   ```bash
   curl -fsSL https://github.com/auraauvarose/mcserver-web/archive/refs/tags/v1.0.0.tar.gz \
     | tar -xz --strip-components=1 -C /tmp/mcserver-web 'mcserver-web-1.0.0/dist'
   ```
3. Letakkan `app.py` di `/opt/aura-web/app.py`, lalu `systemctl restart aura-web`.
4. Ingress Cloudflare Tunnel pada VPS2:

   ```yaml
   - hostname: mcserver.auraauvarose.my.id
     service: http://localhost:8097
   ```

Kunci panel diisi sekali:

```bash
printf 'PTERO_API_KEY=...' > /etc/aura-web/secrets.env   # atau /opt/aura-web/set-key.sh
chmod 0640 /etc/aura-web/secrets.env
systemctl restart aura-web
```

## Sifat publik

Halaman ini publik: konsol, daftar ban, dan pemakaian server terlihat siapa pun
yang membuka alamatnya. Jangan mengaktifkan mode yang menampilkan alamat IP
pemain atau rincian sensitif lain.
