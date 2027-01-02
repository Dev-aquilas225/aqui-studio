// Étudier une vidéo qu'on aime : ses coupes, son rythme, ses sons, et des images pour l'IA.
// La vidéo est effacée ensuite. Il reste un relevé, sur cet ordinateur seulement : des nombres, huit petites images et une seconde de chaque son, pour vérifier la copie.
import * as M from './vendor/mediabunny.mjs'; import * as S from './silences.js'; import { ouvrirVideo, lireSon, plancheDe } from './medias.js'; import { ecouterVideo, direSons } from './sons.js'; import { extraitDe, calmeDe, vignettes } from './releve.js';

export async function etudier(adresse, avance = () => {}) {
  const v = await ouvrirVideo(adresse);
  try {
    if (!v.video) throw new Error("Ce fichier n'a pas d'image."); if (!await v.video.canDecode()) throw new Error("Ton ordinateur ne sait pas lire cette vidéo. Essaie un fichier MP4.");
    const total = await v.input.computeDuration(), d = Math.min(total, 60), t0 = await v.video.getFirstTimestamp(), IPS = 8, w = 24, h = Math.max(8, Math.round(w * v.h / v.w)), c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    const ecarts = [], couleurs = []; let av, i = 0; const N = Math.floor((d - 0.1) * IPS);
    for await (const s of new M.VideoSampleSink(v.video).samplesAtTimestamps(Array.from({ length: N }, (_, i) => t0 + i / IPS))) { // petite image, comparée à la précédente
      if (s) { s.draw(x, 0, 0, w, h); s.close(); const p = x.getImageData(0, 0, w, h).data; if (av) { let e = 0; for (let k = 0; k < p.length; k += 4) e += Math.abs(p[k] - av[k]) + Math.abs(p[k + 1] - av[k + 1]) + Math.abs(p[k + 2] - av[k + 2]); ecarts.push([i / IPS, e / (w * h * 3)]); } let g = 0; for (let k = 0; k < p.length; k += 4) g += Math.max(p[k], p[k + 1], p[k + 2]) - Math.min(p[k], p[k + 1], p[k + 2]); couleurs.push(g / (w * h)); av = p; }
      if (++i % 8 === 0) avance(i / N * 0.6);
    }
    const tri = ecarts.map(e => e[1]).sort((a, b) => a - b), med = tri[tri.length >> 1] ?? 0, coupes = []; for (const [t, e] of ecarts) if (e > Math.max(14, med * 4) && t - (coupes.at(-1) ?? -1) > 0.35) coupes.push(+t.toFixed(2));
    const gris = couleurs.filter(g => g < 7).length / Math.max(1, couleurs.length);

    // les sons : montent-ils sur les coupes ? y a-t-il des petits sons secs ?
    let sons = 'pas de son', trouves = { neufs: [], joue: {}, entendus: [] }, entendus = [], fond = null; if (v.audio) {
      const { son } = await lireSon(v, a => avance(0.6 + a * 0.22)), sr = 48000, pas = 480, n = Math.min(Math.floor(son.length / pas), d * 100), bas = new Float32Array(n), hauts = new Float32Array(n); let lb = 0, lh = 0;
      for (let f = 0; f < n; f++) { let eb = 0, eh = 0; for (let k = f * pas; k < (f + 1) * pas; k++) { const s = son[k]; lb += (s - lb) * 0.016; lh += (s - lh) * 0.45; const a = s - lh; eb += lb * lb; eh += a * a; } bas[f] = 10 * Math.log10(eb / pas + 1e-9); hauts[f] = 10 * Math.log10(eh / pas + 1e-9); }
      const moy = (l, a, b) => { let s = 0, k = 0; for (let f = Math.max(0, a); f < Math.min(n, b); f++) { s += l[f]; k++; } return k ? s / k : -90; }, saut = (l, f) => { let m = -90; for (let k = Math.max(0, f - 12); k < Math.min(n, f + 18); k++) m = Math.max(m, l[k]); return m - moy(l, f - 70, f - 20); };
      const part = l => coupes.length ? Math.round(100 * coupes.filter(t => saut(l, Math.round(t * 100)) > 13).length / coupes.length) : 0; let secs = 0, der = -99;
      for (let f = 6; f < n - 6; f++) if (hauts[f] - moy(hauts, f - 5, f - 1) > 16 && hauts[f] - moy(hauts, f + 4, f + 8) > 9 && f - der > 20) { secs++; der = f; }
      const act = S.voixActive(S.energie(son, sr)), parle = act.reduce((s, a) => s + a, 0) / act.length;
      sons = `un son grave monte sur ${part(bas)} % des coupes, un souffle ou un claquement aigu sur ${part(hauts)} % ; ${secs} petits sons secs repérés (dont certains peuvent être la voix) ; du son pendant ${Math.round(parle * 100)} % du temps`;
      trouves = await ecouterVideo(son, coupes, x => avance(0.82 + x * 0.06)).catch(e => { console.error('sons :', e); return trouves; }); sons += direSons(trouves); // sans eux, le style marche quand même
      entendus = (trouves.entendus ?? []).map(e => ({ ...e, extrait: extraitDe(son, e.quand) })); const f = trouves.neufs.find(x => x.type === 'fond'); if (f) fond = { id: f.id, nom: f.nom, recette: f.recette, extrait: calmeDe(son, act) };
    }
    avance(0.88);
    const fins = coupes.length ? coupes.map(t => t + 0.45) : [], choisis = [...Array.from({ length: 10 }, (_, k) => 0.4 + k * (d - 1) / 9), ...(fins.length > 10 ? Array.from({ length: 10 }, (_, k) => fins[Math.floor(k * fins.length / 10)]) : fins)].filter(t => t < d - 0.1).sort((a, b) => a - b).filter((t, k, l) => !k || t - l[k - 1] > 0.15), images = [];
    for (let k = 0; k < choisis.length; k += 10) images.push(await plancheDe(v, choisis.slice(k, k + 10), { cols: 5, large: v.h > v.w ? 260 : 360, entier: true }));
    const moments = Array.from({ length: 8 }, (_, k) => choisis[Math.floor((k + 0.5) * choisis.length / 8)]).filter((t, k, l) => t != null && t !== l[k - 1]);
    const releve = { duree: +total.toFixed(1), etudie: +d.toFixed(1), debout: v.h > v.w, coupes, gris: +gris.toFixed(2), entendus, fond, moments, images: await vignettes(v, moments) }; avance(1);
    return { releve, images, coupes, duree: total, sons: trouves, mesures: `durée ${total.toFixed(0)} s${total > d ? ' (60 premières secondes étudiées)' : ''} ; image ${v.h > v.w ? 'verticale' : 'horizontale'} ; ${coupes.length} coupes, soit une toutes les ${coupes.length ? (d / coupes.length).toFixed(1) : d.toFixed(0)} s ; ${Math.round(gris * 100)} % du temps en noir et blanc ou presque ; ${sons}.` };
  } finally { v.input.dispose(); }
}
