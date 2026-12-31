import test from 'node:test'; import assert from 'node:assert/strict'; import { suivre, ou, zones, combien, auDepart, lireVisages, PAR_SECONDE } from '../src/ui/visages.js';
const F = 9 / 16, film = (s, f) => Array.from({ length: s * PAR_SECONDE }, (_, i) => { const t = i / PAR_SECONDE; return { t, l: f(t).filter(Boolean) }; }), moi = t => [0.4 + 0.01 * Math.sin(t), 0.38, 0.22, 0.15, 0.93];
test('le créateur reste net, le passant est flouté du début à la fin de son passage', () => {
  const p = suivre(film(12, t => [moi(t), t >= 3 && t < 6 && [(t - 3) / 3, 0.2, 0.12, 0.09, 0.9]]), F), flou = { visibles: auDepart(p) }; assert.equal(p.length, 2); assert.deepEqual(p.map(x => x.moi), [true, false]); assert.equal(combien(p, flou), 1);
  assert.equal(zones(p, flou, 1).l.length, 0); for (const t of [2.7, 3, 4.06, 5.9, 6.1]) assert.equal(zones(p, flou, t).l.length, 1, `à ${t} s`); const z = ou(p[1], 4.06); assert.ok(Math.abs(z[0] - 1.06 / 3) < 0.01); // entre deux images, à la bonne place
  assert.equal(zones(p, { visibles: [1, 2] }, 4).l.length, 0);
});
test('un visage perdu un instant : le flou ne clignote pas', () => { const p = suivre(film(8, t => [moi(t), t < 5 && !(t > 2 && t < 2.5) && [0.05 + 0.02 * t, 0.2, 0.1, 0.08, 0.88]]), F), flou = { visibles: auDepart(p) }; for (let t = 0; t < 5; t += 0.05) assert.equal(zones(p, flou, t).l.length, 1, `à ${t.toFixed(2)} s`); });
test('le créateur qui se retourne puis revient reste net', () => { const p = suivre(film(14, t => [(t < 4 || t > 7) && moi(t)]), F); assert.ok(p.every(x => x.moi)); assert.equal(combien(p, { visibles: auDepart(p) }), 0); });
test('deux personnes filmées ensemble restent nettes', () => { const p = suivre(film(10, t => [moi(t), [0.02, 0.36, 0.2, 0.14, 0.92], t > 4 && t < 6 && [0.8, 0.1, 0.06, 0.05, 0.85]]), F); assert.deepEqual(p.map(x => x.moi), [true, true, false]); });
test('un motif sur une robe est montré, pas flouté', () => { const p = suivre(film(8, t => [moi(t), t > 2 && t < 5 && [0.05, 0.1, 0.12, 0.09, 0.9], t > 2 && t < 5 && [0.06, 0.27, 0.1, 0.09, 0.7]]), F); assert.equal(p.length, 3); assert.equal(p.filter(x => x.doute).length, 1); assert.equal(combien(p, { visibles: auDepart(p) }), 1); });
test('personne, ou une fausse alerte d\'une image', () => { assert.deepEqual(suivre(film(4, () => []), F), []); assert.equal(suivre(film(6, t => [moi(t), t === 3 && [0.8, 0.8, 0.05, 0.04, 0.7]]), F).length, 1); });
test('la réponse du réseau devient des cadres, sans doublon', () => {
  const W = 64, H = 96, r = {}; for (const s of [8, 16, 32]) { const n = W / s * H / s; r['cls_' + s] = { data: new Float32Array(n) }; r['obj_' + s] = { data: new Float32Array(n) }; r['bbox_' + s] = { data: new Float32Array(4 * n) }; }
  for (const i of [3 * 8 + 4, 3 * 8 + 5]) { r.cls_8.data[i] = i % 8 === 4 ? 0.9 : 0.8; r.obj_8.data[i] = 0.9; r.bbox_8.data.set([i % 8 === 4 ? 0 : -1, 0, Math.log(2), Math.log(3)], 4 * i); } const l = lireVisages(r, W, H); assert.equal(l.length, 1); assert.deepEqual(l[0].slice(0, 4).map(x => +x.toFixed(4)), [24 / 64, 12 / 96, 16 / 64, 24 / 96].map(x => +x.toFixed(4)));
});
