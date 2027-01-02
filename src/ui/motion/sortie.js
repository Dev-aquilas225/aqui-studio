// Une vidéo animée, du son au fichier : la voix et les effets posés à leur place, la musique dessous, puis chaque image dessinée et rangée.
import * as M from '../vendor/mediabunny.mjs'; import * as S from '../silences.js';
import { SR, IPS, Arret, mixer, lireMusique, lireVoix, versFichier, ecritAac, ecrireImage, url } from '../medias.js';
import { composer, dessiner, preparer, nettoyer, DECORS } from './film.js'; import { cadrer } from './libre.js';
export { IPS };

const lues = new Map(); // les voix déjà lues : { son, act }
export async function lireBout(id, nom) { const k = id + '/' + nom; if (!lues.has(k)) lues.set(k, lireVoix(id, nom).then(({ son }) => ({ son, act: S.voixActive(S.energie(son, SR)) })).catch(e => { lues.delete(k); throw e; })); return lues.get(k); }
export const oublierVoix = () => lues.clear();
/// Un style dessiné par l'IA rend ses images depuis son enclos : à l'export, on attend la bonne
export const pret = async (film, t, ech) => { if (film.libre) { film.exact = true; await cadrer(film, t, ech); } };

/// Le projet devient un film prêt à dessiner. images : ses photos et son logo, déjà lus
export function filmDe(m, images = {}, exact) {
  const scenario = nettoyer(m.scenario, { style: m.style, propre: m.propre }); scenario.style = m.style; // une scène vide attend d'être remplie : le film passe à la suivante
  const gardees = m.scenario.scenes.map((s, i) => ({ s, i })).filter(({ s }) => nettoyer({ scenes: [s] }, { propre: m.propre }).scenes.length), voix = gardees.some(({ s }) => s.voix) ? { scenes: gardees.map(({ s }) => s.voix ? { d: s.voix.d + 0.15, mots: s.voix.mots } : null) } : undefined;
  const f = composer(scenario, { format: m.format, marque: { nom: m.marque?.nom, lien: m.marque?.lien, logo: m.marque?.logo }, couleur: m.couleur, propre: m.propre, legendes: m.legendes, effets: m.effets !== false, voix, images: { ...DECORS, ...images }, exact }); f.rangs = gardees.map(({ i }) => i); f.bouts = gardees.map(({ s }) => s.voix ?? null); return f;
}
/// Là où personne ne parle, la musique remonte doucement, puis elle se remet dessous
function respirer(z, film, n) {
  const F = 0.35 * SR, L = z.g.length, niveau = new Float32Array(n), g = new Float32Array(n), d = new Float32Array(n); for (const [i, x] of film.scenes.entries()) niveau.fill(film.bouts[i] ? 1 : 2.5, Math.round(x.a * SR), Math.round((x.a + x.d) * SR)); let k = niveau[0], e0 = 0, e1 = 0;
  for (let i = 0; i < n; i++) { const vers = Math.min(niveau[i], niveau[Math.min(n - 1, i + F | 0)]) || 1; k += Math.max(-1.5 / F, Math.min(1.5 / F, vers - k)); g[i] = z.g[i % L] * k; d[i] = z.d[i % L] * k; e0 += z.g[i % L] ** 2; e1 += g[i] ** 2; } return { g, d, sous: z.sous - 10 * Math.log10((e1 + 1e-9) / (e0 + 1e-9)) };
}
/// Toute la bande-son : [gauche, droite]
export async function bandeSon(id, m, film) {
  const n = Math.ceil(film.duree * SR), son = new Float32Array(n), act = new Uint8Array(Math.ceil(film.duree / S.PAS) + 1); let parle = false;
  for (const [i, b] of film.bouts.entries()) if (b) { const v = await lireBout(id, b.nom), de = Math.round(b.a * SR), o = Math.round(film.scenes[i].a * SR), l = Math.min(Math.round(b.d * SR), v.son.length - de, n - o), F = 0.008 * SR; for (let k = 0; k < l; k++) son[o + k] = v.son[de + k] * Math.min(1, k / F, (l - k) / F); for (let k = 0; k < b.d / S.PAS; k++) if (v.act[Math.round(b.a / S.PAS) + k]) { act[Math.round(film.scenes[i].a / S.PAS) + k] = 1; parle = true; } }
  const sous = m.musique?.sous ?? (parle ? 18 : 1); let zik = m.musique ? { ...await lireMusique(id, m.musique), sous } : null; if (zik && parle && film.bouts.some(b => !b)) zik = respirer(zik, film, n); const force = (m.volume ?? 0.7) * (film.st.force ?? 1) * 2.4; // sans voix, la musique passe devant
  return mixer(son, [[0, film.duree]], act, zik, film.sons.map(s => ({ t: s.t, nom: s.nom, vol: s.gain * force, ton: s.ton })));
}
/// Écrit la vidéo finie dans le dossier du projet
export async function sortirFilm({ id, m, images, avance, arret, nom = 'final.mp4' }) {
  await preparer(); const film = filmDe(m, images); if (!film.scenes.length || film.duree < 0.5) throw new Error('Il manque une scène à cette vidéo.'); const [L, R] = await bandeSon(id, m, film), N = Math.round(film.duree * IPS); let f, out, fini;
  try {
    f = await versFichier(id, 'prise-' + nom); out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: f.cible }); const toile = new OffscreenCanvas(film.W, film.H), ctx = toile.getContext('2d', { alpha: false }), aac = await ecritAac({ numberOfChannels: 2, sampleRate: SR, bitrate: 192000 });
    const vs = new M.CanvasSource(toile, { codec: 'avc', bitrate: 12e6, keyFrameInterval: 2, latencyMode: 'quality' }), as = new M.AudioSampleSource({ codec: aac ? 'aac' : 'opus', bitrate: 192000 }); out.addVideoTrack(vs, { frameRate: IPS }); out.addAudioTrack(as); await out.start(); let pa = 0;
    for (let i = 0; i < N; i++) {
      if (arret?.aborted) throw new Arret(); await pret(film, i / IPS); dessiner(ctx, film, i / IPS); const fa = i === N - 1 ? L.length : Math.min(L.length, Math.round((i + 1) / IPS * SR)); // le son avance avec l'image
      if (fa > pa && (i % 15 === 14 || i === N - 1)) { const d = new Float32Array((fa - pa) * 2); d.set(L.subarray(pa, fa)); d.set(R.subarray(pa, fa), fa - pa); const a = new M.AudioSample({ data: d, format: 'f32-planar', numberOfChannels: 2, sampleRate: SR, timestamp: pa / SR }); await as.add(a); a.close(); pa = fa; }
      await vs.add(i / IPS, 1 / IPS); if (i % 6 === 0) { avance?.(i / N); if (i % 30 === 0) await new Promise(r => setTimeout(r)); }
    }
    await out.finalize(); fini = true; avance?.(1); return { nom, duree: N / IPS };
  } finally { if (!fini && out && out.state !== 'pending') await out.cancel().catch(() => {}); await f?.fermer?.(); if (f) await (fini ? studio.valider(id, nom) : studio.effacer(id, 'prise-' + nom)); }
}
/// Quelques secondes d'un style, en léger, pour le montrer aux autres. Sa musique est toujours celle que l'app compose, jamais un fichier de la personne
export async function extraitMotion(c, { de = 0, long = 8 } = {}) {
  await preparer(); const { exemple, sonDe } = await import('./choix.js'), film = exemple(c, 'v'), ech = 0.45, W = 2 * Math.round(film.W * ech / 2), H = 2 * Math.round(film.H * ech / 2), N = Math.round(Math.min(long, film.duree - de) * IPS), n = Math.round(N / IPS * SR), a = Math.round(de * SR), F = 0.25 * SR, voies = (await sonDe(c, film, { sien: false })).map(x => { const y = new Float32Array(n); y.set(x.subarray(a, a + n)); for (let i = 0; i < F; i++) y[n - 1 - i] *= i / F; return y; }); let out, fini, pa = 0;
  try {
    const cible = new M.BufferTarget(), toile = new OffscreenCanvas(W, H), ctx = toile.getContext('2d', { alpha: false }), aac = await ecritAac({ numberOfChannels: 2, sampleRate: SR, bitrate: 192000 }); out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: cible });
    const vs = new M.CanvasSource(toile, { codec: 'avc', bitrate: 1.6e6, keyFrameInterval: 2, latencyMode: 'quality' }), as = new M.AudioSampleSource({ codec: aac ? 'aac' : 'opus', bitrate: 96000 }); ctx.scale(W / film.W, H / film.H); out.addVideoTrack(vs, { frameRate: IPS }); out.addAudioTrack(as); await out.start();
    for (let i = 0; i < N; i++) { await pret(film, de + i / IPS, ech); dessiner(ctx, film, de + i / IPS); const fa = i === N - 1 ? n : Math.round((i + 1) / IPS * SR); if (i % 15 === 14 || i === N - 1) { const d = new Float32Array((fa - pa) * 2); d.set(voies[0].subarray(pa, fa)); d.set(voies[1].subarray(pa, fa), fa - pa); const s = new M.AudioSample({ data: d, format: 'f32-planar', numberOfChannels: 2, sampleRate: SR, timestamp: pa / SR }); await as.add(s); s.close(); pa = fa; } await vs.add(i / IPS, 1 / IPS); }
    await out.finalize(); fini = true; return new Uint8Array(cible.buffer);
  } finally { if (!fini && out && out.state !== 'pending') await out.cancel().catch(() => {}); }
}
/// L'image qui représente la vidéo : la fin de sa première scène, quand tout est en place
export async function vignette(id, m, images) { await preparer(); const f = filmDe(m, images); if (!f.scenes.length) return; const c = new OffscreenCanvas(f.W, f.H), x = f.scenes[0]; await pret(f, x.a + x.d * 0.8); dessiner(c.getContext('2d', { alpha: false }), f, x.a + x.d * 0.8); await ecrireImage(id, 'miniature.jpg', c); }
