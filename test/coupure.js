// Première fois : la prise est coupée net, comme une panne de courant. Deuxième fois : l'app doit la récupérer.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { faux } from './faux.js';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  if (!fs.readdirSync(DOSSIER).length) {
    await js(faux); await attendre('document.querySelector("#go") && !document.querySelector("#go").disabled && document.querySelectorAll(".sources button").length > 1'); await js('document.querySelector("#go").click()'); await attendre('document.querySelector("#stop")'); await dodo(6000);
    dire('coupure', fs.readdirSync(path.join(DOSSIER, fs.readdirSync(DOSSIER)[0])).join(' ')); process.kill(process.pid, 'SIGKILL');
  }
  await attendre('document.querySelector(".video")'); await photo('a-recuperer'); await js('document.querySelector(".video button").click()'); await attendre('window.essai?.p', 40); const r = await js('const p = essai.p(); return { duree: p.duree, ecran: p.ecran, camera: p.camera, paroles: p.paroles.length }'); dire(JSON.stringify(r)); assert.ok(r.duree > 4 && r.ecran && r.paroles >= 4, 'prise récupérée');
};
