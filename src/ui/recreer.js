// Recréer les effets sonores d'une vidéo : on cherche les sons qui reviennent à l'identique, on les mesure, on les refabrique par calcul.
// Rien de la vidéo n'est gardé : il ne reste que des nombres (hauteurs, durées, niveaux).
import { SR, EFFETS, effet, jouerRecette, nettoyerRecette, parente, LETTRES, FORCE } from './effets.js';

const PAS = 240, IPS = SR / PAS; // une mesure toutes les 5 ms
export const BORDS = Array.from({ length: 27 }, (_, i) => 40 * 2 ** (i / 3)).filter(f => f < 17500), B = BORDS.length - 1; // un tiers d'octave
const AVANT = 220, APRES = 180, T = AVANT + APRES; // de -1,1 s à +0,9 s autour du repère
const dB = x => 10 * Math.log10(x + 1e-10), median = l => { const t = [...l].sort((a, b) => a - b); return t[t.length >> 1] ?? 0; }, part = (l, q) => { const t = [...l].sort((a, b) => a - b); return t[Math.min(t.length - 1, Math.floor(q * t.length))] ?? 0; };

const tables = {};
function fft(re, im) {
  const n = re.length, t = tables[n] ??= { c: Float64Array.from({ length: n / 2 }, (_, i) => Math.cos(2 * Math.PI * i / n)), s: Float64Array.from({ length: n / 2 }, (_, i) => Math.sin(2 * Math.PI * i / n)) };
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  for (let l = 2; l <= n; l <<= 1) for (let i = 0, h = l >> 1, p = n / l; i < n; i += l) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, c = t.c[k * p], s = t.s[k * p], x = re[b] * c + im[b] * s, y = im[b] * c - re[b] * s; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
}
const fen = {}, fenetre = n => fen[n] ??= Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / n));
function spectre(son, centre, n) { const re = new Float64Array(n), im = new Float64Array(n), w = fenetre(n), d = centre - (n >> 1); for (let i = 0; i < n; i++) re[i] = (son[d + i] ?? 0) * w[i]; fft(re, im); const p = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) p[i] = (re[i] ** 2 + im[i] ** 2) / n ** 2 * 16 / 1.5; return p; }

/// L'image du son : une ligne par tiers d'octave, en dB, toutes les 5 ms. Fenêtre longue pour les graves, courte pour les aigus.
export async function imageDuSon(son, souffler = async () => {}) {
  const n = Math.floor(son.length / PAS), m = Array.from({ length: B }, () => new Float32Array(n)), COURT = 512, LONG = 2048;
  const bornes = N => BORDS.map(f => f * N / SR), bc = bornes(COURT), bl = bornes(LONG), somme = (p, a, b) => { let s = 0; for (let i = Math.floor(a); i < b; i++) s += p[i] * (Math.min(b, i + 1) - Math.max(a, i)); return s; };
  for (let f = 0; f < n; f++) {
    const c = f * PAS + (PAS >> 1), pc = spectre(son, c, COURT), pl = f % 2 ? null : spectre(son, c, LONG); // les graves bougent moins vite
    for (let b = 0; b < B; b++) if (BORDS[b] >= 500) m[b][f] = dB(somme(pc, bc[b], bc[b + 1])); else if (pl) { m[b][f] = dB(somme(pl, bl[b], bl[b + 1])); if (f) m[b][f - 1] = (m[b][f] + (m[b][f - 2] ?? m[b][f])) / 2; } else m[b][f] = m[b][f - 1];
    if (f % 400 === 399) await souffler(f / n);
  }
  return m;
}

