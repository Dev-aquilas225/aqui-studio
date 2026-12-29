// Une vidéo de téléphone importée : couleurs, sens de l'image, export. AQUI_VIDEO=<fichier>
import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  const id = 'telephone', d = path.join(DOSSIER, id), v = process.env.AQUI_VIDEO, nom = 'camera' + path.extname(v).toLowerCase(); fs.mkdirSync(d, { recursive: true }); if (!fs.existsSync(path.join(d, nom))) fs.copyFileSync(v, path.join(d, nom), fs.constants.COPYFILE_FICLONE);
  fs.writeFileSync(path.join(d, 'projet.json'), JSON.stringify({ titre: 'Téléphone', cree: Date.now(), camera: nom, visage: true, duree: 20, format: 'v', disposition: 'visage', fond: 'noir', silences: true }));
  await js(`const p = await import('./prise.js'), x = await studio.lire('${id}'), { fichiers, id: _, ...y } = x; await studio.garder('${id}', { ...y, ...await p.mesurer('${id}', y) }); await aqui.montage('${id}')`); await attendre('window.essai?.p'); await js('essai.aller(4)'); await dodo(2500); await photo('apercu');
  const t = Date.now(); dire(JSON.stringify(await js(`const p = essai.p(); p.coupes = [{ debut: 0, fin: 3 }, { debut: 8, fin: p.duree }]; p.silences = false; const V = await import('./medias.js'), i = await V.ouvrirVideo(V.url('${id}', p.camera)); return { ...await essai.exporter({ nom: 'essai.mp4' }), codec: await i.video.getCodec(), w: i.w, h: i.h }`)), (Date.now() - t) / 1000);
};
