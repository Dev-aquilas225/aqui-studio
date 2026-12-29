// Arrêt d'un export, réglages, barre flottante. Se lance après « ia » dans le même dossier.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER, w }) => {
  await js(`await aqui.montage('vraie-prise')`); await attendre('window.essai?.p');
  for (const k of ['cadre', 'montage', 'textes', 'son', 'sortie']) { await js(`essai.montrer('${k}')`); await dodo(300); await photo('v-' + k); }
  const avant = fs.statSync(path.join(DOSSIER, 'vraie-prise', 'final.mp4')); await js(`essai.sortir(); await new Promise(r => setTimeout(r, 1500)); [...document.querySelectorAll('.voile button')].at(-1).click()`); await attendre('!document.querySelector(".voile")', 15); dire('arrêté :', await js('return document.querySelector("#avis").textContent'), avant.size, fs.statSync(path.join(DOSSIER, 'vraie-prise', 'final.mp4')).size);
  await js('document.querySelector("header .rond").click()'); await attendre('document.querySelector("#neuf")'); await dodo(900); await photo('v-accueil'); await js(`await aqui.aller('reglages')`); await dodo(900); await photo('v-reglages');
  await js(`location.href = '/barre.html'`).catch(() => {}); await dodo(1200); await photo('v-barre');
};
