// Lire, nettoyer et fabriquer les vidéos. Tout passe par le décodeur et l'encodeur de l'ordinateur (WebCodecs), sans logiciel à installer.
import * as M from './vendor/mediabunny.mjs';
import * as S from './silences.js';
import { TAILLE, miseA, dessiner, dessinerPapier } from './scene.js';
import { dessinerTextes, dessinerMarque, dessinerEclat } from './textes.js';
import { monter } from './monteur.js';
import { effetAu } from './effets.js'; import { charger } from './banque.js';
import { flouter, zones } from './visages.js';
/// Le son des vidéos sort en AAC, lu partout. Windows et Mac savent l'écrire ; ailleurs (Linux), on prend l'encodeur de l'app, une seule fois
let renfort; export const ecritAac = async o => await M.canEncodeAudio('aac', o) || await (renfort ??= import('./modeles/aac.mjs').then(x => x.registerAacEncoder(), e => console.error('encodeur AAC :', e.message))).then(() => M.canEncodeAudio('aac', o));

export const SR = 48000, IPS = 30;
export const url = (id, nom) => nom[0] === '/' ? nom : `/videos/${id}/${nom}`; // « /… » : un fichier de l'app
export const urlMusique = (id, m) => url(m.commune ? '_musiques' : id, m.nom); // la musique vient de la bibliothèque, ou de la vidéo (anciens projets)
export async function lireImages(id, p) { const r = {}; for (const { nom } of p.images ?? []) try { r[nom] = await createImageBitmap(await (await fetch(url(id, nom))).blob()); } catch {} return r; }
export class Arret extends Error {}

export async function ouvrirVideo(adresse) {
  const input = new M.Input({ formats: M.ALL_FORMATS, source: new M.UrlSource(new URL(adresse, location.href).href, { maxCacheSize: 64 * 2 ** 20, parallelism: 2 }) });
  const video = await input.getPrimaryVideoTrack(), audio = await input.getPrimaryAudioTrack();
  return { input, video, audio, w: video ? await video.getDisplayWidth() : 0, h: video ? await video.getDisplayHeight() : 0 };
}

export const versFichier = async (id, nom) => { // écrit au fil de l'eau : une longue vidéo ne remplit pas la mémoire
  const n = await studio.ouvrir(id, nom);
  return { cible: new M.StreamTarget(new WritableStream({ write: c => studio.ecrire(n, c.data, c.position) }), { chunked: true, chunkSize: 4 * 2 ** 20 }), fermer: () => studio.fermer(n) };
};

// La prise brute n'a ni durée ni index : on la range dans un fichier propre, sans toucher à l'image.
export async function ranger(id, brut, nom, avance) {
  const v = await ouvrirVideo(url(id, brut)); let f;
  try {
    const codec = v.video && await v.video.getCodec(), mp4 = !codec || ['avc', 'hevc', 'av1'].includes(codec), sortie = nom + (mp4 ? '.mp4' : '.webm');
    f = await versFichier(id, sortie);
    const c = await M.Conversion.init({ input: v.input, output: new M.Output({ format: mp4 ? new M.Mp4OutputFormat({ fastStart: false }) : new M.WebMOutputFormat(), target: f.cible }) });
    if (!c.isValid) throw new Error("La prise n'est pas lisible.");
    c.onProgress = avance; await c.execute(); return sortie;
  } finally { v.input.dispose(); await f?.fermer(); }
}

export const reechantillonner = async (x, de, vers) => {
  if (de === vers) return x;
  const c = new OfflineAudioContext(1, Math.max(1, Math.ceil(x.length * vers / de)), vers), b = c.createBuffer(1, x.length, de), s = c.createBufferSource();
  b.copyToChannel(x, 0); s.buffer = b; s.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0);
};

