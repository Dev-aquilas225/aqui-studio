// Le monde en volume : les repères tournent dans le sens annoncé à l'IA, et les couleurs arrivent comme elle les écrit
import test from 'node:test'; import assert from 'node:assert/strict'; import { repere, selon, viser, sens, croix, teinte, Pate } from '../src/ui/motion/encre.js';
const pres = (a, b, m) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9, `${m} : ${a} au lieu de ${b}`)), avant = r => sens(r, [0, 0, -1]), droit = r => pres(croix(r.X, r.Y), r.Z, 'main droite');
test('un lacet positif tourne vers la droite, un tangage positif lève', () => {
  pres(avant(repere()), [0, 0, -1], 'tout droit'); pres(avant(repere([0, 0, 0], Math.PI / 2)), [1, 0, 0], 'droite'); pres(avant(repere([0, 0, 0], Math.PI)), [0, 0, 1], 'vers soi'); const a = 0.7, b = 0.3; pres(avant(repere([0, 0, 0], a, b)), [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], 'les deux');
  for (const r of [repere([1, 2, 3], 0.4, -0.2, 0.9), repere([0, 1, 0], 2, 1, 0, repere([1, 1, 1], -1, 0.3, 0.2))]) droit(r); const { lacet, tangage } = viser([0, 1, 0], [2, 3, -4]), d = [2, 2, -4].map(x => x / Math.hypot(2, 2, 4)); pres(avant(repere([0, 0, 0], lacet, tangage)), d, 'viser');
});
test('selon : le haut et l\'avant sont ceux qu\'on donne', () => { for (const [h, f] of [[[0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0]], [[1, 0, 0], [0, 0, -1]]]) { const r = selon([0, 0, 0], h, f); pres(r.Y, h, 'haut'); pres(avant(r), f, 'avant'); droit(r); } });
test('les couleurs : texte, courtes, en nombres, et jamais de panne', () => {
  pres(teinte('#ff8000'), [1, 128 / 255, 0], 'longue'); pres(teinte('#f00'), [1, 0, 0], 'courte'); pres(teinte([0.1, 0.2, 0.3]), [0.1, 0.2, 0.3], 'nombres'); assert.ok(teinte('bleu').every(Number.isFinite)); assert.ok(teinte(undefined).every(Number.isFinite));
  const p = new Pate(), c = i => [...p.S.slice(i * 13 + 6, i * 13 + 9)]; p.carreaux([0, 0, 0], [2, 0, 0], [0, 0, -1], 2, 1, i => i ? '#ff0000' : '#0000ff', 1); pres(c(0), [0, 0, 1], 'premier carreau'); pres(c(4), [1, 0, 0], 'deuxième carreau'); p.vider().dalle([0, 0, 0], [1, 0, 0], [0, 1, 0], () => '#00ff00'); pres(c(0), [0, 1, 0], 'dalle');
});
