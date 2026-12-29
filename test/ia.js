// Un vrai montage par IA avec le Claude Code de cet ordinateur (un appel), puis la vidéo entière.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER, w }) => {
  const id = 'vraie-prise', f = path.join(DOSSIER, id, 'projet.json'), p = JSON.parse(fs.readFileSync(f)); for (const k of ['coupes', 'plans', 'animations', 'miniature', 'legendes', 'ia', 'notes', 'doute']) delete p[k]; fs.writeFileSync(f, JSON.stringify(p));
  await js(`await studio.regler({ modele: true, ia: 'claude', profil: 'Développeur web, tutoriels tech et IA' })`); w.reload(); await dodo(1500); await attendre('window.aqui && document.querySelector("#neuf")'); await js(`window.essai = {}; await aqui.montage('${id}')`); await attendre('window.essai?.p');
  let t = Date.now(); await js('await essai.monterIA()'); const r = await js('const { mots, curseur, paroles, ...x } = essai.p(); return { ...x, finale: essai.mt().duree }'); dire('décidé en', (Date.now() - t) / 1000, 's'); fs.writeFileSync(path.join(DOSSIER, '..', 'decisions.json'), JSON.stringify(r, null, 1));
  dire(JSON.stringify({ ia: r.ia, coupes: r.coupes.map(c => [c.debut, c.fin, c.raison]), plans: r.plans, textes: r.animations.map(a => [a.debut, a.type, a.texte ?? a.valeur ?? a.etapes.map(e => e.texte).join('/')]), mini: r.miniature, legendes: Object.keys(r.legendes), finale: r.finale }));
  await photo('1-ia'); await js('essai.montrer("coupe")'); await dodo(400); await photo('2-coupes');
  t = Date.now(); const x = await js(`return await essai.exporter({ nom: 'final.mp4' })`); dire('vidéo de', x.duree.toFixed(1), 's faite en', (Date.now() - t) / 1000, 's'); await js('essai.montrer("sortie")'); await dodo(900); await photo('3-video'); assert.ok(r.animations.length > 3 && r.plans.length > 1);
};