// la voix en entier, une seule piste, à 48 kHz
export async function lireSon(v, avance) {
  const duree = await v.input.computeDuration();
  if (!v.audio) return { son: new Float32Array(Math.ceil(duree * SR)), duree, muet: true };
  if (!await v.audio.canDecode()) throw new Error("Le son de cette vidéo n'est pas lisible.");
  const sr = await v.audio.getSampleRate(), x = new Float32Array(Math.ceil(duree * sr) + sr);
  for await (const { buffer, timestamp } of new M.AudioBufferSink(v.audio).buffers()) {
    const p = Math.round(timestamp * sr), n = buffer.numberOfChannels, k = 1 / n;
    for (let c = 0; c < n; c++) { const d = buffer.getChannelData(c); for (let i = Math.max(0, -p); i < d.length && p + i < x.length; i++) x[p + i] += d[i] * k; }
    avance?.(timestamp / duree);
  }
  return { son: await reechantillonner(x.subarray(0, Math.ceil(duree * sr)).slice(), sr, SR), duree };
}
// ---- la voix sans les bruits de fond, et les visages des passants : calculés une fois, gardés à côté de la vidéo
export const NETTE = 'voix-nette.wav', VISAGES = 'visages.json';
export const soigner = (tache, d, avance, signal) => new Promise((ok, non) => {
  const f = new Worker('soigner.js', { type: 'module' }), fin = (g, x) => { f.terminate(); g(x); }; signal?.addEventListener('abort', () => fin(non, new Arret('Arrêté.')), { once: true });
  f.onerror = e => fin(non, new Error(e.message || "Le nettoyage n'a pas démarré.")); f.onmessage = ({ data: m }) => m.type === 'avance' ? avance?.(m.x) : m.type === 'fini' ? fin(ok, m.r) : fin(non, new Error(m.message)); f.postMessage({ tache, ...d }, d.son ? [d.son.buffer] : []); // le son passe sans être copié
});
export async function deposer(id, nom, octets) { const n = await studio.ouvrir(id, 'prise-' + nom); try { for (let a = 0; a < octets.length; a += 4e6) await studio.ecrire(n, octets.slice(a, a + 4e6)); } finally { await studio.fermer(n); } await studio.valider(id, nom); }
export function enWav(x) { const o = new Uint8Array(44 + 2 * x.length), v = new DataView(o.buffer), t = (a, s) => { for (let i = 0; i < 4; i++) o[a + i] = s.charCodeAt(i); }; t(0, 'RIFF'); v.setUint32(4, 36 + 2 * x.length, true); t(8, 'WAVE'); t(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, 2 * SR, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, 2 * x.length, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + 2 * i, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), true); return o; }
const existe = async (id, nom) => (await fetch(url(id, nom), { method: 'HEAD' })).ok;
async function voixNette(id, p, avance, signal) {
  if (await existe(id, NETTE)) return (await lireVoix(id, NETTE, avance)).son;
  const { son } = await lireVoix(id, p.camera, x => avance?.(0.15 * x)), y = await soigner('voix', { son }, x => avance?.(0.15 + 0.8 * x), signal); await deposer(id, NETTE, enWav(y)); return y;
}
export const lirePistes = async id => { try { const r = await fetch(url(id, VISAGES)), d = r.ok && await r.json(); return d?.v === 1 ? d.pistes : null; } catch { return null; } };
export async function trouverVisages(id, p, avance, signal) { const pistes = await soigner('visages', { adresse: new URL(url(id, p.camera), location.href).href }, avance, signal); await deposer(id, VISAGES, new TextEncoder().encode(JSON.stringify({ v: 1, pistes }))); return pistes; }
/// L'image du visage, les passants cachés. t : en secondes de la prise
export const cacher = (v, p, pistes, t) => v && p.flou?.actif && pistes ? flouter(v, zones(pistes, p.flou, t)) : v;

/// La prise prête à monter : la voix, et les moments où l'on parle
export async function preparer(id, p, avance, signal) { const son = p.nette ? await voixNette(id, p, avance, signal) : (await lireVoix(id, p.camera, avance)).son, db = S.energie(son, SR), act = S.voixActive(db); p.paroles = S.paroles(act, db); if (!p.paroles.length) p.silences = false; return { son, db, act }; }
export async function lireVoix(id, nom, avance) { const v = await ouvrirVideo(url(id, nom)); try { return await lireSon(v, avance); } finally { v.input.dispose(); } }
export const pourWhisper = son => reechantillonner(son, SR, 16000);

