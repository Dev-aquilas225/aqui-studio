// Les deux nettoyages, dans un fil à part : la voix et les visages. Rien ne sort de l'ordinateur.
import * as M from './vendor/mediabunny.mjs'; import * as ort from './modeles/ort.mjs';
import { nettoyerVoix } from './voix.js'; import { PAR_SECONDE, tailleReseau, versReseau, lireVisages, suivre } from './visages.js';
ort.env.wasm.wasmPaths = new URL('./vendor/', import.meta.url).href; ort.env.logLevel = 'error';
const ouvrir = async nom => ort.InferenceSession.create(new Uint8Array(await (await fetch(new URL(`./modeles/${nom}.onnx`, import.meta.url))).arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });

async function voix({ son }, avance) { const [enc, erb, df] = await Promise.all(['voix-enc', 'voix-erb', 'voix-df'].map(ouvrir)); return nettoyerVoix(son, { ort, reseaux: { enc, erb, df }, avance }); }

async function visages({ adresse }, avance) {
  const input = new M.Input({ formats: M.ALL_FORMATS, source: new M.UrlSource(adresse, { maxCacheSize: 64 * 2 ** 20, parallelism: 2 }) });
  try {
    const v = await input.getPrimaryVideoTrack(); if (!await v?.canDecode()) throw new Error("Ton ordinateur ne sait pas lire l'image de cette vidéo."); const w = await v.getDisplayWidth(), h = await v.getDisplayHeight(), t0 = await v.getFirstTimestamp(), fin = await v.computeDuration(), r = await ouvrir('visages');
    const [W, H] = tailleReseau(w, h), c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: false, alpha: false }), images = [], n = Math.max(1, Math.ceil((fin - t0) * PAR_SECONDE)), temps = Array.from({ length: n }, (_, i) => t0 + i / PAR_SECONDE), puits = new M.VideoSampleSink(v); let i = 0, encours; // la carte graphique réduit l'image : dix fois plus vite pour une vidéo 4K HDR
    for await (const s of puits.samplesAtTimestamps(temps)) { const t = temps[i++]; if (s) { s.draw(x, 0, 0, W, H); s.close(); const e = versReseau(x.getImageData(0, 0, W, H).data, W, H); await encours; encours = r.run({ input: new ort.Tensor('float32', e, [1, 3, H, W]) }).then(o => { images.push({ t, l: lireVisages(o, W, H) }); }); } avance(0.95 * i / n); }
    await encours; // le réseau regarde une image pendant que la suivante se prépare
    if (!images.length) throw new Error("Je n'arrive pas à lire l'image de cette vidéo."); const pistes = suivre(images, w / h), V = 88, mini = new OffscreenCanvas(V, V), m = mini.getContext('2d'); m.imageSmoothingQuality = 'high'; // un petit portrait par personne, pour choisir qui reste visible
    const montrees = [...pistes].sort((a, b) => b.pts.length - a.pts.length).slice(0, 60).map(p => ({ p, x: p.pts.find(x => x[0] >= p.net - 0.001) ?? p.pts[0] })).sort((a, b) => a.x[0] - b.x[0]); i = 0;
    for await (const s of puits.samplesAtTimestamps(montrees.map(e => e.x[0]))) { const { p, x: [, a, b, l, k] } = montrees[i++]; if (!s) continue; const q = Math.min(w, h, 1.7 * Math.max(l * w, k * h)), X = Math.max(0, Math.min(w - q, (a + l / 2) * w - q / 2)), Y = Math.max(0, Math.min(h - q, (b + k / 2) * h - q / 2)); s.draw(m, X, Y, q, q, 0, 0, V, V); s.close(); const u = new Uint8Array(await (await mini.convertToBlob({ type: 'image/jpeg', quality: 0.8 })).arrayBuffer()); p.img = 'data:image/jpeg;base64,' + btoa(String.fromCharCode(...u)); }
    return pistes;
  } finally { input.dispose(); }
}

onmessage = async ({ data: { tache, ...d } }) => {
  let der = 0; const avance = x => { const t = performance.now(); if (t - der > 80 || x >= 1) { der = t; postMessage({ type: 'avance', x }); } };
  try { const r = await ({ voix, visages })[tache](d, avance); postMessage({ type: 'fini', r }, r instanceof Float32Array ? [r.buffer] : []); } catch (e) { console.error(e); postMessage({ type: 'rate', message: e.message }); }
};
