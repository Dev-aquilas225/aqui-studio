// Fausse caméra, faux écran, fausse voix : un éclair et un bip au même instant, toutes les secondes. On mesure s'ils sont encore ensemble à l'arrivée.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { faux } from './faux.js';
const ASSEZ = process.env.CI ? 90 : 150; // les machines prêtées par GitHub sont lentes ; le calage, lui, reste aussi strict
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  await photo('1-accueil');
  await js(faux);
  await attendre('document.querySelector("#go") && !document.querySelector("#go").disabled && document.querySelectorAll(".sources button").length > 1'); await dodo(600); await photo('2-prise');
  await js('document.querySelector("#go").click()'); dire('clic'); await attendre('document.querySelector("#stop")'); dire('ça tourne'); await dodo(4000); await photo('3-tourne');
  await js('document.querySelector("#pause").click()'); await dodo(1700); await js('document.querySelector("#pause").click()'); await dodo(3500); await js('document.querySelector("#stop").click()');
  dire('arrêt'); await attendre('window.essai?.p', 40); dire('rangé'); await dodo(1200); await photo('4-montage');
  const r = await js(`
    const M = await import('./vendor/mediabunny.mjs'), V = await import('./medias.js'), p = essai.p(), id = essai.id, out = { duree: p.duree, decalage: p.decalage, camera: p.camera, ecran: p.ecran };
    const eclairs = async (nom, dec) => { const v = await V.ouvrirVideo(V.url(id, nom)), c = new OffscreenCanvas(8, 8), x = c.getContext('2d', { willReadFrequently: true }), l = []; let av = 1, n = 0; for await (const s of new M.VideoSampleSink(v.video).samples()) { s.draw(x, 0, 0, 8, 8); const on = x.getImageData(0, 0, 1, 1).data[0] > 180 ? 1 : 0; if (on && !av) l.push(+(s.timestamp + dec).toFixed(3)); av = on; n++; s.close(); } return [l, n, v.w, v.h]; };
    out.cam = await eclairs(p.camera, 0); out.ecr = await eclairs(p.ecran, p.decalage ?? 0); out.bips = p.paroles.map(x => +x[0].toFixed(3)); { const v = await V.ouvrirVideo(V.url(id, p.camera)); out.finSon = await v.audio.computeDuration(); } return out;`);
  dire(JSON.stringify(r)); const pres = (a, l) => Math.min(...l.map(b => Math.abs(a - b)));
  const e = r.cam[0].map(a => pres(a, r.ecr[0])), b = r.cam[0].map(a => pres(a, r.bips)); dire('écart écran / visage', e, '; écart voix / visage', b);
  assert.ok(Math.abs(r.duree - 7.5) < 0.8, 'la pause est bien retirée'); assert.ok(r.bips.length >= 7 && e.length >= 6 && r.cam[1] > ASSEZ && r.ecr[1] > ASSEZ, 'assez d\'images'); const mil = l => [...l].sort((x, y) => x - y)[l.length >> 1], loin = l => l.filter(x => x > 0.12).length; // l'éclair coupé par la pause peut tomber à côté
  assert.ok(mil(e) < 0.06 && loin(e) <= 1, 'écran calé'); assert.ok(mil(b) < 0.06 && loin(b) <= 1, 'voix calée'); assert.ok(r.finSon > r.duree - 0.2, 'voix entière');
  const id = fs.readdirSync(DOSSIER)[0], f = fs.readdirSync(path.join(DOSSIER, id)); dire(f.join(' ')); assert.ok(!f.some(x => x.startsWith('prise-')), 'fichiers de travail rangés');
  // la voix nette et la recherche des visages démarrent sur cette machine : un bip n'est pas une voix, et il n'y a personne dans cette image
  const n = await js(`const V = await import('./medias.js'), p = essai.p(), son = (await V.lireVoix(essai.id, p.camera)).son, l = son.length, t = performance.now(), y = await V.soigner('voix', { son }), tv = performance.now() - t; const u = performance.now(), v = await essai.cacherPassants(); return { l, m: y.length, fini: y.every(Number.isFinite), tv: Math.round(tv), v, tf: Math.round(performance.now() - u), flou: essai.p().flou.actif }`); dire('voix et visages', JSON.stringify(n));
  assert.ok(n.l === n.m && n.fini, 'voix nettoyée'); assert.ok(n.v === 0 && n.flou, 'personne à flouter'); const x = await js(`return { d: (await essai.exporter({ nom: 'essai.mp4' })).duree, attendu: essai.mt().duree }`); dire('vidéo avec le flou allumé', JSON.stringify(x)); assert.ok(x.d > 1 && Math.abs(x.d - x.attendu) < 0.3, 'vidéo faite avec le flou allumé');
};
