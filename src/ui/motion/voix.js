// La voix d'une vidéo animée, scène par scène. Chaque scène garde son bout de voix : on peut la déplacer, la refaire ou l'enlever sans toucher aux autres.
const base = m => String(m).toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''), motsDe = s => String(s ?? '').split(/\s+/).filter(m => base(m));
const PAS = 0.01;

/// Le début et la fin de la parole dans un bout de voix. act : 1 là où l'on parle, tous les centièmes
export function bornes(act, de = 0, a = act.length * PAS) { let i = Math.max(0, Math.round(de / PAS)), j = Math.min(act.length, Math.round(a / PAS)) - 1; while (i < j && !act[i]) i++; while (j > i && !act[j]) j--; return j - i < 12 ? null : [Math.max(de, i * PAS - 0.12), Math.min(a, (j + 1) * PAS + 0.28)]; }
/// Les mots d'une phrase posés sur les moments où l'on parle, chacun selon sa longueur
export function poserMots(dit, act, de, a) {
  const l = motsDe(dit); if (!l.length) return []; const parle = []; for (let i = Math.round(de / PAS); i < Math.round(a / PAS); i++) if (act[i]) parle.push(i * PAS); if (parle.length < 10) return [];
  const poids = l.map(m => base(m).length + 1.5 + (/[.!?…]$/.test(m) ? 1 : 0)), total = poids.reduce((s, x) => s + x, 0); let fait = 0; return l.map((mot, k) => { const x = parle[Math.min(parle.length - 1, Math.floor(fait / total * parle.length))]; fait += poids[k]; const y = parle[Math.min(parle.length - 1, Math.max(0, Math.ceil(fait / total * parle.length) - 1))]; return { mot, a: +(x - de).toFixed(3), b: +(Math.max(y, x + 0.05) - de).toFixed(3) }; });
}
/// Un seul fichier pour toutes les scènes : les mots entendus sont rapprochés des mots écrits, scène par scène.
/// entendus : [{ mot, t, fin }]. Rend, pour chaque scène, [début, fin] dans le fichier, ou null si on ne l'entend pas
export function decouper(dits, entendus, duree) {
  const A = dits.flatMap((d, s) => motsDe(d).map(m => ({ s, m: base(m) }))), B = entendus.map(e => ({ ...e, m: base(e.mot) })).filter(e => e.m), n = A.length, k = B.length; if (!n || !k) return dits.map(() => null);
  const pareil = (x, y) => x === y ? 2 : x.length > 3 && y.length > 3 && (x.startsWith(y.slice(0, 4)) || y.startsWith(x.slice(0, 4))) ? 1.2 : x.length > 2 && y.includes(x) ? 0.8 : -0.6, W = k + 1, T = new Float32Array((n + 1) * W); // le meilleur chemin entre ce qui est écrit et ce qui est dit
  for (let i = 1; i <= n; i++) T[i * W] = -0.35 * i; for (let j = 1; j <= k; j++) T[j] = -0.35 * j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) T[i * W + j] = Math.max(T[(i - 1) * W + j - 1] + pareil(A[i - 1].m, B[j - 1].m), T[(i - 1) * W + j] - 0.35, T[i * W + j - 1] - 0.35);
  const de = dits.map(() => []); for (let i = n, j = k; i && j;) { const v = T[i * W + j]; if (Math.abs(v - T[(i - 1) * W + j - 1] - pareil(A[i - 1].m, B[j - 1].m)) < 1e-3) { if (pareil(A[i - 1].m, B[j - 1].m) > 0) de[A[i - 1].s].push(j - 1); i--; j--; } else if (Math.abs(v - T[(i - 1) * W + j] + 0.35) < 1e-3) i--; else j--; }
  const l = de.map((x, s) => x.length >= Math.max(1, Math.min(3, motsDe(dits[s]).length * 0.3)) ? [Math.min(...x), Math.max(...x)] : null); let avant = 0; // entre deux scènes, la coupe tombe au milieu du silence
  return l.map((x, s) => { if (!x) return null; const suite = l.slice(s + 1).find(Boolean), a = avant, fin = B[x[1]].fin ?? B[x[1]].t + 0.4, b = suite ? Math.max(fin, (fin + B[suite[0]].t) / 2) : duree; avant = b; return [+a.toFixed(3), +b.toFixed(3)]; });
}
/// Deux scénarios : une scène dont la phrase n'a pas changé garde sa voix
export const reprendreVoix = (neuves, anciennes) => neuves.map(s => { const a = s.dit && anciennes.find(x => x.voix && x.dit === s.dit); return a ? { ...s, voix: a.voix } : s; });
