// Les six styles sur la vraie prise : une photo de l'aperçu à plusieurs moments, en vertical, visage puis écran
import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo, S }) => {
  await js(`await studio.regler({ ia: 'claude', modele: true })`); await js(`await aqui.montage('vraie-prise')`); await attendre('window.essai?.p'); await dodo(1200); await photo('montage');
  const M = await js(`return { V: essai.p().plans.filter(x => x.nom === 'visage').map(x => [x.debut, x.fin]), duree: essai.p().duree }`); dire(JSON.stringify(M));
  const [a, b] = M.V[0], T = [a + 0.8, a + 2.2, a + 3.4, b - 1, M.V.at(-1)[0] + 2, M.V.at(-1)[0] + 5];
  for (const s of ['mots_cles', 'editorial', 'podcast', 'annonce', 'cinetique', 'karaoke']) {
    const r = await js(`const p = essai.p(); p.style = '${s}'; delete p.styleLocal; essai.change(); const c = document.createElement('canvas'); c.width = 6 * 270; c.height = 480; const x = c.getContext('2d'); const T = ${JSON.stringify(T)}, d = ms => new Promise(r => setTimeout(r, ms));
      for (let i = 0; i < 6; i++) { essai.aller(T[i]); await d(450); x.drawImage(document.querySelector('.scene canvas'), i * 270, 0, 266, 473); } const m = essai.mt(); return { url: c.toDataURL('image/jpeg', .9), blocs: m.blocs.length, sons: m.sons.length, moments: m.moments.length, coupes: m.coupes.length, titre: m.titre?.debut };`);
    fs.writeFileSync(path.join(S, 'style-' + s + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; dire(s, JSON.stringify(r));
  }
  for (const o of ['style', 'coupe', 'textes', 'cadre', 'son', 'sortie']) { await js(`essai.montrer('${o}')`); await dodo(500); await photo('onglet-' + o); }
};
