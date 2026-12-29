// Un style créé par Claude à partir d'une vraie vidéo, comme le ferait la page « Ajouter un style »
import assert from 'node:assert/strict'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo }) => {
  await js(`await studio.regler({ ia: 'claude' }); aqui.E.reg.ia = 'claude'; await aqui.aller('ajouter', 'fichier')`); await dodo(400); const f = process.env.VIDEO;
  const r = await js(`const { etudier } = await import('/etude.js'); const f = await studio.etudier({ chemin: ${JSON.stringify(f)} }); const e = await etudier('/etude/' + f.nom, () => {}); window.__e = e; return { titre: f.titre, mesures: e.mesures, images: e.images.length }`); dire(JSON.stringify(r));
  const s = await js(`const { lireStyle } = await import('/montage.js'); const r = await studio.decider({ moyen: 'claude', tache: 'style', images: __e.images, donnees: { mesures: __e.mesures, aime: '', nom: '' } }); const d = lireStyle(r.texte); window.__d = d; return { d, dollars: r.dollars }`); dire(JSON.stringify(s)); assert.ok(s.d);
  await js(`const { nettoyerStyle } = await import('/styles.js'); await studio.finEtude(); await aqui.aller('ajuster', nettoyerStyle({ ...__d }, 'style-essai'), { neuf: true, manque: __d.manque })`); await dodo(2300); await photo('style-cree');
};
