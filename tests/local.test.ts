import assert from 'node:assert/strict';
import { parseBans, parseLog } from '../src/lib/local.ts';

const log = [
  '\x1b[32m[16:16:43] [Server thread/INFO]: DahIcee joined the game\x1b[0m',
  '[16:17:12] [Server thread/INFO]: DahIcee left the game',
  '[16:18:00] [Server thread/WARN]: koneksi dari 192.0.2.55:51234 ditolak',
  '[16:18:01] [Server thread/INFO]: uuid 00000000-0000-0000-0000-000000000001',
].join('\n');

const lines = parseLog(log);
assert.equal(lines.length, 4);
assert.equal(lines[0]!.time, '16:18:01', 'terbaru di atas');
const join = lines.find(l => l.action === 'Masuk')!;
assert.equal(join.player, 'DahIcee');
assert.equal(join.kind, 'Masuk');
const warn = lines.find(l => l.kind === 'Warn')!;
assert.ok(!warn.message.includes('192.0.2.55') && warn.message.includes('[IP]'), 'IP disamarkan');
assert.ok(!lines.some(l => l.message.includes('00000000-0000')), 'UUID disamarkan');
assert.throws(() => parseLog('bukan log'), /Format log/);

const bans = parseBans(JSON.stringify([
  { name: 'Permanen', reason: 'grief', expires: 'forever' },
  { name: 'Kedaluwarsa', expires: '2020-01-01 00:00:00 +0700' },
  { name: 'Aktif', expires: '2099-01-01 00:00:00 +0700' },
]));
assert.equal(bans.length, 2, 'ban kedaluwarsa dibuang');
assert.equal(bans.find(b => b.name === 'Permanen')!.permanent, true);
assert.throws(() => parseBans('{"a":1}'), /Format ban/);
assert.throws(() => parseBans('bukan json'), /JSON/);
console.log('OK parser: log + ban');