// ---- une image, la même à l'aperçu et dans la vidéo
export { monter } from './monteur.js';
/// boites : un tableau où noter la place de chaque chose, pour l'attraper à la souris
export function image(ctx, p, mt, t, m, { ecran, visage, images, boites }) {
  if (boites) boites.base = ctx.getTransform().inverse(); const lieux = p.places?.[p.format];
  const [W, H] = TAILLE[p.format], s = mt.style, mise = miseA(m, p.format, mt.defaut, mt.plans, mt.abs, p.cadres?.[p.format]), mo = mt.moments.find(x => m >= x.debut && m < x.fin), q = m - (mt.coupes.findLast(c => c <= m) ?? -9);
  mise.zoom *= mt.cadre(m) * (s.coupes === 'zoom' && q < 0.3 ? 1 + 0.09 * (1 - q / 0.3) ** 2 : 1); const vue = { zoomVisage: p.zoomVisage ?? 1, dx: p.dx ?? 0, miroir: p.miroir, foyer: s.textes === 'geant' || s.position === 'haut' ? null : 0.62 };
  const filtre = mo?.type === 'noir_blanc' ? 'grayscale(1) contrast(1.16) brightness(.92)' : s.image.contraste !== 1 || s.image.saturation !== 1 ? `contrast(${s.image.contraste}) saturate(${s.image.saturation})` : null;
  if (mo?.type === 'papier') dessinerPapier(ctx, W, H, visage, m - mo.debut, vue); else dessiner(ctx, W, H, mise, { fond: p.fond, ecran, visage, centre: mt.centre(t), filtre, ...vue });
  if (boites && mo?.type !== 'papier') for (const [genre, v, vu] of [['ecran', ecran, mise.eo], ['visage', visage, mise.vo]]) if (v && vu > 0.5) { const [x, y, w, h] = mise[genre]; boites.push({ genre, x, y, w, h }); }
  if (s.coupes === 'flash' && q < 0.3) dessinerEclat(ctx, W, H, q, s.couleurs.accent);
  dessinerTextes(ctx, W, H, m, mt, { debout: visage?.w < visage?.h, images, lieux, boites }); dessinerMarque(ctx, W, H, p.marque, mo?.type === 'papier', lieux?.marque, boites);
}

// ---- le son : voix remontée au bon niveau, coupes sans clic, musique dessous
/// Les effets, posés sur la bande-son
async function semer(x, sons) { await charger(sons.map(s => s.nom)); for (const { t, nom, vol, ton } of sons) { const { x: e, avance } = effetAu(nom, ton); if (!e) continue; const o = Math.round((t - avance) * SR); for (let i = Math.max(0, -o), f = Math.min(e.length, x.length - o); i < f; i++) x[o + i] += e[i] * vol * 0.5; } }
export async function mixer(son, g, act, musique, sons = []) {
  const n = Math.round(S.dureeDe(g) * SR), x = new Float32Array(n), F = Math.round(0.006 * SR); let s = 0, e = 0, k = 0;
  for (let i = 0; i < act.length; i++) if (act[i]) for (let j = Math.round(i * S.PAS * SR), f = Math.min(son.length, j + 480); j < f; j += 4) { e += son[j] * son[j]; k++; }
  const gain = k ? Math.min(12, Math.max(0.3, 10 ** (-18 / 20) / Math.sqrt(e / k + 1e-12))) : 1;
  for (const [a, b] of g) {
    const o = Math.round(s * SR), d = Math.round(a * SR), l = Math.min(Math.round((s + b - a) * SR), n) - o; s += b - a;
    for (let i = 0; i < l; i++) x[o + i] = (son[d + i] ?? 0) * gain * Math.min(1, i / F, (l - i) / F);
  }
  S.egaliser(x, act, g, SR);
  await semer(x, sons); // sous la voix
  const L = x, R = musique ? x.slice() : x;
  if (musique) {
    const v = 10 ** (-18 / 20) * 10 ** (-(musique.sous ?? 17) / 20); let em = 0, km = 0;
    for (let i = 0; i < musique.g.length; i += 16) { em += musique.g[i] ** 2; km++; }
    const gm = v / Math.sqrt(em / Math.max(1, km) + 1e-9), len = musique.g.length;
    for (let i = 0; i < n; i++) { const f = gm * Math.min(1, i / SR, (n - i) / (1.5 * SR)); L[i] += musique.g[i % len] * f; R[i] += musique.d[i % len] * f; }
  }
  const lim = z => { for (let i = 0; i < z.length; i++) { const a = Math.abs(z[i]); if (a > 0.7) z[i] = Math.sign(z[i]) * (0.7 + 0.14 * Math.tanh((a - 0.7) / 0.14)); } };
  lim(L); if (R !== L) lim(R); return [L, R];
}
export async function lireMusique(id, m) { // m.octets : composée pour un aperçu, elle n'est gardée nulle part
  const b = m.octets ? await new OfflineAudioContext(2, 1, SR).decodeAudioData(m.octets.slice().buffer) : await new OfflineAudioContext(2, 1, SR).decodeAudioData(await (await fetch(urlMusique(id, m))).arrayBuffer());
  return { g: b.getChannelData(0), d: b.getChannelData(Math.min(1, b.numberOfChannels - 1)) };
}

