// Ce que tu dis -> des blocs de quelques mots, avec un mot plus fort que les autres. Sert aux styles qui écrivent tout.
const PETITS = new Set("le la les l un une des de du d a au aux et ou en ca ce cet cette ces c je j tu t il elle on nous vous ils elles me m te se s y mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs est c'est qui que qu pas ne n si par pour sur dans avec sans mais donc car là ah eh oh hein bon oui non tres plus moins tout tous toute j'ai t'as m'a y'a c'etait s'est qu'il qu'on n'est l'a j'avais vais va comme ai as avez avons ont suis es etes sont sais sait".split(' '));
export const simple = m => String(m).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/[^a-z0-9']/g, '');
const petit = m => PETITS.has(simple(m)), lettres = m => simple(m).replace(/'/g, '').length;
// « France, » -> « france » ; MTN, GeniusPay et 5G gardent leur forme
const propre = m => { const t = m.replace(/[’‘]/g, "'").replace(/^[«"(\s]+|[»").,;:…\s]+$/g, ''); return /[A-ZÀ-Ý].*[A-ZÀ-Ý]|\d/.test(t) ? t : t.toLowerCase(); };
export const LIMITES = { editorial: { mots: 7, signes: 34, pause: 0.45, tenue: 0.45 }, geant: { mots: 5, signes: 24, pause: 0.35, tenue: 0.35 }, karaoke: { mots: 4, signes: 20, pause: 0.6, tenue: 0.5 } };

/// « aujourd 'hui », « l 'eau » : l'écoute coupe parfois à l'apostrophe
export const recoller = mots => { const r = []; for (const m of mots) { const d = r.at(-1); if (d && (/^['’\-]/.test(m.mot) || /['’]$/.test(d.mot)) && m.t - d.fin < 0.5) r[r.length - 1] = { ...d, mot: d.mot + m.mot, fin: m.fin }; else r.push(m); } return r; };

function decouper(run, { mots, signes }) { // suite sans pause -> groupes équilibrés, qui ne finissent pas sur « de » ou « à »
  const n = run.length, cout = [0, ...Array(n).fill(Infinity)], de = Array(n + 1).fill(0), vise = signes * 0.65;
  for (let j = 1; j <= n; j++) for (let i = Math.max(0, j - mots); i < j; i++) {
    const g = run.slice(i, j), l = g.reduce((s, m) => s + m.mot.length + 1, -1); if (l > signes && g.length > 1) continue;
    const c = cout[i] + 1 + 0.0022 * (l - vise) ** 2 + (g.length === 1 && n > 1 ? 0.9 : 0) + (j < n && petit(g.at(-1).mot) ? 0.8 : 0) + (g.every(m => petit(m.mot)) ? 1 : 0) + 0.7 * Math.max(0, g.filter(m => m.fort).length - 1);
    if (c < cout[j]) { cout[j] = c; de[j] = i; }
  }
  const r = []; for (let j = n; j > 0; j = de[j]) r.unshift(run.slice(de[j], j)); return r;
}
function grand(g) { // le mot que tu as touché, sinon le mot fort, sinon le plus long ; un mot court prend son voisin (« cette zone »)
  const i = g.map((_, k) => k), v = [i.filter(k => g[k].choisi), i.filter(k => g[k].fort && !petit(g[k].mot)), i.filter(k => !petit(g[k].mot)), i].find(l => l.length);
  let a = v.reduce((m, k) => lettres(g[k].mot) >= lettres(g[m].mot) ? k : m, v[0]), b = a + 1; const l = lettres(g[a].mot);
  if (g[a].fort) { while (b < g.length && g[b].fort) b++; while (a > 0 && g[a - 1].fort) a--; }
  else if (l <= 5 && g.length >= 3) { if (a > 0 && lettres(g[a - 1].mot) + l <= 11) a--; else if (b < g.length && lettres(g[b].mot) + l <= 11) b++; }
  return [a, b];
}
/// mots : [{t, fin, mot, fort, i}] en temps du montage ; i et j : du premier au dernier mot de la transcription qui a servi
export function composer(mots, genre) {
  const L = LIMITES[genre]; if (!L || !mots.length) return [];
  const u = []; // « 150 000 » est un seul mot
  for (const m of mots) { const x = { ...m, brut: m.mot, mot: propre(m.mot) }, d = u.at(-1); if (!x.mot) { if (d && /[.?!…,]/.test(m.mot)) d.brut += m.mot; if (d) d.j = m.i; continue; } if (d && /^\d{1,3}( \d{3})*$/.test(d.mot) && /^\d{3}\b/.test(x.mot) && x.t - d.fin < 0.4) { d.mot += ' ' + x.mot; d.fin = x.fin; d.brut = x.brut; d.fort ||= x.fort; d.j = x.i; } else u.push(x); }
  const suites = []; let s = [];
  u.forEach((m, i) => { s.push(m); const n = u[i + 1]; if (!n || n.t - m.fin > L.pause || (/[.?!…]$/.test(m.brut) && s.length > 1)) { suites.push(s); s = []; } });
  const g = suites.flatMap(r => decouper(r, L)), r = [];
  g.forEach((x, k) => {
    const suite = g[k + 1] ? g[k + 1][0].t - 0.03 : Infinity, debut = Math.max(x[0].t - 0.03, r.at(-1)?.fin ?? 0), fin = Math.max(debut + 0.4, Math.min(suite, x.at(-1).fin + L.tenue));
    let g0 = 0; for (const m of x) for (const c of m.mot) g0 = (Math.imul(g0, 31) + c.charCodeAt(0)) >>> 0;
    r.push({ debut, fin, mots: x.map(m => ({ mot: m.mot, t: Math.max(debut, Math.min(m.t - 0.03, fin - 0.1)), fort: !!m.fort, i: m.i, j: m.j ?? m.i })), gros: grand(x), graine: g0 % 997 });
  });
  return r;
}
/// marque les mots choisis par l'IA ou par toi, écrits comme tu les dis (accents et majuscules ignorés)
export function marquer(mots, forts = []) {
  const s = mots.map(m => simple(m.mot)), l = forts.map(f => String(f).split(/\s+/).map(simple).filter(Boolean)).filter(f => f.length), vus = new Set();
  const pareil = (a, b) => a === b || a.replace(/s$/, '') === b.replace(/s$/, '') || a.replace(/^[a-z]{1,2}'/, '') === b;
  s.forEach((_, i) => { for (const f of l) if (f.every((x, k) => s[i + k] !== undefined && pareil(s[i + k], x))) f.forEach((_, k) => vus.add(i + k)); });
  return mots.map((m, i) => ({ ...m, fort: m.fort ?? vus.has(i), choisi: m.fort === true }));
}
/// une phrase corrigée à la main : les nouveaux mots reprennent les temps des anciens
export function recaler(mots, texte) {
  const n = texte.trim().split(/\s+/).filter(Boolean); if (!n.length) return []; const a = mots[0].t, b = mots.at(-1).fin;
  if (n.length === mots.length) return mots.map((m, i) => ({ ...m, mot: n[i] }));
  const pris = new Set(), t = n.map(x => { const k = mots.findIndex((m, i) => !pris.has(i) && i > Math.max(-1, ...pris) && simple(m.mot) === simple(x)); if (k >= 0) pris.add(k); return k; });
  const deb = t.map(k => k >= 0 ? mots[k].t : null);
  for (let i = 0; i < n.length; i++) if (deb[i] == null) { let j = i; while (j < n.length && deb[j] == null) j++; const g = i ? deb[i - 1] : a, d = j < n.length ? deb[j] : b, k = j - i + (i ? 1 : 0); for (let q = i; q < j; q++) deb[q] = +(g + (d - g) * (q - i + (i ? 1 : 0)) / Math.max(1, k)).toFixed(2); i = j; }
  return n.map((mot, i) => ({ t: +deb[i].toFixed(2), fin: +Math.max(deb[i] + 0.05, Math.min(b, deb[i + 1] ?? b)).toFixed(2), mot, ...t[i] >= 0 && mots[t[i]].fort != null ? { fort: mots[t[i]].fort } : {} }));
}