const morceau = (m, f, n = T) => { const x = new Float32Array(B * n); for (let b = 0; b < B; b++) for (let i = 0; i < n; i++) x[b * n + i] = m[b][f - AVANT + i] ?? -100; return x; };
/// Ce qui dépasse du fond, juste avant : c'est la forme de l'effet
function relief(x, plafond = 40) { const y = new Float32Array(x.length); let e = 0; for (let b = 0; b < B; b++) { const av = x.subarray(b * T, b * T + 24), sol = Math.max(-75, av.reduce((s, v) => s + v, 0) / 24); for (let i = 0; i < T; i++) { const v = Math.min(plafond, Math.max(0, x[b * T + i] - sol - 5)); y[b * T + i] = v; e += v * v; } } return { y, e: Math.sqrt(e) }; }
function ressemble(a, b, lag) { let s = 0; for (let k = 0; k < B; k++) { const o = k * T; for (let i = Math.max(0, -lag); i < Math.min(T, T - lag); i++) s += a.y[o + i] * b.y[o + i + lag]; } return s / (a.e * b.e + 1e-6); }
const accord = (a, b, max = 30) => { let m = [0, 0]; for (let l = -max; l <= max; l += 3) { const s = ressemble(a, b, l); if (s > m[0]) m = [s, l]; } for (const l of [m[1] - 2, m[1] - 1, m[1] + 1, m[1] + 2]) { const s = ressemble(a, b, l); if (s > m[0]) m = [s, l]; } return m; };