const source = (v, s) => s && { w: v.w, h: v.h, dessiner: (c, ...a) => s.draw(c, ...a) };
async function lecteur(id, nom) {
  if (!nom) return null; const v = await ouvrirVideo(url(id, nom));
  if (!v.video) { v.input.dispose(); return null; }
  if (!await v.video.canDecode()) { v.input.dispose(); throw new Error(`Ton ordinateur ne sait pas lire ce format (${await v.video.getCodec()}). Sur Windows, installe « Extensions vidéo HEVC » depuis le Microsoft Store, ou filme en H.264.`); }
  v.debut = await v.video.getFirstTimestamp(); return v;
}

/// extrait : { de, long } en secondes de la vidéo montée, pour une petite vidéo légère qui montre un style, rendue sans rien écrire sur le disque
export async function exporter({ id, projet: p, style, son, act, nom = 'final.mp4', avance, arret, extrait }) {
  const mt = monter(p, style), images = await lireImages(id, p), pistes = p.flou?.actif && p.visage ? await lirePistes(id) : null, ech = extrait ? 0.45 : 1, W = TAILLE[p.format][0] * ech, H = TAILLE[p.format][1] * ech; if (mt.duree < 0.5) throw new Error('Il ne reste rien à exporter.'); if (p.flou?.actif && p.visage && !pistes) throw new Error('Les visages à flouter sont introuvables. Dans Cadre, éteins puis rallume « Flouter les passants ».'); // jamais une vidéo sans le flou demandé
  let cam, ecr, f, out, fini;
  try {
    cam = p.visage ? await lecteur(id, p.camera) : null; ecr = await lecteur(id, p.ecran);
    let [L, R] = await mixer(son, mt.g, act, p.musique?.nom ? { ...await lireMusique(id, p.musique), sous: p.musique.sous } : null, mt.sons);
    const i0 = extrait ? Math.round(Math.max(0, Math.min(extrait.de, mt.duree - 1)) * IPS) : 0, N = Math.min(Math.floor(mt.duree * IPS) - i0, extrait ? Math.round(extrait.long * IPS) : Infinity);
    if (extrait) { const a = Math.round(i0 / IPS * SR), n = Math.round(N / IPS * SR), F = 0.25 * SR; [L, R] = (L === R ? [L] : [L, R]).map(x => { const y = x.slice(a, a + n); for (let i = 0; i < F && i < y.length; i++) y[y.length - 1 - i] *= i / F; return y; }); R ??= L; }
    f = extrait ? { cible: new M.BufferTarget() } : await versFichier(id, 'prise-' + nom); out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: extrait ? 'in-memory' : false }), target: f.cible });
    const toile = new OffscreenCanvas(W, H), ctx = toile.getContext('2d', { alpha: false }), aac = await ecritAac({ numberOfChannels: 2, sampleRate: SR, bitrate: 192000 });
    const vs = new M.CanvasSource(toile, { codec: 'avc', bitrate: extrait ? 1.2e6 : 12e6, keyFrameInterval: 2, latencyMode: 'quality' }), as = new M.AudioSampleSource({ codec: aac ? 'aac' : 'opus', bitrate: extrait ? 96000 : 192000 }); ctx.scale(ech, ech);
    out.addVideoTrack(vs, { frameRate: IPS }); out.addAudioTrack(as); await out.start();
    const T = Float64Array.from({ length: N }, (_, i) => S.versPrise((i0 + i) / IPS, mt.g));
    const lire = (v, d) => v && new M.VideoSampleSink(v.video).samplesAtTimestamps(Array.from(T, t => Math.max(v.debut, t - d)))[Symbol.asyncIterator]();
    const ic = lire(cam, 0), ie = lire(ecr, p.decalage ?? 0); let pa = 0, sc, se;
    for (let i = 0; i < N; i++) {
      if (arret?.aborted) throw new Arret();
      const [c, e] = await Promise.all([ic?.next(), ie?.next()]);
      if (c?.value) { sc?.close(); sc = c.value; } if (e?.value) { se?.close(); se = e.value; }
      image(ctx, p, mt, T[i], (i0 + i) / IPS, { visage: cacher(source(cam, sc), p, pistes, T[i]), ecran: source(ecr, se), images });
      const fa = Math.min(L.length, Math.round((i + 1) / IPS * SR) + (i === N - 1 ? SR : 0)); // le son avance avec l'image
      if (fa > pa && (i % 15 === 14 || i === N - 1)) { const d = new Float32Array((fa - pa) * 2); d.set(L.subarray(pa, fa)); d.set(R.subarray(pa, fa), fa - pa); const a = new M.AudioSample({ data: d, format: 'f32-planar', numberOfChannels: 2, sampleRate: SR, timestamp: pa / SR }); await as.add(a); a.close(); pa = fa; }
      await vs.add(i / IPS, 1 / IPS); if (i % 6 === 0) avance?.(i / N);
    }
    sc?.close(); se?.close(); await out.finalize(); fini = true; avance?.(1); return { nom, duree: N / IPS, octets: extrait && new Uint8Array(f.cible.buffer) };
  } finally { if (!fini && out && out.state !== 'pending') await out.cancel().catch(() => {}); cam?.input.dispose(); ecr?.input.dispose(); await f?.fermer?.(); if (f && !extrait) await (fini ? studio.valider(id, nom) : studio.effacer(id, 'prise-' + nom)); }
}

