// La voix -> ce qu'on garde. Tous les temps sont en secondes de la prise.
export const PAS = 0.01;

export function energie(x, sr) {
  const n = Math.round(sr * PAS), k = Math.floor(x.length / n), p = new Float32Array(k), db = new Float32Array(k);
  for (let i = 0; i < k; i++) { let s = 0; for (let j = i * n, f = j + n; j < f; j++) s += x[j] * x[j]; p[i] = s / n; }
  for (let i = 0; i < k; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(k - 1, i + 2); j++) { s += p[j]; c++; } db[i] = 10 * Math.log10(s / c + 1e-9); } // lissé sur 50 ms
  return db;
}

const centile = (v, p) => { const t = Float32Array.from(v).sort(); return t[Math.min(t.length - 1, Math.floor(p * t.length))] ?? -90; };

// Seuil : au-dessus du bruit de la pièce, mais toujours bien en dessous de sa voix.
// (Sans cette deuxième règle, quelqu'un qui parle longtemps sans pause voit ses propres mots pris pour du bruit.)
export function voixActive(db, finesse = 0) {
  const act = new Uint8Array(db.length), fond = centile(db, 0.05);
  const voix = centile(db.filter(v => v > fond + 12), 0.6);
  for (let i = 0; i < db.length; i += 25) {
    const bruit = centile(db.subarray(Math.max(0, i - 500), i + 500), 0.1);
    const seuil = Math.max(-62, Math.min(bruit + 10, voix - 14)) + finesse;
    for (let j = i; j < Math.min(i + 25, db.length); j++) act[j] = db[j] > seuil ? 1 : 0;
  }
  return act;
}

export function paroles(act, db, { joindre = 0.22, mini = 0.06 } = {}) {
  const s = [];
  for (let i = 0; i < act.length; i++) if (act[i]) { const d = s.at(-1); d && (i - d[1]) * PAS < joindre ? d[1] = i + 1 : s.push([i, i + 1]); }
  const niv = s.map(([a, b]) => centile(db.subarray(a, b), 0.8)), ref = centile(niv.length ? niv : [-90], 0.6);
  // clics de souris et chocs : très courts et bien plus faibles que la voix
  return s.filter(([a, b], i) => (b - a) * PAS >= mini && !((b - a) * PAS < 0.14 && niv[i] < ref - 9)).map(([a, b]) => [a * PAS, b * PAS]);
}

export function moins(garde, retire) {
  let g = garde.map(x => [...x]);
  for (const [r0, r1] of retire) g = g.flatMap(([a, b]) => r1 <= a || r0 >= b ? [[a, b]] : [[a, r0], [r1, b]].filter(([x, y]) => y - x > 0.05));
  return g;
}

export function fusion(l, ecart = 0.02) {
  const r = [];
  for (const [a, b] of l.map(x => [...x]).sort((x, y) => x[0] - y[0])) { const d = r.at(-1); d && a <= d[1] + ecart ? d[1] = Math.max(d[1], b) : r.push([a, b]); }
  return r;
}

// ce qui reste à l'image : la voix, un peu d'air autour, moins les phrases enlevées
export function garder(par, duree, { marge = 0.08, joindre = 0.09, retire = [], remis = [], silences = true } = {}) { // remis : des silences qu'on a voulu garder
  const base = silences ? fusion(par.map(([a, b]) => [Math.max(0, a - marge), Math.min(duree, b + marge)]), joindre) : [[0, duree]];
  if (silences && base.length) base.at(-1)[1] = Math.min(duree, base.at(-1)[1] + 0.3);
  return moins(remis.length ? fusion([...base, ...remis], 0.001) : base, retire).map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]);
}

export const dureeDe = g => g.reduce((s, [a, b]) => s + b - a, 0);
export function versMontage(t, g) { let s = 0; for (const [a, b] of g) { if (t < b) return s + Math.max(0, t - a); s += b - a; } return s; }
export function versPrise(m, g) { let s = 0; for (const [a, b] of g) { if (m < s + b - a) return a + m - s; s += b - a; } return g.length ? g.at(-1)[1] : 0; }
export const dans = (t, l) => l.some(([a, b]) => t >= a && t < b);
export const trous = (g, duree) => { const r = []; let p = 0; for (const [a, b] of g) { if (a - p > 0.05) r.push([p, a]); p = b; } if (duree - p > 0.05) r.push([p, duree]); return r; };

/// Une voix qui s'éloigne du micro revient au niveau du reste : une correction lente (2 s), 7 dB au plus, mesurée seulement là où tu parles
export function egaliser(x, act, g, sr) {
  const P = Math.round(0.1 * sr), n = Math.ceil(x.length / P), e = new Float64Array(n), k = new Float64Array(n); if (n < 5) return x;
  for (let i = 0; i < n; i++) { if (!act[Math.floor(versPrise((i + 0.5) * P / sr, g) / PAS)]) continue; for (let j = i * P, f = Math.min(x.length, j + P); j < f; j += 4) { e[i] += x[j] * x[j]; k[i]++; } }
  const E = [0], K = [0]; for (let i = 0; i < n; i++) { E.push(E[i] + e[i]); K.push(K[i] + k[i]); } if (!K[n]) return x;
  const c = Math.sqrt(E[n] / K[n]), G = new Float64Array(n).fill(1); let der = 1;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 10), b = Math.min(n, i + 11), q = K[b] - K[a]; G[i] = der = q > P / 4 ? Math.min(2.2, Math.max(0.45, (c / Math.sqrt((E[b] - E[a]) / q + 1e-12)) ** 0.75)) : der; }
  for (let i = 0; i < x.length; i++) { const p = i / P - 0.5, a = Math.min(n - 1, Math.max(0, Math.floor(p))), b = Math.min(n - 1, a + 1), f = Math.min(1, Math.max(0, p - a)); x[i] *= G[a] * (1 - f) + G[b] * f; }
  return x;
}
