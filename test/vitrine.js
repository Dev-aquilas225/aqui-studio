// Fabrique les petites vidéos qui montrent les styles, à partir de vraies vidéos. AQUI_VITRINE=<liste.json> : [{ nom, style, camera, mots, de, long, forts, animations, miniature }]
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
export default async ({ js, dire, DOSSIER, S }) => {
  for (const c of JSON.parse(fs.readFileSync(process.env.AQUI_VITRINE))) {
    const id = 'vitrine-' + c.nom, d = path.join(DOSSIER, id), cam = 'camera' + path.extname(c.camera); fs.mkdirSync(d, { recursive: true }); if (!fs.existsSync(path.join(d, cam))) fs.copyFileSync(c.camera, path.join(d, cam), fs.constants.COPYFILE_FICLONE); const t = Date.now();
    const r = await js(`const V = await import('/medias.js'), S = await import('/silences.js'), { trouverStyle } = await import('/styles.js'), c = ${JSON.stringify(c)}, P = { camera: '${cam}' }, { son, act } = await V.preparer('${id}', P);
      const quand = m => c.mots.find(x => x.t >= c.de && x.mot.toLowerCase().startsWith(m.toLowerCase()))?.t, animations = (c.animations ?? []).map(({ sur, ...a }) => { const t = quand(sur); if (t == null) throw new Error('mot absent : ' + sur); return { type: 'mot_cle', debut: t, fin: t + 1.7, ...a }; });
      const p = { format: 'v', disposition: 'visage', fond: 'noir', duree: son.length / V.SR, visage: true, camera: '${cam}', paroles: P.paroles, mots: c.mots, plans: [], silences: true, coupes: c.coupes ?? [], forts: c.forts, animations, miniature: c.miniature, carteTitre: c.carteTitre, marque: '@aquidev', dx: c.dx ?? 0, zoomVisage: c.zoom ?? 1 };
      const st = c.style === 'brut' ? { ...trouverStyle('mots_cles'), textes: 'aucun', sons: { texte: 'aucun', coupe: 'aucun', moment: 'aucun', titre: 'aucun', volume: 0 } } : trouverStyle(c.style); if (c.style === 'brut') delete p.marque; const mt = V.monter(p, st), de = Math.max(0, S.versMontage(c.de - 0.08, mt.g));
      const x = await V.exporter({ id: '${id}', projet: p, style: st, son, act, extrait: { de, long: c.long } });
      await studio.garderFilm('${c.nom}', x.octets); return { duree: x.duree, de, g: mt.g.map(([a, b]) => [S.versMontage(a, mt.g) - de, S.versMontage(b - 1e-6, mt.g) - de]).filter(([a, b]) => b > 0 && a < c.long).map(l => l.map(n => +n.toFixed(2))), mots: c.mots.filter(m => { const t = S.versMontage(m.t, mt.g) - de; return t >= 0 && t < c.long && S.dans((m.t + m.fin) / 2, mt.g); }).map(m => [+(S.versMontage(m.t, mt.g) - de).toFixed(2), +(S.versMontage(m.fin, mt.g) - de).toFixed(2), m.mot]) };`);
    dire(c.nom, r.duree, 's en', ((Date.now() - t) / 1000).toFixed(1), 's,', Math.round(fs.statSync(path.join(S, 'reglages/films', c.nom + '.mp4')).size / 1000), 'Ko'); fs.writeFileSync(path.join(d, 'vitrine.json'), JSON.stringify(r)); assert.ok(r.duree > 3);
  }
};
