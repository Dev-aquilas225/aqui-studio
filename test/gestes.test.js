// Une réponse de l'IA coupée n'importe où : jamais d'erreur, jamais de décision à moitié écrite, et à la fin tout y est.
import assert from 'node:assert/strict';
import { lireEnCours, gestes, actuels, retraits, etat } from '../src/ui/gestes.js'; import { nettoyer, lireJson } from '../src/ui/montage.js'; import '../src/ui/banque.js';

const mots = Array.from({ length: 120 }, (_, i) => ({ t: i * 0.5, fin: i * 0.5 + 0.4, mot: i === 40 ? 'cloud' : 'mot' + i })), phrases = [{ debut: 0, fin: 60, mots }], act = new Uint8Array(6000).fill(1); for (let i = 45; i < 6000; i += 50) act[i] = act[i + 1] = 0;
const ctx = { act, duree: 60, phrases, ecran: true, images: [{ nom: 'image-1.png', titre: 'Logo' }] };
const r = { phrases_a_couper: [[10, 14, 'phrase reprise, "ratée" {deux fois]'], [30, 33, 'téléphone']], doute: ['le nom, \\ ou « autre »'], plans: [{ debut: 0, fin: 5, disposition: 'visage' }, { debut: 20, fin: 23, zoom: 1.3 }],
  animations: [{ type: 'accroche', debut: 0.2, fin: 3, texte: 'Ça, c\'est "bon" }' }, { type: 'mot_cle', t: 11, duree: 1.8, texte: 'Coupé' }, { type: 'mot_cle', t: 16, duree: 1.8, texte: 'Claude' }, { type: 'compteur', t: 25, duree: 2, valeur: 5, suffixe: 'min' }, { type: 'etapes', fin: 45, etapes: [{ t: 40, texte: 'Un' }, { t: 42, texte: 'Deux' }] }],
  mots_forts: ['Claude', 'mot9'], corrections: [['cloud', 'Claude']], moments: [{ type: 'papier', t: 50, fin: 52 }], carte_titre: { lignes: ['Grand', 'titre'], sous: 'petit', t: 3 }, effets: [{ t: 36, son: 'k-money-register' }, { t: 12, son: 'k-time-clock' }], images: [{ nom: 'Logo', t: 48, duree: 2, cadre: 'carte' }], miniature: { titre: ['Un', 'Deux'], surtitre: 'x', orange: 'Un', t: 2 }, legendes: { tiktok: 'a, b', youtube: { titre: 't', description: 'd' } } };
const texte = JSON.stringify(r), vus = new Map(); let avant = 0;
for (let i = 1; i <= texte.length; i++) {
  const x = lireEnCours(texte.slice(0, i)); if (!x) continue; const s = nettoyer(x.d, ctx), l = gestes(s, x.fini); for (const g of l) if (!vus.has(g.cle)) { vus.set(g.cle, g); assert.ok(!/undefined|null|NaN/.test(JSON.stringify([g.cle, g.titre, g.note])), g.titre); }
  assert.ok(l.length >= avant, 'une décision montrée ne disparaît pas : ' + i); avant = l.length;
}
const s = nettoyer(lireJson(texte), ctx), tout = gestes(s); assert.deepEqual([...vus.keys()].sort(), tout.map(g => g.cle).sort(), 'au fil de l\'eau ou en une fois, les mêmes décisions');
assert.deepEqual(tout.map(g => g.genre), ['coupe', 'coupe', 'plan', 'plan', 'texte', 'texte', 'texte', 'texte', 'texte', 'mots', 'mots', 'moment', 'son', 'texte', 'miniature', 'legendes']); assert.equal(tout.find(g => g.genre === 'son').titre, 'Caisse'); assert.ok(!tout.some(g => g.titre === 'Coupé'), 'un texte dans un passage coupé ne se montre pas');

const faits = new Set(tout.slice(0, 5).map(g => g.cle)), e = etat(s, faits, { mots }); assert.equal(e.coupes.length, 2); assert.equal(e.animations.length, 1); assert.ok(!e.mots && !e.miniature && !e.carteTitre);
const f = etat(s, new Set(tout.map(g => g.cle)), { mots }); assert.equal(f.mots[40].mot, 'Claude'); assert.deepEqual(f.bruits, [{ t: 36, nom: 'k-money-register' }]); assert.deepEqual([f.animations.length, f.moments.length, f.miniature.titre[0]], [s.animations.length, 1, 'Un']);

// une retouche ne montre que ce qui change
const p = { ...f, legendes: s.legendes }, la = actuels(p), r2 = structuredClone(r); r2.animations.splice(3, 1); r2.animations[2].texte = 'Neuf'; r2.corrections = []; const l2 = gestes(nettoyer(r2, ctx)), cles = new Set(la.map(g => g.cle));
assert.deepEqual(l2.filter(g => !cles.has(g.cle)).map(g => g.titre), ['Neuf']); assert.deepEqual(retraits(la, l2).map(g => g.titre), ['1 texte en moins']);
for (const x of ['', 'bonjour', '{', '{"plans"', '{"plans":[', '```json\n{"plans":[{"debut":0,"fin":4,"disposition":"visage"},{"deb', '{"plans":}']) assert.doesNotThrow(() => lireEnCours(x)); assert.equal(lireEnCours('```json\n{"plans":[{"debut":0,"fin":4,"disposition":"visage"},{"deb').d.plans.length, 1);
console.log('gestes : bon');
