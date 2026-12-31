// Enlever les bruits de fond, sur l'ordinateur : DeepFilterNet3 (Hendrik Schröter), refait ici autour de ses trois réseaux.
// La voix est découpée en images de 10 ms. Le réseau dit, pour chacune, ce qui est la voix et ce qui ne l'est pas.
const N = 960, PAS = 480, F = 481, BANDES = 32, FINES = 96, ORDRE = 5, AVANT = 2, ALPHA = 0.99;
export const CADENCE = 48000;

// ---- transformée de Fourier de 960 points (4 × 4 × 4 × 3 × 5)
const RADIX = [4, 4, 4, 3, 5], CO = new Float64Array(N), SI = new Float64Array(N); for (let i = 0; i < N; i++) { CO[i] = Math.cos(2 * Math.PI * i / N); SI[i] = Math.sin(2 * Math.PI * i / N); }
const ORDRES = (() => { const o = new Uint16Array(N); let k = 0; (function aller(de, saut, r) { if (r === RADIX.length) { o[k++] = de; return; } for (let i = 0; i < RADIX[r]; i++) aller(de + i * saut, saut * RADIX[r], r + 1); })(0, 1, 0); return o; })();
/// Sur place dans re et im. sens : -1 pour analyser, 1 pour revenir au son (sans diviser par N)
export function fourier(xr, xi, re, im, sens) {
  for (let i = 0; i < N; i++) { re[i] = xr[ORDRES[i]]; im[i] = xi[ORDRES[i]]; }
  const ar = new Float64Array(5), ai = new Float64Array(5);
  for (let r = RADIX.length - 1, m = 1; r >= 0; r--) {
    const p = RADIX[r], M = m * p, tour = N / M, q = N / p;
    for (let k = 0; k < m; k++) for (let b = k; b < N; b += M) {
      for (let j = 0; j < p; j++) { const i = b + j * m, w = j * k * tour, c = CO[w], s = sens * SI[w]; ar[j] = re[i] * c - im[i] * s; ai[j] = re[i] * s + im[i] * c; }
      for (let l = 0; l < p; l++) { let sr = ar[0], si = ai[0]; for (let j = 1; j < p; j++) { const w = j * l % p * q, c = CO[w], s = sens * SI[w]; sr += ar[j] * c - ai[j] * s; si += ar[j] * s + ai[j] * c; } re[b + l * m] = sr; im[b + l * m] = si; }
    }
    m = M;
  }
}

const FENETRE = Float64Array.from({ length: N }, (_, i) => Math.sin(Math.PI / 2 * Math.sin(Math.PI * (i + 0.5) / N) ** 2));
/// Largeur de chaque bande, serrée dans les graves comme l'oreille
export const LARGEURS = (() => {
  const erb = f => 9.265 * Math.log1p(f / (24.7 * 9.265)), hz = e => 24.7 * 9.265 * (Math.exp(e / 9.265) - 1), l = [], pas = erb(CADENCE / 2) / BANDES; let avant = 0, trop = 0;
  for (let i = 1; i <= BANDES; i++) { const fb = Math.round(hz(i * pas) / (CADENCE / N)); let n = fb - avant - trop; if (n < 2) { trop = 2 - n; n = 2; } else trop = 0; l.push(n); avant = fb; }
  l[BANDES - 1] += 1; l[BANDES - 1] -= l.reduce((a, b) => a + b, 0) - F; return l;
})();