// ---- retrouver un son rejoué : le même fichier, posé plusieurs fois, sous une voix et une musique qui changent
const FE = 24000; // on compare à 24 kHz, et les graves à part à 1500 Hz
function reduire(x, k) { const n = Math.floor(x.length / k), y = new Float32Array(n), w = Array.from({ length: 2 * k + 1 }, (_, i) => 1 - Math.abs(i - k) / (k + 1)), t = w.reduce((a, b) => a + b, 0); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < w.length; j++) s += (x[i * k + j - k] ?? 0) * w[j]; y[i] = s / t; } return y; }
/// Un morceau, ses hauteurs mises à égalité : une voix forte n'écrase plus l'effet posé dessous
function empreinte(x, d, long, n, force) { const re = new Float64Array(n), im = new Float64Array(n), bord = Math.round(long * 0.08); for (let i = 0; i < long; i++) re[i] = (x[d + i] ?? 0) * Math.min(1, (i + 1) / bord, (long - i) / bord); fft(re, im); re[0] = im[0] = 0; for (let i = 1; i < n; i++) { const g = (re[i] ** 2 + im[i] ** 2 + 1e-14) ** (-force / 2); re[i] *= g; im[i] *= g; } return { re, im }; }
/// Où deux empreintes se superposent le mieux, et à quel point ce n'est pas un hasard. Deux comparaisons par calcul.
function superposer(a, b, c, max) {
  const n = a.re.length, re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) { const x = b.re[i] * a.re[i] + b.im[i] * a.im[i], y = b.im[i] * a.re[i] - b.re[i] * a.im[i]; let u = 0, v = 0; if (c) { u = c.re[i] * a.re[i] + c.im[i] * a.im[i]; v = c.im[i] * a.re[i] - c.re[i] * a.im[i]; } re[i] = x - v; im[i] = -(y + u); }
  fft(re, im); return [re, im].map((z, k) => { let e = 0, m = 0, l = 0; for (let i = 0; i < n; i++) e += z[i] ** 2; for (let i = -max; i <= max; i++) { const v = k ? -z[(i + n) % n] : z[(i + n) % n]; if (v > m) { m = v; l = i; } } return [m / Math.sqrt(e / n + 1e-20), l]; });
}
/// Les groupes de repères où l'on entend le même son. avant, long, max : en secondes
async function famille(voies, reperes, { avant, long, max, seuil, min }, souffler) {
  const l = reperes.filter(t => t > 0.1 && t + long - avant < voies.duree); if (l.length < min) return []; const n = l.length, S = Array.from({ length: n }, () => new Float32Array(n)), D = Array.from({ length: n }, () => new Float32Array(n));
  for (const { x, sr, force } of [{ x: voies.fin, sr: FE, force: 0.7 }, { x: voies.grave, sr: 1500, force: 0.5 }]) {
    const L = Math.round(long * sr), N = 2 ** Math.ceil(Math.log2(L + max * sr)), M = Math.round(max * sr), e = l.map(t => empreinte(x, Math.round((t - avant) * sr), L, N, force));
    for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j += 2) { const r = superposer(e[i], e[j], e[j + 1], M); for (let k = 0; k < 2 && j + k < n; k++) if (r[k][0] > S[i][j + k]) { S[i][j + k] = S[j + k][i] = r[k][0]; D[i][j + k] = r[k][1] / sr; D[j + k][i] = -r[k][1] / sr; } } if (i % 8 === 7) await souffler?.(); }
  }
  const pris = new Set(), groupes = []; for (;;) { // du plus présent au moins présent ; un repère ne sert qu'une fois
    let mieux; for (let i = 0; i < n; i++) if (!pris.has(i)) { const g = [i]; let note = 0; for (let j = 0; j < n; j++) if (j !== i && !pris.has(j) && S[i][j] > seuil) { g.push(j); note += Math.min(30, S[i][j]); } if (g.length >= min && (!mieux || note > mieux.note)) mieux = { note, g, i }; }
    if (!mieux || groupes.length > 7) break; for (const j of mieux.g) pris.add(j); groupes.push({ note: mieux.note, sur: n, g: mieux.g.map(j => ({ t: l[j] + (j === mieux.i ? 0 : D[mieux.i][j]), repere: l[j] })) });
  }
  return groupes;
}
/// Les répétitions, alignées à l'échantillon près puis superposées : ce qui est commun reste, le reste s'efface
function superposition(son, g) {
  const L = Math.round(T * PAS + 0.05 * SR), D = Math.round(AVANT * PAS), prendre = t => { const o = Math.round(t * SR) - D, x = new Float32Array(L); for (let i = 0; i < L; i++) x[i] = son[o + i] ?? 0; return x; }, a = Math.round((AVANT / IPS - 0.05) * SR), z = Math.min(L - 600, a + Math.round(0.3 * SR));
  let ref = prendre(g[0].t); for (let tour = 0; tour < 2; tour++) { const s = new Float32Array(L); for (const o of g) { let m = -Infinity, md = 0; const x0 = Math.round(o.t * SR) - D; for (let d = -34; d <= 34; d++) { let c = 0, av = 0; for (let i = a; i < z; i++) { const v = son[x0 + d + i] ?? 0, h = v - av; av = v; c += h * (ref[i] - ref[i - 1]); } if (c > m) { m = c; md = d; } } o.t += md / SR; const x = prendre(o.t); for (let i = 0; i < L; i++) s[i] += x[i] / g.length; } ref = s; }
  return nettoyer(g.slice(0, 24).map(o => prendre(o.t)));
}
/// Le son commun, sans la voix : pour chaque hauteur et chaque instant, la valeur sur laquelle les répétitions s'accordent.
/// La voix n'est jamais deux fois la même : elle fait des écarts, et les écarts comptent peu.
export function nettoyer(l) {
  const N = 1024, H = 256, K = l.length, L = l[0].length, w = Float64Array.from({ length: N }, (_, i) => Math.sin(Math.PI * (i + 0.5) / N)), y = new Float32Array(L), F = Math.floor((L - N) / H), re = Array.from({ length: K }, () => new Float64Array(N)), im = Array.from({ length: K }, () => new Float64Array(N)), c = new Float64Array(K);
  for (let f = 0; f <= F; f++) {
    for (let k = 0; k < K; k++) { for (let i = 0; i < N; i++) { re[k][i] = l[k][f * H + i] * w[i]; im[k][i] = 0; } fft(re[k], im[k]); }
    const A = new Float64Array(N), Z = new Float64Array(N);
    for (let i = 1; i < N / 2; i++) {
      let a = 0, z = 0, p = 0; for (let k = 0; k < K; k++) { a += re[k][i] / K; z += im[k][i] / K; p += (re[k][i] ** 2 + im[k][i] ** 2) / K; } let s = 0; const sol = p * 1e-4 + 1e-12;
      for (let t = 0; t < 7; t++) { let x = 0, u = 0; s = 0; for (let k = 0; k < K; k++) { c[k] = 1 / ((re[k][i] - a) ** 2 + (im[k][i] - z) ** 2 + sol); s += c[k]; x += c[k] * re[k][i]; u += c[k] * im[k][i]; } a = x / s; z = u / s; }
      let d = 0; for (let k = 0; k < K; k++) d += (re[k][i] - a) ** 2 + (im[k][i] - z) ** 2 < 0.35 * (a * a + z * z) ? 1 : 0; // combien de répétitions sont vraiment d'accord ?
      const g = d >= Math.max(2, K * 0.34) ? Math.max(0, 1 - 1.5 * K / s / (a * a + z * z + 1e-14) / K) : 0; A[i] = a * g; Z[i] = z * g; A[N - i] = A[i]; Z[N - i] = -Z[i];
    }
    for (let i = 0; i < N; i++) Z[i] = -Z[i]; fft(A, Z); for (let i = 0; i < N; i++) y[f * H + i] += A[i] / N * w[i] / 2; // et retour au son
  }
  return y;
}
/// Une batterie aussi rejoue le même son : mais trop souvent, ou pile en mesure
function musical(g, duree) { const t = g.map(o => o.t).sort((a, b) => a - b); if (t.length / duree > 1) return true; if (t.length < 6) return false; for (let p = 0.28; p < 1.3; p += 0.002) { let c = 0, s = 0; for (const x of t) { c += Math.cos(2 * Math.PI * x / p); s += Math.sin(2 * Math.PI * x / p); } if (Math.hypot(c, s) / t.length > 0.965) return true; } return false; }

