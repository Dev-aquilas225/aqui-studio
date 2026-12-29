// Format horizontal, toutes les dispositions, avec une musique (un son fabriqué). Se lance après « ia » dans le même dossier.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  const d = path.join(DOSSIER, 'vraie-prise'), f = path.join(d, 'projet.json'), avant = fs.readFileSync(f);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=8', '-ac', '2', path.join(d, 'musique.wav')]);
  try {
    await js(`await aqui.montage('vraie-prise')`); await attendre('window.essai?.p');
    const t = Date.now(), r = await js(`const p = essai.p(); p.format = 'h'; p.musique = { nom: 'musique.wav' }; p.coupes = [{ debut: 24, fin: 74 }, { debut: 88, fin: p.duree }]; return await essai.exporter({ nom: 'horizontal.mp4' })`);
    dire('vidéo de', r.duree.toFixed(1), 's en', (Date.now() - t) / 1000, 's'); assert.ok(r.duree > 15);
    await js(`essai.p().plans = []; essai.montrer('cadre')`); // on clique, comme lui
    for (const i of [0, 1, 2, 3]) { await js(`document.querySelectorAll('#di button')[${i}].click()`); await dodo(300); await js('essai.aller(16.6)'); await dodo(1200); await photo('h-' + i); }
  } finally { await dodo(800); fs.writeFileSync(f, avant); }
};