/// son : une seule piste à 48 kHz. reseaux : { enc, erb, df }, des sessions ONNX. garde : la part du bruit qu'on laisse (0 = rien)
export async function nettoyerVoix(son, { ort, reseaux, avance, garde = 0.02, bloc = 2000, elan = 200, arret }) {
  const T = Math.ceil(son.length / PAS) + 1, sortie = new Float32Array(T * PAS + N), T32 = (d, dims) => new ort.Tensor('float32', d, dims);
  const mERB = Float64Array.from({ length: BANDES }, (_, i) => -60 - 30 * i / (BANDES - 1)), mFin = Float64Array.from({ length: FINES }, (_, i) => 0.001 + (0.0001 - 0.001) * i / (FINES - 1));
  const xr = new Float64Array(N), xi = new Float64Array(N), re = new Float64Array(N), im = new Float64Array(N);
  let sR = new Float32Array(0), sI = sR, tE = sR, tC = sR, d0 = 0, d1 = 0; // les images déjà analysées, de d0 à d1
  const analyser = jusque => { // la moyenne qui glisse ne repart jamais de zéro : on avance toujours dans l'ordre
    const n = jusque - d1; if (n <= 0) return; const agrandir = (x, l) => { const y = new Float32Array((jusque - d0) * l); y.set(x); return y; }; sR = agrandir(sR, F); sI = agrandir(sI, F); tE = agrandir(tE, BANDES); tC = agrandir(tC, 2 * FINES);
    for (let t = d1; t < jusque; t += 2) { // deux images d'un coup : l'une dans la partie réelle, l'autre dans l'imaginaire
      const a = (t - 1) * PAS; for (let i = 0; i < N; i++) { const w = FENETRE[i] / N; xr[i] = (son[a + i] ?? 0) * w; xi[i] = (son[a + PAS + i] ?? 0) * w; } fourier(xr, xi, re, im, -1);
      for (let u = 0; u < 2 && t + u < jusque; u++) {
        const o = (t + u - d0) * F; for (let k = 0; k < F; k++) { const j = (N - k) % N; if (u) { sR[o + k] = (im[k] + im[j]) / 2; sI[o + k] = (re[j] - re[k]) / 2; } else { sR[o + k] = (re[k] + re[j]) / 2; sI[o + k] = (im[k] - im[j]) / 2; } }
        for (let b = 0, k = o, e = (t + u - d0) * BANDES; b < BANDES; b++) { let s = 0; for (let j = 0; j < LARGEURS[b]; j++, k++) s += sR[k] * sR[k] + sI[k] * sI[k]; const x = 10 * Math.log10(s / LARGEURS[b] + 1e-10); mERB[b] = x * (1 - ALPHA) + mERB[b] * ALPHA; tE[e + b] = (x - mERB[b]) / 40; }
        for (let k = 0, c = (t + u - d0) * 2 * FINES; k < FINES; k++) { const r = sR[o + k], i = sI[o + k]; mFin[k] = Math.max(1e-10, Math.hypot(r, i) * (1 - ALPHA) + mFin[k] * ALPHA); const g = 1 / Math.sqrt(mFin[k]); tC[c + k] = r * g; tC[c + FINES + k] = i * g; }
      }
    } d1 = jusque;
  };
  for (let t0 = 0; t0 < T; t0 += bloc) {
    if (arret?.aborted) throw Object.assign(new Error('Arrêté.'), { arret: true });
    const t1 = Math.min(T, t0 + bloc), a = Math.max(0, t0 - elan), n = t1 - a, garder = Math.max(0, a - AVANT); analyser(Math.min(T, t1 + AVANT) + (Math.min(T, t1 + AVANT) - d1) % 2);
    if (garder > d0) { const c = garder - d0; sR = sR.slice(c * F); sI = sI.slice(c * F); tE = tE.slice(c * BANDES); tC = tC.slice(c * 2 * FINES); d0 = garder; }
    const fe = new Float32Array(n * BANDES), fc = new Float32Array(2 * n * FINES); // le réseau regarde 20 ms plus loin
    for (let i = 0; i < n; i++) { const t = a + i + AVANT; if (t >= d1) break; const j = t - d0; fe.set(tE.subarray(j * BANDES, (j + 1) * BANDES), i * BANDES); fc.set(tC.subarray(j * 2 * FINES, (j * 2 + 1) * FINES), i * FINES); fc.set(tC.subarray((j * 2 + 1) * FINES, (j + 1) * 2 * FINES), (n + i) * FINES); }
    const e = await reseaux.enc.run({ feat_erb: T32(fe, [1, 1, n, BANDES]), feat_spec: T32(fc, [1, 2, n, FINES]) });
    const { m } = await reseaux.erb.run({ emb: e.emb, e3: e.e3, e2: e.e2, e1: e.e1, e0: e.e0 }), { coefs } = await reseaux.df.run({ emb: e.emb, c0: e.c0 }), G = m.data, C = coefs.data;
    const y = [new Float64Array(F), new Float64Array(F), new Float64Array(F), new Float64Array(F)];
    for (let t = t0; t < t1; t += 2) {
      for (let u = 0; u < 2; u++) {
        const Y = y[2 * u], Z = y[2 * u + 1]; if (t + u >= t1) { Y.fill(0); Z.fill(0); continue; } const i = t + u - a, o = (t + u - d0) * F;
        for (let b = 0, k = 0; b < BANDES; b++) { const g = G[i * BANDES + b]; for (let j = 0; j < LARGEURS[b]; j++, k++) { Y[k] = sR[o + k] * g; Z[k] = sI[o + k] * g; } }
        for (let k = 0; k < FINES; k++) { let r = 0, s = 0; for (let j = 0; j < ORDRE; j++) { const v = t + u - AVANT + j; if (v < d0 || v >= d1) continue; const w = (v - d0) * F + k, c = (i * FINES + k) * 2 * ORDRE + 2 * j, p = C[c], q = C[c + 1]; r += sR[w] * p - sI[w] * q; s += sR[w] * q + sI[w] * p; } Y[k] = r; Z[k] = s; }
        for (let k = 0; k < F; k++) { Y[k] = Y[k] * (1 - garde) + sR[o + k] * garde; Z[k] = Z[k] * (1 - garde) + sI[o + k] * garde; }
      }
      const [A, B, D, E] = y; for (let k = 0; k < F; k++) { const j = (N - k) % N, bord = k === 0 || k === N / 2, b = bord ? 0 : B[k], e2 = bord ? 0 : E[k]; xr[k] = A[k] - e2; xi[k] = b + D[k]; if (j !== k) { xr[j] = A[k] + e2; xi[j] = D[k] - b; } }
      fourier(xr, xi, re, im, 1); const p = t * PAS; for (let i = 0; i < N; i++) { sortie[p + i] += re[i] * FENETRE[i]; if (t + 1 < t1) sortie[p + PAS + i] += im[i] * FENETRE[i]; }
    }
    avance?.(t1 / T);
  }
  return sortie.slice(PAS, PAS + son.length); // l'image t commence 10 ms plus tôt
}
