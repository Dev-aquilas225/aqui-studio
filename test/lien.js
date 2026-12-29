// Lire un lien avec yt-dlp, sur une vidéo servie par cet ordinateur. AQUI_VIDEO=<fichier mp4>
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http';
export default async ({ js, dire }) => {
  const f = process.env.AQUI_VIDEO, n = fs.statSync(f).size, s = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'video/mp4', 'content-length': n }); q.method === 'HEAD' ? r.end() : fs.createReadStream(f).pipe(r); }); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const x = await js(`const f = await studio.etudier({ lien: 'http://127.0.0.1:${s.address().port}/modele.mp4' }); const { etudier } = await import('/etude.js'), e = await etudier('/etude/' + f.nom, () => {}); return { f, mesures: e.mesures, images: e.images.length }`); dire(JSON.stringify(x)); assert.ok(x.images > 0 && x.f.source);
  for (const l of ['pas un lien', 'file:///etc/hosts', 'http://localhost/x']) assert.ok(await js(`return await studio.etudier({ lien: ${JSON.stringify(l)} }).then(() => false, e => /pas un lien/.test(e.message))`), l); await js('await studio.finEtude()'); s.close();
};
