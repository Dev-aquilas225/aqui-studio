// Les vidéos animées, sans écran : le tri de ce que l'IA écrit, les durées, et la voix posée scène par scène
import assert from 'node:assert/strict'; import test from 'node:test';
const rien = () => new Proxy(function () {}, { get: (o, k) => k === 'measureText' ? s => ({ width: String(s).length * 20, actualBoundingBoxAscent: 30, actualBoundingBoxDescent: 8 }) : k === Symbol.toPrimitive ? () => '' : rien(), set: () => true, apply: () => rien(), construct: () => rien() });
globalThis.OffscreenCanvas ??= class { getContext() { return rien(); } }; globalThis.DOMParser ??= class { parseFromString() { return rien(); } }; globalThis.Path2D ??= class {};
const { CHAMPS, GENRES, NOMS, SIGNES, FICHES, CONSIGNES_MOTION } = await import('../src/ui/motion/regles.js'), { ICONES } = await import('../src/ui/motion/icones.js'), { nettoyer, composer, STYLES, ORDRE, SCENES } = await import('../src/ui/motion/film.js'), { EXEMPLES, MODELES } = await import('../src/ui/motion/exemples.js'), { bornes, poserMots, decouper, reprendreVoix } = await import('../src/ui/motion/voix.js'), { lireScenario } = await import('../src/ui/montage.js');

test('chaque scène a son nom, son icône, ses champs et un modèle déjà rempli', () => {
  const l = Object.keys(GENRES).sort(); for (const o of [CHAMPS, NOMS, SIGNES, MODELES]) assert.deepEqual(Object.keys(o).sort(), l); for (const k of l) { assert.ok(SCENES[k], k); assert.ok(ICONES[SIGNES[k]], SIGNES[k]); assert.equal(nettoyer({ scenes: [{ type: k, ...MODELES[k] }] }).scenes.length, 1, k); }
  for (const s of Object.values(MODELES)) for (const p of s.points ?? []) if (p.icone) assert.ok(ICONES[p.icone], p.icone);
});
test('les neuf styles ont leur fiche, leur exemple et leur musique', () => {
  assert.equal(ORDRE.length, 9); for (const k of ORDRE) { assert.equal(STYLES[k].nom, FICHES[k].nom); assert.ok(STYLES[k].musique.bpm > 50); for (const format of ['v', 'h']) { const f = composer(nettoyer(EXEMPLES[k], { style: k }), { format }); assert.equal(f.scenes.length, EXEMPLES[k].scenes.length); assert.ok(f.duree > 15 && f.duree < 40, `${k} ${f.duree}`); for (let i = 1; i < f.sons.length; i++) assert.ok(f.sons[i].nom !== f.sons[i - 1].nom || f.sons[i].t - f.sons[i - 1].t > 1, `${k} : deux fois ${f.sons[i].nom}`); } }
});
test('ce que l\'IA invente ne passe pas', () => {
  const r = nettoyer({ titre: 'A'.repeat(200), scenes: [{ type: 'pirate' }, { type: '__proto__' }, { type: 'liste', points: [] }, { type: 'mot', mot: 'Oui 🎉' }, { type: 'phrase', lignes: 'Seule', icone: 'inconnue', dit: 'x'.repeat(900) }, null, 3] }); assert.equal(r.titre.length, 60); assert.deepEqual(r.scenes.map(s => s.type), ['mot', 'phrase']); assert.equal(r.scenes[0].mot, 'Oui'); assert.equal(r.scenes[1].icone, undefined); assert.equal(r.scenes[1].dit.length, 420);
  assert.equal(nettoyer({ scenes: Array(80).fill({ type: 'mot', mot: 'A' }) }).scenes.length, 24); assert.equal(nettoyer(null).scenes.length, 0);
  assert.equal(lireScenario('Voici : ```json\n{"titre":"T","scenes":[{"type":"mot","mot":"A"}]}\n```').titre, 'T'); assert.equal(lireScenario('{"scenes":[]}'), null); assert.equal(lireScenario('rien'), null);
});
test('la demande porte l\'idée, le style et la durée, et reste courte', () => {
  const t = CONSIGNES_MOTION.motion({ idee: 'Un salon à Cocody', style: 'conte', duree: 60, format: 'h', marque: 'Awa' }); for (const x of ['Un salon à Cocody', 'Conte', '60 secondes', 'horizontale', 'Awa', 'JSON']) assert.ok(t.includes(x), x); assert.ok(t.length < 9000); assert.ok(!/undefined|\[object/.test(t)); assert.ok(!/undefined/.test(CONSIGNES_MOTION.motion({})));
  const r = CONSIGNES_MOTION.motion_retouche({ demande: 'Plus court', actuel: { scenes: [{ type: 'mot', mot: 'A' }] }, style: 'spot', photos: ['La boutique'] }); for (const x of ['Plus court', '"mot":"A"', 'La boutique']) assert.ok(r.includes(x), x);
});
test('les mots se posent là où l\'on parle', () => {
  const act = new Uint8Array(500); act.fill(1, 100, 200); act.fill(1, 260, 400); const [a, b] = bornes(act); assert.ok(a > 0.8 && a < 1 && b > 4 && b < 4.5); assert.equal(bornes(new Uint8Array(500)), null);
  const l = poserMots('Bonjour à tous, voici la nouvelle caisse.', act, a, b); assert.equal(l.length, 7); assert.ok(l[0].a >= 0 && l[0].a < 0.3); for (let i = 1; i < 7; i++) assert.ok(l[i].a >= l[i - 1].a && l[i].b > l[i].a); assert.ok(l[6].b <= b - a + 0.01);
});
test('un fichier de voix se découpe scène par scène, même avec des mots mal entendus', () => {
  const dits = ['Et si tu prenais une heure pour toi ?', undefined, 'La coupe, le soin, les tresses.', 'Cette phrase manque complètement ici.', 'Écris-nous sur WhatsApp.'], dit = 'Et si tu prenais une eure pour toi la coupe le soins les tresse écris nous sur whatsapp'.split(' ').map((mot, i) => ({ mot, t: i * 0.4 + (i > 7 ? 1 : 0), fin: i * 0.4 + 0.3 + (i > 7 ? 1 : 0) })), r = decouper(dits, dit, 9);
  assert.equal(r[1], null); assert.equal(r[3], null); assert.equal(r[0][0], 0); assert.ok(r[0][1] > 3 && r[0][1] < 4.2, String(r[0])); assert.equal(r[2][0], r[0][1]); assert.equal(r[4][1], 9); assert.deepEqual(decouper(dits, [], 3), [null, null, null, null, null]);
});
test('après une retouche, une phrase inchangée garde sa voix', () => {
  const r = reprendreVoix([{ type: 'mot', dit: 'B' }, { type: 'fin', dit: 'A' }, { type: 'mot' }], [{ dit: 'A', voix: { nom: 'v1.wav' } }, { dit: 'C', voix: { nom: 'v2.wav' } }]); assert.equal(r[0].voix, undefined); assert.equal(r[1].voix.nom, 'v1.wav'); assert.equal(r[2].voix, undefined);
});
