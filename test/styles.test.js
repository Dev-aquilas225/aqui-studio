// Chaque style sur une même prise fabriquée : rien ne dépasse, rien ne se chevauche, les sons tombent sur l'image.
import assert from 'node:assert/strict'; import { monter, passage } from '../src/ui/monteur.js'; import { FIXES, nettoyerStyle, trouverStyle } from '../src/ui/styles.js'; import { EFFETS, effet, infos } from '../src/ui/effets.js'; import { recaler } from '../src/ui/mots.js';
const texte = "Franchement les gars cette astuce change tout pour vos vidéos. Vous ne cessez de nous épater avec toutes vos technologies. La 5G sans transférer coûte 150 000 francs et ça va nous permettre de payer moins cher. Abonne toi si tu veux la suite de cette histoire demain".split(' ');
let t = 0.4; const mots = [], paroles = []; let d = t; texte.forEach((mot, i) => { mots.push({ t: +t.toFixed(2), fin: +(t + 0.26).toFixed(2), mot }); t += 0.29; if (/[.]$/.test(mot) || i % 9 === 8) { paroles.push([d, t]); t += 0.8; d = t; } }); paroles.push([d, t]);
const base = { format: 'v', disposition: 'visage', duree: t + 0.5, visage: true, camera: 'x', paroles, mots, plans: [], forts: ['astuce', 'épater', '150 000', 'permettre', 'histoire'], miniature: { titre: ['CETTE ASTUCE', 'CHANGE TOUT'], surtitre: 'pour tes vidéos' }, animations: [{ type: 'accroche', debut: 0.2, fin: 3, texte: 'Une astuce' }, { type: 'mot_cle', debut: 3.5, fin: 5, texte: 'Astuce' }] };
for (const s of FIXES) for (const [nom, p] of [['visage', base], ['écran', { ...base, ecran: 'e', disposition: 'bulle', plans: [{ debut: 0, fin: 4, nom: 'visage' }] }], ['coupée', { ...base, coupes: [{ debut: 5, fin: 9 }] }]]) {
  const m = monter(p, s), ici = s.id + ' / ' + nom;
  m.blocs.forEach((b, i) => { assert.ok(b.fin <= m.duree + 0.6 && b.debut >= 0, ici + ' bloc'); if (i) assert.ok(b.debut >= m.blocs[i - 1].fin - 1e-6, ici + ' blocs empilés'); assert.ok(b.gros[1] > b.gros[0]); });
  const textes = m.sons.filter(x => x.nom === s.sons.texte || infos(x.nom).secours === s.sons.texte); textes.forEach((x, i) => i && assert.notEqual(x.nom + (x.ton ?? 1), textes[i - 1].nom + (textes[i - 1].ton ?? 1), ici + ' : le même son deux fois de suite')); if (s.sons.partout) assert.ok(m.sons.length <= Math.max(3, m.duree * 0.8), ici + ' : trop de sons');
  m.sons.forEach(x => assert.ok(x.t >= 0 && x.t < m.duree && x.vol > 0 && infos(x.nom), ici + ' son')); assert.ok(m.coupes.every((c, i) => !i || c - m.coupes[i - 1] > 1.1), ici + ' coupes trop proches');
  if (nom === 'visage') console.log(s.id.padEnd(10), 'blocs', m.blocs.length, 'textes', m.anims.length, 'moments', m.moments.map(x => x.type).join('+') || '-', 'coupes', m.coupes.length, 'sons', m.sons.length, m.titre ? 'titre à ' + m.titre.debut.toFixed(1) : '');
}
{ // l'aperçu des styles : là où ils se distinguent, sans quitter l'endroit où on est quand il convient
  const long = { ...base, ecran: 'e', disposition: 'bulle', duree: base.duree + 30, paroles: [...paroles, [base.duree + 1, base.duree + 29]], forts: [], animations: [] }, l = p => FIXES.map(s => monter(p, s)), toi = { ...long, plans: [{ debut: 0, fin: base.duree, nom: 'visage' }] };
  assert.ok(passage(l(toi), 30) + 7 <= monter(toi, FIXES[0]).duree && passage(l(toi), 30) < base.duree - 4, "l'aperçu part d'un plan d'écran"); assert.equal(passage(l(base), 1), 1); assert.equal(passage(l({ ...base, duree: 4, paroles: [[0.4, 3.6]] }), 2), 0);
}
assert.ok(monter(base, trouverStyle('podcast')).moments.length > 0); assert.ok(monter(base, trouverStyle('annonce')).titre); assert.equal(monter({ ...base, effets: 0 }, trouverStyle('podcast')).sons.length, 0);
for (const n of Object.keys(EFFETS)) { const x = effet(n); assert.ok(x.every(Number.isFinite) && Math.max(...x.map(Math.abs)) < 1, n); }
const mal = nettoyerStyle({ nom: '<img src=x>'.repeat(9), textes: '__proto__', police: 'constructor', couleurs: { accent: 'url(x)' }, taille: 99, sons: { texte: 'bombe', volume: -3 }, moments: ['papier', 'feu'], consigne: 4 });
assert.equal(mal.textes, 'cartes'); assert.equal(mal.police, 'poppins'); assert.equal(mal.taille, 1.4); assert.equal(mal.sons.texte, 'pop'); assert.equal(mal.sons.volume, 0); assert.deepEqual(mal.moments, ['papier']); assert.ok(mal.nom.length <= 24); monter(base, mal);
const r = recaler(mots.slice(0, 5), 'Franchement mes chers gars cette'); assert.equal(r.length, 5); r.forEach((x, i) => assert.ok(x.fin > x.t && (!i || x.t >= r[i - 1].t))); console.log('styles : bon');
{ // la voix qui s'éloigne remonte, sans toucher au silence ni dépasser 7 dB
  const { egaliser, PAS } = await import('../src/ui/silences.js'), sr = 8000, x = new Float32Array(sr * 30), act = new Uint8Array(Math.ceil(30 / PAS)).fill(1); for (let i = 0; i < x.length; i++) x[i] = Math.sin(i * 0.3) * (i < sr * 15 ? 0.2 : 0.06); egaliser(x, act, [[0, 30]], sr);
  const r = (a, b) => { let s = 0; for (let i = a * sr; i < b * sr; i++) s += x[i] ** 2; return 10 * Math.log10(s / ((b - a) * sr)); }, ecart = r(4, 12) - r(18, 26); if (!(ecart < 5 && ecart >= 0) || x.some(v => !Number.isFinite(v))) throw new Error('égalisation : ' + ecart); console.log('égalisation : écart de 10,5 dB ramené à', ecart.toFixed(1));
}
// la musique entendue dans une vidéo copiée suit le style
{
  const r = { bpm: 96, ton: 4, mineur: true, batterie: 0.5, basse: 0.6, clair: 0.5, graine: 12 };
  const s = nettoyerStyle({ nom: 'A', musique: { recette: { ...r, pirate: 1 }, sous: 99, nom: 'Nuit 96' } }, 'style-a'); assert.deepEqual(s.musique, { recette: r, nom: 'Nuit 96', sous: 26 });
  assert.deepEqual(nettoyerStyle(s).musique, s.musique, 'relue, elle ne change pas'); assert.equal(nettoyerStyle({ musique: { recette: { ton: 1 } } }).musique, undefined); assert.equal(nettoyerStyle({ musique: null }).musique, undefined);
  const v = nettoyerStyle({ musique: { nom: 'La vraie', fichier: 'son-abc12.mp3' } }).musique; assert.deepEqual(v, { nom: 'La vraie', sous: 17, fichier: 'son-abc12.mp3' }); assert.equal(nettoyerStyle({ musique: { fichier: '../../secret.mp3' } }).musique, undefined);
}
