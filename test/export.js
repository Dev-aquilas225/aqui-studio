// Une vraie prise (écran + visage), des décisions déjà connues, puis la vidéo finale. AQUI_SOURCE = dossier avec camera.mov et ecran.mov
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  const s = process.env.AQUI_SOURCE, e = process.env.AQUI_DECISIONS, id = 'vraie-prise', d = path.join(DOSSIER, id); fs.mkdirSync(d, { recursive: true });
  for (const f of ['camera.mov', 'ecran.mov']) if (!fs.existsSync(path.join(d, f))) fs.copyFileSync(path.join(s, f), path.join(d, f), fs.constants.COPYFILE_FICLONE);
  const c = JSON.parse(fs.readFileSync(path.join(s, 'curseur.json'))), pts = c.echantillons ?? [], z = JSON.parse(fs.readFileSync(path.join(e, 'zones.json'))), dit = fs.readFileSync(path.join(e, 'reponse.txt'), 'utf8');
  const mots = z.flatMap(x => x.mots.map(([t, mot], i) => ({ t, fin: x.mots[i + 1]?.[0] ?? x.fin, mot })));
  fs.writeFileSync(path.join(d, 'projet.json'), JSON.stringify({ titre: 'GeniusPay', cree: Date.now(), camera: 'camera.mov', ecran: 'ecran.mov', decalage: 0, visage: true, duree: 111.14, curseur: pts.map(p => p.slice(0, 3)), format: 'v', disposition: 'bulle', fond: 'noir', silences: true, marque: '@aquidev', mots }));
  await js(`await aqui.montage(${JSON.stringify(id)})`); await attendre('window.essai?.p'); dire('ouvert', await js('return essai.p().duree'));
  const r = await js(`
    const { lireJson, nettoyer } = await import('./montage.js'), S = await import('./silences.js'), V = await import('./medias.js'), p = essai.p(), v = await V.lireVoix(essai.id, p.camera), db = S.energie(v.son, V.SR), act = S.voixActive(db);
    const l = []; for (const m of p.mots) { const d = l.at(-1); d && m.t - d.fin < .55 ? (d.mots.push(m), d.fin = m.fin) : l.push({ debut: m.t, fin: m.fin, mots: [m] }); }
    Object.assign(p, nettoyer(lireJson(${JSON.stringify(dit)}), { act, duree: p.duree, phrases: l, ecran: true })); return { notes: p.notes, coupes: p.coupes, mt: { d: V.monter(p).duree, a: V.monter(p).anims.map(a => [+a.debut.toFixed(2), +a.fin.toFixed(2), a.type, a.texte ?? a.valeur ?? a.etapes?.map(e => e.texte)]) } };`);
  dire(JSON.stringify(r)); await js('essai.montrer("coupe")'); await dodo(500); await photo('1-coupes'); await js('essai.montrer("textes"); essai.aller(13.8)'); await dodo(1500); await photo('2-textes');
  const fin = +(process.env.AQUI_FIN ?? 40), t = Date.now();
  const x = await js(`const p = essai.p(); p.coupes.push({ debut: ${fin}, fin: p.duree, raison: 'essai' }); let der = 0; return await essai.exporter({ nom: 'essai.mp4', avance: a => { if (a - der > .2) { der = a; console.log('export', Math.round(a * 100) + ' %'); } } });`);
  dire('export', JSON.stringify(x), ((Date.now() - t) / 1000).toFixed(1) + ' s'); assert.ok(fs.statSync(path.join(d, 'essai.mp4')).size > 1e6);
};
