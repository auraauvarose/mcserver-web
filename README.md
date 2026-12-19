# mcserver-web

Dasbor realtime untuk server Minecraft Aura. Frontend React + TypeScript (Vite),
dilayani oleh layanan Python stdlib yang membaca Altare API.

- Situs: <https://mcserver.auraauvarose.my.id>
- Alamat game: `mc.auraauvarose.my.id` (Java, SRV → `sg-sgp10.altare.global:25543`)
  · Bedrock `mc.auraauvarose.my.id:25600`
- Resource realtime (RAM/CPU/disk/jaringan) dari panel Pterodactyl `panel.altare.global`
  dengan kunci `ptlc_` (`PTERO_API_KEY` di config.json); API token `alt_` tidak boleh membuka live console.
- Hosting: Altare (Singapura), server id `253dab6b-b011-44a1-b5dc-43865cf837ab`

## Arsitektur

```
peramban ──HTTPS──> Cloudflare (proxied) ──tunnel──> VPS2
                                                     ├── cloudflared
                                                     └── aura-web (127.0.0.1:8097)
                                                          ├── /api/sse   → potret server tiap ~20 detik
                                                          ├── /api/status → potret tunggal (JSON)
                                                          └── berkas statis (dist/)
                                   aura-web ──> api.mcsrvstat.us (status publik, cache 5 menit)
                                   aura-web ──> console.altare.gg/api (Files API + analytics)
```

Token Altare hanya hidup di `/etc/aura-web/secrets.env` pada VPS dan tidak pernah
dikirim ke peramban. Berkas server dibaca backend, bukan klien.

## Sumber data

| Data | Sumber | Kesegaran |
| --- | --- | --- |
| Online/offline, jumlah pemain, versi | `api.mcsrvstat.us/3/<alamat>` | cache 5 menit (batas layanan) |
| Konsol (`logs/latest.log`) | Altare Files API | tiap 20 detik |
| Daftar ban, `server.properties` | Altare Files API | tiap 3 menit |
| Batas RAM/disk/CPU + state server | Altare `/analytics` | tiap 5 menit |

Server game dari template tidak menyimpan log di endpoint `/logs` (Altare Docs),
jadi konsol selalu dibaca dari `logs/latest.log` lewat Files API. `/analytics`
memberi batas resource dan state; titik pemakaian CPU/RAM baru terisi setelah
Altare sempat mengumpulkannya, jadi gauge bisa tampil "–" sementara.

## Menjalankan lokal

```bash
npm install
npm run dev        # http://127.0.0.1:5173, /api diteruskan ke aura-web lokal
npm run build      # hasil ke dist/
npm run lint       # tsc --noEmit
python3 tests/test_parse.py     # uji parser log/ban (backend)
node --experimental-strip-types tests/local.test.ts
```

Backend: letakkan `app.py` dan `aura_visits.py` di samping folder `dist/`, lalu:

```bash
ALTARE_TOKEN=alt_... AURA_PORT=8097 python3 app.py
```

Tanpa token Altare, dasbor tetap hidup dengan status publik; kolom konsol, ban,
dan pemakaian menunggu sampai token tersedia.

## Penerapan

1. `npm run build`
2. Unggah `dist/` ke `/opt/aura-web/dist/` pada VPS2. Folder `dist/` sengaja ikut
   di-commit (meski ada di `.gitignore`) supaya VPS bisa mengambil hasil build
   lewat HTTPS tanpa memasang Node:
   `deploy/publish.sh` membangun lalu push; timer `aura-web-deploy` di VPS
   menarik `dist/` dari `main` tiap 2 menit.
3. Letakkan `app.py` di `/opt/aura-web/app.py`, lalu `systemctl restart aura-web`.
4. Ingress Cloudflare Tunnel pada VPS2:

   ```yaml
   - hostname: mcserver.auraauvarose.my.id
     service: http://localhost:8097
   ```

Token Altare diisi sekali (scope `servers:view`, `servers:files`, `servers:console`):

```bash
printf 'ALTARE_TOKEN=alt_...' >> /etc/aura-web/secrets.env
chmod 0640 /etc/aura-web/secrets.env
systemctl restart aura-web
```

Atau buka `/setup` dengan token sekali pakai (`/opt/aura-web/setup-token.txt`).

## DNS game (Cloudflare, proxy OFF)

| Tipe | Nama | Isi |
| --- | --- | --- |
| CNAME | `mc` | `sg-sgp10.altare.global` |
| SRV | `_minecraft._tcp.mc` | prio 0, weight 5, port 25543, target `sg-sgp10.altare.global` |

Bedrock tidak membaca SRV: pemain mengetik `mc.auraauvarose.my.id:25600`.

## Sifat publik

Halaman ini publik: konsol, daftar ban, dan pemakaian server terlihat siapa pun
yang membuka alamatnya. Jangan mengaktifkan mode yang menampilkan alamat IP
pemain atau rincian sensitif lain.
