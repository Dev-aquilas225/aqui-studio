// Le relevé d'une vidéo copiée : ce qui permet de vérifier la copie une fois la vidéo effacée. Il reste sur cet ordinateur, il ne part jamais avec le style.
import { SCENES_MAX } from './motion/libres.js'; import * as M from './vendor/mediabunny.mjs'; import { SR } from './effets.js'; import { nettoyerFond, nommerFond } from './fond.js';
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const force = (x, a, b) => { let s = 0; a = Math.max(0, Math.round(a * SR)); b = Math.min(x.length, Math.round(b * SR)); for (let i = a; i < b; i++) s += x[i] * x[i]; return b > a ? Math.sqrt(s / (b - a)) : 1; };
/// Un petit WAV mono : un échantillon sur k, au même volume que les autres
function wav(x, de, long, k) {
  const a = Math.round(Math.max(0, de) * SR), n = Math.max(0, Math.floor(Math.min(long * SR, x.length - a) / k)), y = new Float32Array(n), b = new DataView(new ArrayBuffer(44 + n * 2)), mot = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), bord = Math.min(n >> 1, Math.round(0.02 * SR / k)); let m = 1e-4;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += x[a + i * k + j]; y[i] = s / k * Math.min(1, i / bord, (n - 1 - i) / bord); m = Math.max(m, Math.abs(y[i])); }
  mot(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); mot(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, SR / k, true); b.setUint32(28, SR / k * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); mot(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, y[i] / m * 24000, true); return b64(new Uint8Array(b.buffer));
}
/// La fois où le son s'entend le mieux : celle où il y a le moins de voix juste avant
export const extraitDe = (son, quand) => { const l = quand.filter(t => t < son.length / SR - 0.5); if (!l.length) return ''; const t = l.map(t => [force(son, t - 0.4, t - 0.04), t]).sort((a, b) => a[0] - b[0])[0][1]; return wav(son, t - 0.3, 1.3, 2); };
/// Cinq secondes de musique, là où il parle le moins
export function calmeDe(son, act) { const d = son.length / SR, L = 5; if (d < L) return wav(son, 0, d, 3); let m = Infinity, de = 0; for (let t = 0; t + L <= d; t++) { let s = 0; for (let i = Math.floor(t / d * act.length); i < (t + L) / d * act.length; i++) s += act[i] ?? 0; if (s < m) { m = s; de = t; } } return wav(son, de, L, 3); }
export async function vignettes(v, temps) {
  const w = v.h > v.w ? 250 : 400, h = Math.round(w * v.h / v.w), c = new OffscreenCanvas(w, h), x = c.getContext('2d'), t0 = await v.video.getFirstTimestamp(), l = [];
  for await (const s of new M.VideoSampleSink(v.video).samplesAtTimestamps(temps.map(t => t0 + t))) if (s) { s.draw(x, 0, 0, w, h); s.close(); l.push(b64(new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.72 })).arrayBuffer()))); } return l;
}

const nb = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a, liste = (l, n) => Array.isArray(l) ? l.slice(0, n) : [], code = (s, n) => typeof s === 'string' && s.length < n && /^[A-Za-z0-9+/]*=*$/.test(s) ? s : '', txt = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
/// Un relevé relu du disque : chaque valeur est vérifiée, comme pour un style
export function nettoyerReleve(r) {
  if (!r || typeof r !== 'object' || !(r.etudie > 0)) return null; const d = nb(r.etudie, 0.1, 60), temps = (l, n) => liste(l, n).filter(t => Number.isFinite(t) && t >= 0 && t <= d), f = r.fond && nettoyerFond(r.fond.recette);
  return { duree: nb(r.duree, 0.1, 1e5), etudie: d, debout: r.debout !== false, gris: nb(r.gris, 0, 1), coupes: temps(r.coupes, 400), images: liste(r.images, 8).map(x => code(x, 2e5)).filter(Boolean), moments: temps(r.moments, 8), fond: f ? { id: txt(r.fond.id, 60), nom: nommerFond(f), recette: f, extrait: code(r.fond.extrait, 6e5) } : null,
    entendus: liste(r.entendus, 4).filter(e => ['coupe', 'texte', 'titre', 'moment'].includes(e?.ou) && ['refait', 'connu', 'proche', 'perdu'].includes(e.etat)).map(e => ({ ou: e.ou, etat: e.etat, id: e.etat !== 'perdu' ? txt(e.id, 60) : null, fidele: nb(e.fidele, 0, 1), quand: temps(e.quand, 200), extrait: code(e.extrait, 3e5) })),
    vus: liste(r.vus, 14).map(x => ({ reglage: txt(x?.reglage, 20), vu: txt(x?.vu, 90), note: ['pareil', 'proche', 'absent'].includes(x?.note) ? x.note : 'proche', ...txt(x?.quoi, 24) ? { quoi: txt(x.quoi, 24), fait: txt(x?.fait, 90) } : {} })).filter(x => x.vu), manque: txt(r.manque, 260), ...Array.isArray(r.temoin) && r.temoin.length ? { temoin: r.temoin.filter(x => x && typeof x === 'object').slice(0, SCENES_MAX) } : {}, ...Number.isFinite(r.note) ? { note: nb(r.note, 0, 10) } : {}, depart: r.depart && typeof r.depart === 'object' ? r.depart : {} };
}