/// Quelques secondes d'une vidéo déjà finie, en léger. sons : à la place de sa bande-son, seulement ces effets, pour ne jamais envoyer la musique d'un autre
export async function extraire(adresse, { de, long, sons }) {
  const v = await ouvrirVideo(adresse); let out, fini, s;
  try {
    if (!await v.video?.canDecode()) throw new Error("Ton ordinateur ne sait pas lire cette vidéo. Essaie un fichier MP4."); const t0 = await v.video.getFirstTimestamp(), total = await v.input.computeDuration(), N = Math.floor(Math.min(long, total - de - 0.1) * IPS), k = Math.min(1, 864 / Math.max(v.w, v.h)), W = 2 * Math.round(v.w * k / 2), H = 2 * Math.round(v.h * k / 2), n = Math.round(N / IPS * SR), x = new Float32Array(n), F = 0.25 * SR; if (N < IPS) throw new Error('Cette vidéo est trop courte.');
    if (sons) await semer(x, sons);
    else if (await v.audio?.canDecode()) { const sr = await v.audio.getSampleRate(), y = new Float32Array(Math.ceil(N / IPS * sr)); for await (const { buffer: b, timestamp } of new M.AudioBufferSink(v.audio).buffers(de, de + N / IPS)) { const p = Math.round((timestamp - de) * sr); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = Math.max(0, -p); i < d.length && p + i < y.length; i++) y[p + i] += d[i] / b.numberOfChannels; } } x.set((await reechantillonner(y, sr, SR)).subarray(0, n)); }
    for (let i = 0; i < n; i++) x[i] = Math.max(-0.95, Math.min(0.95, x[i])) * Math.min(1, (n - i) / F);
    const cible = new M.BufferTarget(), toile = new OffscreenCanvas(W, H), ctx = toile.getContext('2d', { alpha: false }), aac = await ecritAac({ numberOfChannels: 1, sampleRate: SR, bitrate: 96000 }); out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: cible });
    const vs = new M.CanvasSource(toile, { codec: 'avc', bitrate: 1.2e6, keyFrameInterval: 2, latencyMode: 'quality' }), as = new M.AudioSampleSource({ codec: aac ? 'aac' : 'opus', bitrate: 96000 }); out.addVideoTrack(vs, { frameRate: IPS }); out.addAudioTrack(as); await out.start(); let i = 0, pa = 0;
    for await (const y of new M.VideoSampleSink(v.video).samplesAtTimestamps(Array.from({ length: N }, (_, i) => t0 + de + i / IPS))) {
      if (y) { s?.close(); s = y; } s?.draw(ctx, 0, 0, W, H); const fa = i === N - 1 ? n : Math.round((i + 1) / IPS * SR); if (i % 15 === 14 || i === N - 1) { const a = new M.AudioSample({ data: x.slice(pa, fa), format: 'f32-planar', numberOfChannels: 1, sampleRate: SR, timestamp: pa / SR }); await as.add(a); a.close(); pa = fa; } await vs.add(i++ / IPS, 1 / IPS);
    }
    await out.finalize(); fini = true; return new Uint8Array(cible.buffer);
  } finally { s?.close(); if (!fini && out && out.state !== 'pending') await out.cancel().catch(() => {}); v.input.dispose(); }
}

