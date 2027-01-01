// Les gestes faits à la main : ce qu'on coupe revient, ce qu'on déplace reste où on l'a mis, et l'IA n'y touche pas.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../src/ui/silences.js'; import { couper, remettre, morceaux, bordDe, rogner, glisser, bouger, bougerCadre, garderMain, pourIA, oublier } from '../src/ui/places.js'; import { monter } from '../src/ui/monteur.js'; import { FIXES } from '../src/ui/styles.js'; import { mise, miseA } from '../src/ui/scene.js'; import { versIA } from '../src/ui/montage.js';

const mots = 'je vais te montrer comment vendre ton code sans client'.split(' ').map((mot, i) => ({ t: 1 + i * 0.5, fin: 1.4 + i * 0.5, mot }));
const projet = x => ({ duree: 20, paroles: [[1, 4], [6, 9], [12, 18]], format: 'v', disposition: 'bulle', ecran: 'e.mp4', visage: true, curseur: [], mots, ...x }), g = p => monter(p, FIXES[0]).g, style = id => FIXES.find(s => s.id === id);

test('tirer le bord d\'un morceau : le silence revient, puis repart', () => {
  const p = projet(), l = morceaux(g(p)); assert.equal(l.length, 3); const a0 = l[1].a;
  const vers = bordDe(l, 1, 'g', -1, 20); rogner(p, l, 1, 'g', vers); assert.ok(Math.abs(g(p)[1][0] - (a0 - 1)) < 0.01, 'une seconde de plus avant');
  const l2 = morceaux(g(p)); rogner(p, l2, 1, 'g', bordDe(l2, 1, 'g', 1.5, 20)); assert.ok(Math.abs(g(p)[1][0] - (a0 + 0.5)) < 0.01, 'puis une demi-seconde de moins'); assert.ok(g(p).every(([a, b]) => b > a));
  const l3 = morceaux(g(p)); assert.equal(bordDe(l3, 1, 'g', -99, 20), l3[0].b, 'jamais sur le morceau d\'avant'); assert.equal(bordDe(l3, 2, 'd', 99, 20), 20);
});
test('couper puis remettre rend la même vidéo', () => { const p = projet(), a = g(p); couper(p, 7, 8); assert.ok(S.dureeDe(g(p)) < S.dureeDe(a) - 0.9); remettre(p, 7, 8); assert.deepEqual(g(p), a); });
test('les ciseaux séparent sans rien enlever', () => { const p = projet({ scissions: [7] }), a = g(p), l = morceaux(a, p.scissions); assert.equal(l.length, 4); assert.ok(Math.abs(l.at(-1).m1 - S.dureeDe(a)) < 1e-6); couper(p, l[1].a, l[1].b); assert.ok(Math.abs(S.dureeDe(a) - S.dureeDe(g(p)) - (l[1].b - l[1].a)) < 0.01); });

test('un texte glisse sur la piste et garde sa durée', () => {
  const p = projet({ animations: [{ type: 'mot_cle', debut: 1.5, fin: 3, texte: 'Vendre' }] }), mt = monter(p, FIXES[0]), a = mt.anims[0]; Object.assign(a.de, glisser('texte', a.de, [a.debut, a.fin], null, 4, mt.g, mt.duree)); const b = monter(p, FIXES[0]).anims[0];
  assert.ok(Math.abs(b.debut - a.debut - 4) < 0.01 && Math.abs(b.fin - b.debut - 1.5) < 0.01); Object.assign(b.de, glisser('texte', b.de, [b.debut, b.fin], 'd', 1, mt.g, mt.duree)); assert.ok(Math.abs(monter(p, FIXES[0]).anims[0].fin - b.fin - 1) < 0.01);
});
test('une accroche déplacée n\'est plus collée au début', () => { const p = projet({ animations: [{ type: 'accroche', debut: 0.2, fin: 3, texte: 'Vends ton code' }] }), mt = monter(p, FIXES[0]), a = mt.anims[0]; Object.assign(a.de, glisser('texte', a.de, [a.debut, a.fin], null, 5, mt.g, mt.duree)); assert.ok(Math.abs(monter(p, FIXES[0]).anims[0].debut - 5.2) < 0.02); });
test('un plan ne passe jamais par-dessus son voisin', () => { const r = glisser('plan', {}, [2, 5], null, 9, [[0, 20]], 20, { avant: 0, apres: 8 }); assert.deepEqual(r, { debut: 5, fin: 8 }); });

test('un texte posé à la main s\'affiche dans tous les styles', () => { for (const s of FIXES) { const p = projet({ disposition: 'visage', animations: [{ type: 'mot_cle', debut: 2, fin: 3, texte: 'Lis ça', libre: true }] }); assert.equal(monter(p, s).anims.length, 1, s.id); } });
test('tout peut s\'enlever : phrases, sons du style, titre', () => {
  const p = projet({ disposition: 'visage', forts: ['vendre'] }), mt = monter(p, style('editorial')); assert.ok(mt.blocs.length); const b = mt.blocs[0], de = b.mots[0].i, a = b.mots.at(-1).j; assert.equal(de, 0); assert.ok(a >= de);
  const q = { ...p, mots: mots.map((m, i) => i >= de && i <= a ? { ...m, cache: true } : m) }; assert.ok(monter(q, style('editorial')).blocs.every(x => x.mots[0].i > a)); assert.equal(monter({ ...p, sansPhrases: true }, style('editorial')).blocs.length, 0);
  const k = projet({ animations: [{ type: 'mot_cle', debut: 2, fin: 3, texte: 'A' }] }); assert.equal(monter(k, FIXES[0]).sons.length, 1); k.animations[0].muet = true; assert.equal(monter(k, FIXES[0]).sons.length, 0);
  const c = projet({ forts: ['client'] }); assert.equal(monter(c, FIXES[0]).auto.length, 1); assert.equal(monter({ ...c, sansAuto: true }, FIXES[0]).auto.length, 0, 'un texte enlevé ne revient pas');
});