/// Ce son tombe-t-il toujours sur la mesure de la musique ? Alors c'est elle
export function enMesure(quand, bpm) { if (!bpm || quand.length < 4) return false; for (let v = bpm - 0.6; v < bpm + 0.6; v += 0.02) { let c = 0, s = 0; for (const t of quand) { c += Math.cos(4 * Math.PI * t * v / 60); s += Math.sin(4 * Math.PI * t * v / 60); } if (Math.hypot(c, s) / quand.length > 0.96) return true; } return false; }

/// Des mesures vers une recette : pour chaque hauteur présente, quand elle arrive, sa force, comment elle s'éteint ; son pur ou souffle
function mesurer(e, moyen, [de, a_]) {
  const total = new Float32Array(T); for (let i = 0; i < T; i++) { let s = 0; for (let b = 0; b < B; b++) s += 10 ** (e[b][i] / 10); total[i] = dB(s); }
  const zone = total.subarray(de, a_), haut = Math.max(...zone), fort = de + zone.indexOf(haut); let a = fort, z = fort; for (let i = fort, v = 0; i > 0 && v < 12; i--) if (total[i] > haut - 30) { a = i; v = 0; } else v++; for (let i = fort, v = 0; i < T && v < 14; i++) if (total[i] > haut - 30) { z = i; v = 0; } else v++;
if (haut < -66 || z - a < 3) return null;
  const pas = Math.max(1, Math.ceil((z - a + 2) / 60)), n = Math.max(4, Math.ceil((z - a + 2) / pas)), duree = n * pas / IPS, lignes = [], cibles = [];
  for (const [b0, b1] of [[0, bandeDe(260)], ...Array.from({ length: Math.ceil((B - bandeDe(260)) / 2) }, (_, i) => [bandeDe(260) + i * 2, Math.min(B, bandeDe(260) + i * 2 + 2)])]) { // les graves ensemble, puis de deux tiers d'octave en deux tiers
    const v = lisser(niveau(e, b0, b1), 1), c = Array.from({ length: n }, (_, i) => { let m = -100; for (let k = 0; k < pas; k++) m = Math.max(m, v[a + i * pas + k] ?? -100); return m - haut; }), top = Math.max(...c); if (top < -30) continue;
    const quand = c.indexOf(top) * pas + a, N = b0 ? 2048 : 4096, raie = f => { const p = spectre(moyen, Math.round(f * PAS + PAS / 2), N), i0 = Math.max(1, Math.round(BORDS[b0] * 0.92 * N / SR)), i1 = Math.round(BORDS[b1] * 1.08 * N / SR); let m = 0, im = i0, s = 0, t = 0; for (let i = i0; i <= i1; i++) { s += p[i]; if (p[i] > m) { m = p[i]; im = i; } } for (let i = Math.max(i0, im - 2); i <= Math.min(i1, im + 2); i++) t += p[i]; const g = dB(p[im - 1] ?? 0), d = dB(p[im + 1] ?? 0), o = dB(p[im]); return { f: (im + Math.max(-0.5, Math.min(0.5, 0.5 * (g - d) / (g - 2 * o + d - 1e-9)))) * SR / N, pur: t / (s + 1e-14), n: i1 - i0 }; };
    const r = raie(quand), pur = !b0 || (r.n > 11 && r.pur > 0.7); // son pur, ou souffle ?
    let f = [Math.sqrt(BORDS[b0] * BORDS[b1])]; if (pur) { let der = r.f; f = Array.from({ length: Math.min(16, n) }, (_, i) => { const k = Math.floor((i + 0.5) * n / Math.min(16, n)); if (c[k] > top - 18) der = raie(a + k * pas).f; return der; }); const p = f.findIndex((_, i) => c[Math.floor((i + 0.5) * n / f.length)] > top - 18); for (let i = 0; i < p; i++) f[i] = f[p]; }
    lignes.push([pur ? 0 : 1, f, c]); cibles.push({ b0, b1, c });
  }
  return lignes.length ? { debut: a, fort, fin: z, pas, n, duree, lignes, cibles } : null;
}
const bandeDe = f => BORDS.findIndex(x => x >= f), niveau = (e, b0, b1) => { const y = new Float32Array(e[0].length); for (let i = 0; i < y.length; i++) { let s = 0; for (let b = b0; b < b1; b++) s += 10 ** (e[b][i] / 10); y[i] = dB(s); } return y; };
const lisser = (l, k) => l.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(l.length - 1, i + k); j++) { s += 10 ** (l[j] / 10); n++; } return dB(s / n); });

