// Un style animé à soi : ce que l'IA ou la communauté envoie est vérifié réglage par réglage, et rien d'étranger ne passe
import assert from 'node:assert/strict'; import test from 'node:test'; import { nettoyerVariante, duModele, consigneVariante, ROLES_M, ECRITURES, DECORS_M, FACONS, PASSAGES_M, PLACES, LEGENDES, RYTHMES } from '../src/ui/motion/variante.js'; import { FICHES } from '../src/ui/motion/regles.js'; import { lireStyle, lireVariante } from '../src/ui/montage.js';

test('chaque modèle donne un style complet, et le nettoyer deux fois ne change rien', () => {
  for (const k of Object.keys(FICHES)) { const s = duModele(k); assert.equal(s.motion, true); assert.equal(s.base, k); const a = nettoyerVariante(s, 'perso-1'); assert.deepEqual(nettoyerVariante(JSON.parse(JSON.stringify(a)), 'perso-1'), a, k); }
});
test('rien d\'étranger ne passe', () => {
  const s = nettoyerVariante({ nom: 'N'.repeat(200), phrase: '<b>x</b>'.repeat(90), base: 'constructor', couleurs: { fonds: ['#FFF', 'red', '#112233', null, {}], accent: 'javascript:x', second: 7 }, decor: '__proto__', police: 'toString', taille: 99, majuscules: 'oui', place: 'valueOf', facon: [], legende: {}, rythme: 'hasOwnProperty', passages: ['__proto__', 'zoom', 'zoom', 3], deroule: Array(90).fill('mot').concat('pirate'), sons: { fort: '../../x', volume: 50, recrees: { a: { duree: 1e9 } } }, fichier: '/etc/passwd', consigne: 'c'.repeat(9000) }, 'perso-2');
  assert.ok(FICHES[s.base]); assert.ok(s.nom.length <= 40); assert.ok(s.taille <= 2 && s.taille > 0); for (const [x, o] of [[s.decor, DECORS_M], [s.police, ECRITURES], [s.place, PLACES], [s.facon, FACONS], [s.legende, LEGENDES], [s.rythme, RYTHMES]]) assert.ok(Object.hasOwn(o, x), String(x)); assert.ok(s.passages.every(p => Object.hasOwn(PASSAGES_M, p))); assert.ok(s.deroule.length <= 24 && !s.deroule.includes('pirate'));
  const t = JSON.stringify(s); for (const x of ['javascript', 'passwd', '../', 'red']) assert.ok(!t.includes(x), x); assert.ok(t.length < 9000); assert.ok(Object.keys(s.sons).filter(k => k !== 'volume' && k !== 'recrees').every(k => Object.hasOwn(ROLES_M, k))); for (const x of [null, undefined, 3, 'x', []]) assert.equal(nettoyerVariante(x, 'perso-3').motion, true);
});
test('la demande nomme chaque réglage, et la réponse se lit', () => {
  const t = consigneVariante({ mesures: 'durée 12 s', aime: 'fond bleu nuit', nom: 'Nuit', details: true }); for (const x of ['fond bleu nuit', 'durée 12 s', 'deroule', 'filme', 'JSON']) assert.ok(t.includes(x), x); assert.ok(!/undefined|\[object|NaN/.test(t));
  const d = lireVariante('Voici ```json\n' + JSON.stringify({ nom: 'Nuit', base: 'spot', deroule: ['mot'], manque: 'Un visage.', scenes: [{ type: 'mot', lignes: ['*Oui*'], a: 1 }, { type: 'mot', a: 900 }] }) + '\n```', 12); assert.equal(d.nom, 'Nuit'); assert.equal(d.manque, 'Un visage.'); assert.equal(lireVariante('désolé', 12), null); assert.equal(lireVariante('', 12), null);
  assert.ok(lireStyle(JSON.stringify({ nom: 'Filmé', textes: 'karaoke' })), 'le montage se lit toujours');
});
