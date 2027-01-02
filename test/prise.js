// Fausse caméra, faux écran, fausse voix : chaque image porte son heure, un bip part à chaque seconde ronde. On mesure si tout est encore ensemble à l'arrivée.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { fauxDate, lireDate, TOUR } from './faux.js';
const ASSEZ = process.env.CI ? 90 : 150; // les machines prêtées par GitHub sont lentes ; le calage, lui, reste aussi strict
const CALE = 45; // en millièmes de seconde : en dessous, l'œil ne voit pas qu'une voix est décalée
export default async ({ js, dire, photo, attendre, dodo, DOSSIER }) => {
  await photo('1-accueil');
  await js(fauxDate);
  await attendre('document.querySelector("#go") && !document.querySelector("#go").disabled && document.querySelectorAll(".sources button").length > 1'); await dodo(600); await photo('2-prise');
  await js('document.querySelector("#go").click()'); dire('clic'); await attendre('document.querySelector("#stop")'); dire('ça tourne'); await dodo(4000); await photo('3-tourne');
  await js('document.querySelector("#pause").click()'); await dodo(1700); await js('document.querySelector("#pause").click()'); await dodo(3500); await js('document.querySelector("#stop").click()');
  dire('arrêt'); await attendre('window.essai?.p', 40); dire('rangé'); await dodo(1200); await photo('4-montage');
  const r = await js(`
    const M = await import('./vendor/mediabunny.mjs'), V = await import('./medias.js'), p = essai.p(), id = essai.id, lire = ${lireDate}, cam = await V.ouvrirVideo(V.url(id, p.camera)), ecr = await V.ouvrirVideo(V.url(id, p.ecran)), bips = []; let calme = 1e9;
    for await (const s of new M.AudioSampleSink(cam.audio).samples()) { const n = s.numberOfFrames, d = new Float32Array(n); s.copyTo(d, { planeIndex: 0, format: 'f32-planar' }); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.06) { if (calme > s.sampleRate * 0.4) bips.push((s.timestamp + i / s.sampleRate) * 1000); calme = 0; } else calme++; s.close(); }
    return { duree: p.duree, decalage: p.decalage, cam: await lire(cam, M, 0), ecr: await lire(ecr, M, p.decalage ?? 0), bips, paroles: p.paroles.map(x => x[0] * 1000), finSon: await cam.audio.computeDuration() };`);
  // l'heure que montre une image, moins l'heure où elle est rangée : pareil pour l'écran, le visage et la voix si tout est calé
  const mil = l => [...l].sort((x, y) => x - y)[l.length >> 1], tour = x => ((x % TOUR) + TOUR * 1.5) % TOUR - TOUR / 2, autour = (l, t) => l.filter(([a]) => Math.abs(a - t) < 450).map(([a, ms]) => ms - a);
  const reperes = r.bips.slice(1, -1).filter(b => autour(r.cam, b).length > 2 && autour(r.ecr, b).length > 2), vus = reperes.map(b => [mil(autour(r.cam, b)), mil(autour(r.ecr, b)), b]), ecran = vus.map(([c, e]) => Math.round(tour(e - c)));
  // un bip commence pile à une seconde ronde : ce que montre l'image à cet instant doit l'être aussi
  const voix = vus.map(([c, , b]) => Math.round(c + b - Math.round((c + b) / 1000) * 1000));
  dire(JSON.stringify({ duree: r.duree, images: [r.cam.length, r.ecr.length], bips: r.bips.length, finSon: r.finSon })); dire('écran / visage', JSON.stringify(ecran), 'ms ; voix / visage', JSON.stringify(voix), 'ms');
  assert.ok(Math.abs(r.duree - 7.5) < 0.8, 'la pause est bien retirée'); assert.ok(r.bips.length >= 7 && vus.length >= 4, 'assez de repères'); assert.ok(r.cam.length > ASSEZ && r.ecr.length > ASSEZ, 'assez d\'images');
  assert.ok(ecran.every(x => Math.abs(x) < CALE), 'écran calé'); assert.ok(voix.every(x => Math.abs(x) < CALE), 'voix calée'); assert.ok(r.paroles.length >= 7 && r.paroles.filter(a => Math.min(...r.bips.map(b => Math.abs(a - b))) > 80).length <= 1, 'la parole est trouvée au bon endroit'); assert.ok(r.finSon > r.duree - 0.2, 'voix entière');
  const id = fs.readdirSync(DOSSIER)[0], f = fs.readdirSync(path.join(DOSSIER, id)); dire(f.join(' ')); assert.ok(!f.some(x => x.startsWith('prise-')), 'fichiers de travail rangés');
  // la voix nette et la recherche des visages démarrent sur cette machine : un bip n'est pas une voix, et il n'y a personne dans cette image
  const n = await js(`const V = await import('./medias.js'), p = essai.p(), son = (await V.lireVoix(essai.id, p.camera)).son, l = son.length, t = performance.now(), y = await V.soigner('voix', { son }), tv = performance.now() - t; const u = performance.now(), v = await essai.cacherPassants(); return { l, m: y.length, fini: y.every(Number.isFinite), tv: Math.round(tv), v, tf: Math.round(performance.now() - u), flou: essai.p().flou.actif }`); dire('voix et visages', JSON.stringify(n));
  assert.ok(n.l === n.m && n.fini, 'voix nettoyée'); assert.ok(n.v === 0 && n.flou, 'personne à flouter'); const x = await js(`return { d: (await essai.exporter({ nom: 'essai.mp4' })).duree, attendu: essai.mt().duree }`); dire('vidéo avec le flou allumé', JSON.stringify(x)); assert.ok(x.d > 1 && Math.abs(x.d - x.attendu) < 0.3, 'vidéo faite avec le flou allumé');
};