test('la bulle déplacée, agrandie, enlevée, ou seulement un moment', () => {
  const r0 = mise('v', 'bulle', {}).visage, r = bougerCadre(r0, { dx: 200, dy: -500, k: 1.5 }, [1080, 1920]), cadres = { bulle: { visage: r } }; assert.equal(r[2], 630); const m = mise('v', 'bulle', {}, cadres); assert.deepEqual(m.visage, r); assert.ok(Math.abs(m.vr - 315) < 0.1, 'elle reste ronde');
  assert.equal(mise('v', 'bulle', {}, { bulle: { visage: false } }).vo, 0); assert.equal(mise('v', 'cote', {}, cadres).visage[2], 1032, 'les autres dispositions ne bougent pas');
  const plans = [{ debut: 3, fin: 6, nom: 'bulle', cadres: { v: { visage: [0, 0, 300, 300] } } }]; assert.deepEqual(miseA(1, 'v', 'bulle', plans, {}, cadres).visage, r); assert.equal(miseA(5, 'v', 'bulle', plans, {}, cadres).visage[2], 300); assert.deepEqual(miseA(8, 'v', 'bulle', plans, {}, cadres).visage, r);
  const loin = bougerCadre(r0, { dx: 9999, dy: 9999 }, [1080, 1920]); assert.ok(loin[0] < 1080 - 80 && loin[1] < 1920 - 80, 'on peut toujours la rattraper');
});
test('un visage en plein écran rétréci prend des coins ronds', () => { assert.equal(mise('v', 'visage', {}).vr, 0); assert.equal(mise('v', 'visage', {}, { visage: { visage: [100, 100, 800, 1400] } }).vr, 30); assert.equal(mise('v', 'visage', {}, { visage: { visage: [-100, -100, 1300, 2200] } }).vr, 0); });
test('la taille reste raisonnable', () => { assert.equal(bouger({ x: 0, y: 0, e: 1 }, { k: 0.01 }, [1080, 1920]).e, 0.25); assert.deepEqual(bouger({ x: 0, y: 0, e: 1 }, { dx: 108, dy: -192 }, [1080, 1920]), { x: 0.1, y: -0.1, e: 1 }); });

test('une retouche de l\'IA ne bouge pas ce que tu as placé', () => {
  const place = { v: { x: 0.1, y: -0.2, e: 0.7 } }, avant = { animations: [{ type: 'mot_cle', debut: 2, fin: 3, texte: 'Code', place }, { type: 'mot_cle', debut: 5, fin: 6, texte: 'À moi', libre: true }], plans: [{ debut: 0, fin: 3, nom: 'visage' }, { debut: 4, fin: 7, nom: 'bulle', cadres: { v: { visage: [0, 0, 300, 300] } } }] };
  assert.equal(pourIA(avant).animations.length, 1); assert.equal(pourIA(avant).plans.length, 1);
  const r = garderMain(avant, { animations: [{ type: 'mot_cle', debut: 2.4, fin: 4, texte: 'Code' }, { type: 'mot_cle', debut: 9, fin: 10, texte: 'Neuf' }], plans: [{ debut: 0, fin: 5.5, nom: 'visage' }] });
  assert.deepEqual(r.animations.map(a => a.texte), ['Code', 'À moi', 'Neuf']); assert.deepEqual(r.animations[0].place, place); assert.equal(r.animations[2].place, undefined); assert.deepEqual(r.plans.map(x => [x.debut, x.fin, x.nom]), [[0, 4, 'visage'], [4, 7, 'bulle']]);
  // ce qu'elle recopie tel quel garde tes réglages, même là où ses règles auraient recalé ; ce qu'elle change est bien changé
  const main = { coupes: [{ debut: 3.11, fin: 3.52, raison: '' }], plans: [{ debut: 1.03, fin: 2.2, nom: 'visage' }, { debut: 5, fin: 7, zoom: 1.08 }], animations: [{ type: 'mot_cle', debut: 2.13, fin: 2.6, texte: 'Un' }, { type: 'mot_cle', debut: 2.5, fin: 8, texte: 'Deux' }], moments: [{ type: 'papier', t: 4, fin: 4.4 }] };
  const dit = versIA(main), x = garderMain(main, { coupes: [{ debut: 3, fin: 3.6 }], plans: [{ debut: 1, fin: 2.4, nom: 'visage' }], animations: [{ type: 'mot_cle', debut: 2.2, fin: 3.5, texte: 'Un' }], moments: [] }, JSON.parse(JSON.stringify(dit))); assert.deepEqual({ coupes: x.coupes, plans: x.plans, animations: x.animations, moments: x.moments }, main);
  dit.animations[1].texte = 'Trois'; dit.plans.pop(); const y = garderMain(main, { coupes: [], plans: [], animations: [{ type: 'mot_cle', debut: 2.6, fin: 5.2, texte: 'Trois' }], moments: [] }, dit); assert.deepEqual(y.animations.map(a => a.texte), ['Un', 'Trois']); assert.equal(y.plans.length, 1);
  const p = { mots: [{ mot: 'a', cache: true }], scissions: [3], cadres: { v: {} } }; oublier(p); assert.deepEqual(p, { mots: [{ mot: 'a' }], cadres: { v: {} } });
});
