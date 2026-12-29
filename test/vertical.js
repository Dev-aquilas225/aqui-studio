// Après « ia » : 25 secondes en vertical avec les vraies décisions, sans toucher au projet
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
export default async ({ js, dire, attendre, dodo, DOSSIER }) => {
  const f = path.join(DOSSIER, 'vraie-prise', 'projet.json'), avant = fs.readFileSync(f);
  try { await js(`await aqui.montage('vraie-prise')`); await attendre('window.essai?.p'); const t = Date.now(), r = await js(`const p = essai.p(); p.coupes = [{ debut: 20, fin: 78 }, { debut: 92, fin: p.duree }]; return await essai.exporter({ nom: 'vertical.mp4' })`); dire('vidéo de', r.duree.toFixed(1), 's en', (Date.now() - t) / 1000, 's'); assert.ok(r.duree > 12); }
  finally { await dodo(800); fs.writeFileSync(f, avant); }
};