const cale = x => { const l = new Float32Array(Math.max(x.length, 0) + SR * 1.2); l.set(x.subarray(0, Math.min(x.length, l.length - SR * 0.4)), Math.round(AVANT / IPS * SR)); return l; };
/// La forme d'un son seul, pour comparer deux effets
export async function forme(x) { const m = await imageDuSon(cale(x)), e = relief(morceau(m, AVANT), 60); return { ...e, m }; }
export const proche = (a, b) => accord(a, b, 20)[0];

/// On écoute sa copie et on corrige, hauteur par hauteur et pas par pas, jusqu'à retrouver ce qui a été mesuré
async function ajuster(x) {
  const lettre = v => LETTRES[v < -34 * FORCE ? 0 : Math.max(0, Math.min(35, Math.round(v / FORCE) + 35))], v = x.lignes.map(l => [...l[2]]), ecrire = () => { const h = Math.max(...v.flat()); return nettoyerRecette({ duree: x.duree, crete: 0.6, avance: 0, lignes: x.lignes.map((l, i) => [l[0], l[1], v[i].map(y => lettre(y - h)).join('')]) }); };
  let mieux, note = Infinity; for (let tour = 0; tour < 7; tour++) {
    const r = ecrire(); if (!r) return mieux; const m = await imageDuSon(cale(jouerRecette(r))), eu = x.cibles.map(c => { const y = lisser(niveau(m, c.b0, c.b1), 1); return c.c.map((_, i) => { let h = -100; for (let k = 0; k < x.pas; k++) h = Math.max(h, y[AVANT + i * x.pas + k] ?? -100); return h; }); }), poids = [];
    let s = 0, k = 0; x.cibles.forEach((c, i) => c.c.forEach((y, j) => { if (y > -24) { const p = 10 ** (y / 20); s += (eu[i][j] - y) * p; k += p; } })); const decale = s / (k + 1e-9); let e = 0, w = 0;
    x.cibles.forEach((c, i) => c.c.forEach((y, j) => { const d = y - (eu[i][j] - decale), p = 10 ** (Math.max(y, -40) / 40); if (y > -40 || d < 0) { e += Math.min(20, Math.abs(d)) * p; w += p; } v[i][j] = y < -45 ? -99 : Math.max(-70, v[i][j] + Math.max(-12, Math.min(12, d)) * 0.7); }));
    if (e / w < note) { note = e / w; mieux = r; }
  }
  return mieux;
}

let connus; const formesConnues = async () => connus ??= await Promise.all(Object.keys(EFFETS).map(async k => [k, await forme(effet(k))]));

