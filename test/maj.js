// Une étape du parcours de mise à jour ; AQUI_ETAPE dit ce qu'on attend. Lancé plusieurs fois de suite par maj.sh.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo, S }) => {
  const [quoi, version, neuve] = process.env.AQUI_ETAPE.split(' '), v = await js('return aqui.E.sys.version'); dire('version', v, '· accueil :', await js(`return document.querySelector('#haut').textContent.trim()`)); assert.equal(v, version);
  if (quoi.includes('nouveau')) { assert.match(await js(`return document.querySelector('dialog[open]')?.textContent ?? ''`), /Les vidéos des autres/); await dodo(500); await photo('m-nouveau'); await js(`document.querySelector('dialog .gros').click()`); } else assert.equal(await js(`return !!document.querySelector('dialog[open]')`), false, 'une seule fois');
  if (quoi.includes('recoit')) { const t = Date.now(); await attendre(`document.querySelector('#menu .maj')`, 15); dire('bouton', await js(`return document.querySelector('.maj').textContent`), `en ${Date.now() - t} ms`, await js('return JSON.stringify(aqui.E.maj)')); assert.match(await js(`return document.querySelector('.maj').textContent`), new RegExp(neuve)); await dodo(600); await photo('m-bouton'); assert.ok(fs.existsSync(path.join(S, 'reglages/maj', neuve, 'signe.json'))); }
  if (quoi.includes('rien')) { await dodo(1500); assert.equal(await js(`return !!document.querySelector('#menu .maj')`), false); }
  if (quoi.includes('complet')) { await attendre(`aqui.E.maj?.etat === 'complet'`, 10); assert.ok(!fs.existsSync(path.join(S, 'reglages/maj', neuve))); }
  if (quoi.includes('reglages')) { await js(`await aqui.aller('reglages')`); await dodo(400); await photo('m-reglages'); assert.match(await js(`return document.querySelector('#mj').textContent`), /Mettre à jour|Chercher/); }
};
