// Essais sans fenêtre : node test/logique.test.js [voix.wav]
import fs from 'node:fs'; import assert from 'node:assert/strict';
import * as S from '../src/ui/silences.js'; import * as C from '../src/ui/scene.js';
const wav = f => { const b = fs.readFileSync(f); let p = 12, sr = 0, ch = 1; while (p < b.length) { const id = b.toString('latin1', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') { ch = b.readUInt16LE(p + 10); sr = b.readUInt32LE(p + 12); } if (id === 'data') { const k = Math.floor(Math.min(n, b.length - p - 8) / 2 / ch), x = new Float32Array(k); for (let i = 0; i < k; i++) x[i] = b.readInt16LE(p + 8 + i * 2 * ch) / 32768; return [x, sr]; } p += 8 + n + (n & 1); } };

// une voix fabriquée : 1 s de bruit, 2 s de voix, 1 s de bruit, 5 s de voix sans pause, 0,8 s, 1 s de voix
const sr = 16000, blocs = [[1, 0], [2, 1], [1, 0], [5, 1], [0.8, 0], [1, 1], [1, 0]], x = [];
for (const [d, v] of blocs) for (let i = 0; i < d * sr; i++) x.push((Math.random() - 0.5) * 0.002 + (v ? Math.sin(i / 12) * 0.1 : 0));
let db = S.energie(Float32Array.from(x), sr), act = S.voixActive(db), par = S.paroles(act, db), g = S.garder(par, x.length / sr);
assert.equal(par.length, 3, 'trois paroles'); assert.ok(Math.abs(S.dureeDe(g) - 8.7) < 0.3, 'durée gardée ' + S.dureeDe(g));
const m = S.versMontage(4.5, g); assert.ok(Math.abs(S.versPrise(m, g) - 4.5) < 0.01, 'aller-retour des temps');
assert.deepEqual(S.moins([[0, 10]], [[2, 3], [9, 12]]), [[0, 2], [3, 9]]);
// la mise en page ne sort jamais de l'image
for (const f of ['v', 'h']) for (const d of ['bulle', 'cote', 'visage', 'ecran', 'entier']) { const M = C.mise(f, d), [W, H] = C.TAILLE[f]; for (const [a, b, w, h] of [M.ecran, M.visage]) assert.ok(a >= 0 && b >= 0 && a + w <= W && b + h <= H, f + d); }
const p = [{ debut: 0, fin: 3, nom: 'visage' }]; assert.equal(C.miseA(1, 'v', 'bulle', p).visage[3], 1920); assert.equal(C.miseA(5, 'v', 'bulle', p).visage[3], 420);
console.log('logique : bon');

if (process.argv[2]) {
  const [v, r] = wav(process.argv[2]); console.time('analyse'); db = S.energie(v, r); act = S.voixActive(db); par = S.paroles(act, db); g = S.garder(par, v.length / r); console.timeEnd('analyse');
  console.log('durée', (v.length / r).toFixed(1), '->', S.dureeDe(g).toFixed(1), '; silences :', S.trous(g, v.length / r).map(([a, b]) => a.toFixed(2) + '-' + b.toFixed(2)).join('  '));
}