const contraste = l => { const h = Math.max(...l), y = new Float32Array(l.length); let e = 0; for (let i = 0; i < l.length; i++) { const v = Math.max(0, l[i] - h + 40); y[i] = v; e += v * v; } return { y, e: Math.sqrt(e) }; }, brut = (m, d = 0) => { const x = new Float32Array(B * T); for (let b = 0; b < B; b++) for (let i = 0; i < T; i++) x[b * T + i] = m[b][i + d] ?? -100; return x; };
/// Les effets d'une vidéo. coupes : là où l'image change. Rend au plus un son de coupe et un son de texte.
export async function recreer(son, coupes, souffler) {
  const m = await imageDuSon(son, souffler), n = m[0].length, res = [], hautes = BORDS.slice(0, B).map((f, b) => f > 1800 ? b : -1).filter(b => b >= 0), aigu = new Float32Array(n); for (let f = 0; f < n; f++) { let s = 0; for (const b of hautes) s += m[b][f]; aigu[f] = s / hautes.length; }
  const fin = reduire(son, SR / FE), voies = { fin, grave: reduire(fin, FE / 1500), duree: son.length / SR };
  const MEME = 0.7, meme = (a, b) => parente(a.recette, b.recette) >= MEME, autres = []; // au-dessus, deux groupes sont un seul et même son ; en dessous, c'est presque toujours la voix
  const copier = async (ou, g) => { const sup = superposition(son, g), e = await imageDuSon(sup), x = mesurer(e, sup, ou === 'coupe' ? [20, AVANT + 120] : [AVANT - 24, AVANT + 100]), recette = x && await ajuster(x); return recette && { e, x, recette, quand: g.map(o => o.t + (x.debut - AVANT) / IPS) }; };
  const essayer = async (ou, reperes, o, deja) => {
    const l = await famille(voies, reperes, o, souffler); let fam, lu; for (const f of l.slice(0, 6)) { const k = await copier(ou, f.g); if (!k) { if (!fam && !lu) lu = f; continue; } if (fam || lu || (ou !== 'coupe' && musical(f.g, voies.duree)) || (deja && meme(k, deja))) autres.push(k); else { fam = f; lu = k; } }
    if (!fam) return null; const { e, x, recette: r } = lu, force = l => LETTRES.indexOf([...l[2]].sort().at(-1)) - 20, grave = Math.max(0, ...r.lignes.filter(l => l[1][0] < 300).map(force)) / Math.max(1, ...r.lignes.map(force)), decale = (x.debut - AVANT) / IPS, avance = ou === 'coupe' ? median(fam.g.map(o => o.repere - o.t)) - decale - 0.0625 : (x.fort - x.debut) / IPS; // l'image est regardée 8 fois par seconde : la coupe est un peu avant
    const fini = nettoyerRecette({ ...r, crete: 0.42 + 0.4 * grave, avance: Math.max(0, avance) }), f = await forme(jouerRecette(fini)), V = contraste(brut(e, x.debut - AVANT)), fidele = accord(V, contraste(brut(f.m)), 24)[0]; // la copie ressemble-t-elle à ce qu'on a entendu ?
    let pareil = null, mp = 0; for (const [k, g] of await formesConnues()) { const s = accord(V, contraste(brut(g.m)), 24)[0]; if (s > mp) { mp = s; pareil = k; } }
    return { ou, fois: fam.g.length, sur: fam.sur, quand: fam.g.map(o => +(o.t + decale).toFixed(2)), fidele: +fidele.toFixed(3), pareil, mp: +mp.toFixed(3), recette: fini };
  };
  const c = await essayer('coupe', coupes.slice(0, 45), { avant: 1, long: 1.7, max: 0.16, seuil: 8, min: Math.max(3, Math.ceil(Math.min(45, coupes.length) * 0.2)) }); if (c) res.push(c);
  // les petits sons secs : une montée franche dans les aigus, loin des sons de coupe déjà trouvés
  const pics = []; for (let f = 20; f < n - 60; f++) { let av = 0; for (let i = f - 14; i < f - 3; i++) av += aigu[i]; av /= 11; const s = aigu[f] - av; if (s > 8 && aigu[f] >= aigu[f - 1] && aigu[f] >= aigu[f + 1]) { const t = f / IPS; if (pics.length && t - pics.at(-1).t < 0.09) { if (s > pics.at(-1).s) pics[pics.length - 1] = { t, s }; } else pics.push({ t, s }); } }
  const libres = pics.filter(p => !c?.quand.some(q => p.t > q - 0.05 && p.t < q + 0.45)).sort((a, b) => b.s - a.s).slice(0, 130).map(p => p.t).sort((a, b) => a - b);
  const x = await essayer('texte', libres, { avant: 0.05, long: 0.3, max: 0.03, seuil: 8, min: 3 }, c); if (x) res.push(x);
  for (const r of res) r.quand = [...r.quand, ...autres.filter(k => res.find(o => meme(k, o)) === r).flatMap(k => k.quand)].map(t => +Math.max(0, t).toFixed(2)).sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > 0.2); // toutes les fois où on l'entend
  return { effets: res, image: m, pics: pics.length };
}