// ---- petites images pour l'IA et la miniature
const enJpeg = async (c, q = 0.72) => new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: q })).arrayBuffer());
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export async function plancheDe(v, temps, { decalage = 0, cols = 4, large = 275, entier } = {}) {
  const t0 = await v.video.getFirstTimestamp(), h = Math.round(large * (entier ? v.h / v.w : Math.min(1.5, v.h / v.w))), pas = h + 26, c = new OffscreenCanvas(cols * large, Math.ceil(temps.length / cols) * pas), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); let i = 0;
  for await (const s of new M.VideoSampleSink(v.video).samplesAtTimestamps(temps.map(t => Math.max(t0, t - decalage)))) {
    const X = i % cols * large, Y = Math.floor(i / cols) * pas; if (s) { const vh = v.w * h / large; s.draw(x, 0, Math.max(0, (v.h - vh) * 0.35), v.w, Math.min(v.h, vh), X, Y, large - 4, h); s.close(); }
    x.fillStyle = '#000'; x.font = 'bold 18px sans-serif'; x.fillText(temps[i].toFixed(1) + ' s', X + 6, Y + h + 19); i++;
  }
  return b64(await enJpeg(c));
}
/// Quatre images d'une vidéo finie, côte à côte, pour la reconnaître ; rien si l'ordinateur ne sait pas la lire
export async function bandeDe(adresse, haut = 230) {
  const v = await ouvrirVideo(adresse);
  try {
    if (!await v.video?.canDecode()) return null; const t0 = await v.video.getFirstTimestamp(), d = await v.input.computeDuration(), w = Math.round(Math.min(230, haut * v.w / v.h)), c = new OffscreenCanvas(w * 4, haut), x = c.getContext('2d'); let i = 0;
    for await (const s of new M.VideoSampleSink(v.video).samplesAtTimestamps([Math.min(1.5, d * 0.1), d * 0.3, d * 0.55, d * 0.8].map(t => t0 + t))) { if (s) { const h = w * v.h / v.w; s.draw(x, i * w, (haut - h) / 2, w - 2, h); s.close(); } i++; } return c;
  } finally { v.input.dispose(); }
}
/// Les bandes numérotées, dix par planche
export async function planchesDe(bandes) {
  const l = []; for (let k = 0; k < bandes.length; k += 10) { const lot = bandes.slice(k, k + 10), H = 262, c = new OffscreenCanvas(1000, Math.ceil(lot.length / 2) * H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.font = 'bold 24px sans-serif'; lot.forEach((b, i) => { const X = i % 2 * 504, Y = Math.floor(i / 2) * H, e = Math.min(1, 492 / b.width); x.fillText(String(k + i + 1), X + 4, Y + 24); x.drawImage(b, X, Y + 30, b.width * e, b.height * e); }); l.push(b64(await enJpeg(c, 0.78))); } return l;
}
export async function planche(id, nom, temps, decalage = 0) { const v = await lecteur(id, nom); if (!v) return null; try { return await plancheDe(v, temps, { decalage }); } finally { v.input.dispose(); } }
export async function imageA(id, nom, t) { // une image de la prise, en pleine définition
  const v = await lecteur(id, nom); if (!v) return null;
  try { const s = await new M.VideoSampleSink(v.video).getSample(Math.max(v.debut, t)); if (!s) return null; const c = new OffscreenCanvas(v.w, v.h); s.draw(c.getContext('2d'), 0, 0, v.w, v.h); s.close(); return { w: v.w, h: v.h, dessiner: (x, ...a) => x.drawImage(c, ...a) }; } finally { v.input.dispose(); }
}
export async function ecrireImage(id, nom, toile) { const n = await studio.ouvrir(id, nom); await studio.ecrire(n, await enJpeg(toile, 0.93)); await studio.fermer(n); }