/// Les sons forts joués une seule fois : le gros boum d'un titre, une montée. On les cherche dans ce qui reste une fois la voix enlevée.
/// Un petit son joué une fois sous la voix ne se distingue pas d'un bruit : mieux vaut ne rien dire que d'inventer.
export async function isoler(son, voix, deja = [], souffler) {
  const x = new Float32Array(son.length); let v = 0; for (let i = 0; i < son.length; i++) { x[i] = son[i] - (voix[i] ?? 0); v += son[i] ** 2; } v = dB(v / son.length); if (v < -70) return [];
  const m = await imageDuSon(x, souffler), n = m[0].length, reste = new Float32Array(n), tout = new Float32Array(n), pics = [], sol = v - 42; for (let f = 0; f < n; f++) for (let i = f * PAS; i < (f + 1) * PAS; i++) { reste[f] += x[i] ** 2 / PAS; tout[f] += son[i] ** 2 / PAS; }
  for (let f = 8; f < n - 60; f++) { // ce qui monte d'un coup, dans plusieurs hauteurs à la fois
    let e = 0; for (let b = 0; b < B; b++) { let av = -200, ap = 0; for (let i = Math.max(0, f - 80); i < f - 10; i++) av = Math.max(av, m[b][i]); for (let i = f; i < f + 24; i++) ap += m[b][i] / 24; e += Math.min(24, Math.max(0, ap - Math.max(av, sol))); } e /= B; if (e < 2.5) continue;
    let r = 0, t = 0; for (let i = f; i < f + 40; i++) { r += reste[i] / 40; t += tout[i] / 40; } if (dB(r) < v - 3 || r < t * 0.45) continue; // aussi fort que la voix, et pas la voix
    const d = pics.at(-1); if (d && f - d.f < 120) { if (e > d.e) Object.assign(d, { f, e }); } else pics.push({ f, e });
  }
  const l = []; for (const p of pics.filter(p => !deja.some(t => Math.abs(t - p.f / IPS) < 0.45)).sort((a, b) => b.e - a.e).slice(0, 4)) {
    const L = Math.round(T * PAS + 0.05 * SR), o = p.f * PAS - AVANT * PAS, y = new Float32Array(L); for (let i = 0; i < L; i++) y[i] = x[o + i] ?? 0; const e = await imageDuSon(y); for (let b = 0; b < B; b++) { const av = [...e[b].subarray(AVANT - 120, AVANT - 20)].sort((a, c) => a - c)[50]; for (let i = 0; i < e[b].length; i++) if (e[b][i] < av + 4) e[b][i] = -100; } // la musique d'avant ne fait pas partie du son
    const g = mesurer(e, y, [AVANT - 24, AVANT + 120]), r = g && await ajuster(g); if (!r) continue; const force = k => LETTRES.indexOf([...k[2]].sort().at(-1)) - 20, grave = Math.max(0, ...r.lignes.filter(k => k[1][0] < 300).map(force)) / Math.max(1, ...r.lignes.map(force)), fini = nettoyerRecette({ ...r, crete: 0.42 + 0.4 * grave, avance: Math.max(0, (g.fort - g.debut) / IPS) }), f = await forme(jouerRecette(fini)), V = contraste(brut(e, g.debut - AVANT));
    let pareil = null, mp = 0; for (const [k, c] of await formesConnues()) { const s = accord(V, contraste(brut(c.m)), 24)[0]; if (s > mp) { mp = s; pareil = k; } } l.push({ fois: 1, sur: 1, quand: [+((p.f + g.debut - AVANT) / IPS).toFixed(2)], fidele: +accord(V, contraste(brut(f.m)), 24)[0].toFixed(3), pareil, mp: +mp.toFixed(3), recette: fini });
  }
  return l.sort((a, b) => a.quand[0] - b.quand[0]).map((e, i) => ({ ...e, ou: i === 0 && e.quand[0] < 8 ? 'titre' : 'moment' })); // tôt : c'est l'ouverture
}
