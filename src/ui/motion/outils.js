// Les gestes de base du motion design : courbes, couleurs, textes qui entrent mot à mot. Tout se calcule depuis le temps, donc l'image est la même à la lecture et à l'export.
import { ICONES } from './icones.js';
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), L = (a, b, p) => a + (b - a) * p;
export const E = { lin: t => t, sort: t => 1 - (1 - t) ** 3, entre: t => t ** 3, deux: t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t), file: t => t <= 0 ? 0 : 2 ** (10 * t - 10), rebond: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, ressort: t => t >= 1 ? 1 : 1 - Math.cos(t * 12.566) * Math.exp(-5 * t) };
/// Où en est un geste qui commence à « a » et dure « d »
export const P = (t, a, d, e = E.expo) => e(borne((t - a) / d));
export const hasard = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
export const flotte = (t, a = 8, p = 4, d = 0) => Math.sin((t / p + d) * Math.PI * 2) * a;

// ---- couleurs
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hexa = l => '#' + l.map(x => Math.round(borne(x, 0, 255)).toString(16).padStart(2, '0')).join('');
export const melange = (a, b, p) => { const x = rvb(a), y = rvb(b); return hexa(x.map((v, i) => L(v, y[i], p))); };
export const voile = (h, o) => h + Math.round(borne(o) * 255).toString(16).padStart(2, '0');
export const clarte = h => { const [r, v, b] = rvb(h).map(x => { x /= 255; return x <= 0.04 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * v + 0.0722 * b; };
export const contraste = (a, b) => { const x = clarte(a), y = clarte(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/// La même couleur, éclaircie ou assombrie juste assez pour se lire sur ce fond
export const lisible = (c, fond, min = 4.5) => { const vers = clarte(fond) > 0.2 ? '#000000' : '#ffffff'; for (let p = 0; p <= 1; p += 0.05) { const x = melange(c, vers, p); if (contraste(x, fond) >= min) return x; } return vers; };
export const surFond = f => contraste('#ffffff', f) >= 3.2 ? '#ffffff' : '#14110e';

// ---- formes
export const rond = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
export const ombre = (c, o = 0.18, flou = 40, y = 18, teinte = '#000000') => { c.shadowColor = voile(teinte, o); c.shadowBlur = flou * echelle(c); c.shadowOffsetY = y * echelle(c); }, sansOmbre = c => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };
const echelle = c => { const m = c.getTransform(); return Math.hypot(m.a, m.b); }; // une ombre se compte en vrais points de la toile
export const halo = (c, x, y, r, teinte, o = 1) => { if (o <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, voile(teinte, o)); g.addColorStop(0.5, voile(teinte, o * 0.42)); g.addColorStop(1, voile(teinte, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
export const dans = (c, f) => { c.save(); try { f(); } finally { c.restore(); } };
/// Pose un dessin : déplacé, tourné, grandi, à demi visible. Hors de vue, on ne dessine rien
export const poser = (c, { x = 0, y = 0, s = 1, sx, r = 0, o = 1 }, f) => { if (o <= 0.004 || !s) return; c.save(); c.translate(x, y); if (r) c.rotate(r * Math.PI / 180); c.scale((sx ?? 1) * s, s); c.globalAlpha *= borne(o); try { f(c); } finally { c.restore(); } };
/// Apparition avec un petit rebond
export const saute = (t, a, d = 0.5) => ({ s: L(0.55, 1, P(t, a, d, E.rebond)), o: borne((t - a) / (d * 0.35)) });

// ---- icônes au trait, qui se dessinent
const traits = new Map();
const formes = n => { let l = traits.get(n); if (!l) { l = (ICONES[n] ?? ICONES.sparkles).map(d => new Path2D(d)); traits.set(n, l); } return l; };
/// p : de 0 (rien) à 1 (toute dessinée)
export function icone(c, n, x, y, t, couleur, { ep = 2, p = 1 } = {}) { if (p <= 0) return; c.save(); c.translate(x - t / 2, y - t / 2); c.scale(t / 24, t / 24); c.strokeStyle = couleur; c.lineWidth = ep; c.lineCap = c.lineJoin = 'round'; if (p < 1) { c.setLineDash([70, 70]); c.lineDashOffset = 70 * (1 - p); } for (const f of formes(n)) c.stroke(f); c.restore(); }
export const connue = n => Object.hasOwn(ICONES, n), NOMS = Object.keys(ICONES);

// ---- textes : *mot* = mot fort. On coupe les lignes, on réduit s'il le faut, puis chaque mot sait où il est
const mises = new Map(); export const oublierMises = () => mises.clear();
const mesureur = new OffscreenCanvas(8, 8).getContext('2d');
export const fonte = (p, taille, fort) => `${fort && p.fortItalique || p.italique ? 'italic ' : ''}${fort && p.fortGras || p.gras} ${taille}px ${p.nom}`;
export const regler = (c, p, taille, fort) => { c.font = fonte(p, taille, fort); c.letterSpacing = `${((p.serre ?? 0) * taille).toFixed(2)}px`; c.fontStretch = p.large ?? 'normal'; c.textBaseline = 'alphabetic'; };
/// En français, « ? » et « ! » ne se séparent jamais du mot qui les précède
export const soude = s => String(s ?? '').replace(/[ \u00a0]+([?!:;»%])/g, '\u00a0$1').replace(/«[ \u00a0]+/g, '«\u00a0');
const lire = (s, maj) => { const l = []; let fort = false; for (const bout of soude(s).split(/(\*)/)) { if (bout === '*') { fort = !fort; continue; } const colle = bout && !/^ /.test(bout) && l.length && l.at(-1).suit; bout.split(/ +/).filter(Boolean).forEach((m, i) => l.push({ m: maj ? m.toLocaleUpperCase('fr') : m, fort, colle: !i && !!colle })); if (l.length && bout) l.at(-1).suit = !/ $/.test(bout); } return l; }; // « *vite*. » : le point reste collé
/// Met un texte en page. Rend { taille, h, lignes: [{ y, x, w, mots: [{ m, fort, x, w }] }] }, depuis le coin de la boîte
export function mettre(lignes, { w, h = Infinity, taille, police: p, serre = 1.08, align = 'gauche', min = 0.42, lignesMax = 99 }) {
  const cle = JSON.stringify([lignes, w, h === Infinity ? 0 : h, taille, p, serre, align, min, lignesMax]); let r = mises.get(cle); if (r) return r;
  const c = mesureur, blocs = lignes.filter(x => String(x ?? '').trim()).map(x => lire(x, p.maj));
  const disposer = (T, w) => { const L2 = []; let trop = false; regler(c, p, T, false); const es = c.measureText(' ').width; for (const b of blocs) { let l = { w: 0, mots: [] }; b.forEach((m, n) => { regler(c, p, T, m.fort); const k = c.measureText(m.m).width, e = l.mots.length && !m.colle ? es : 0; let suite = 0; for (let j = n + 1; b[j]?.colle; j++) suite += c.measureText(b[j].m).width; if (k + suite > w) trop = true; if (l.mots.length && !m.colle && l.w + e + k + suite > w) { L2.push(l); l = { w: 0, mots: [] }; } const x = l.mots.length ? l.w + (m.colle ? 0 : es) : 0; l.mots.push({ m: m.m, fort: m.fort, x, w: k }); l.w = x + k; }); if (l.mots.length) L2.push(l); } return { L2, trop }; };
  let T = taille, r0 = disposer(T, w); const va = (x, T) => !x.trop && x.L2.length * T * serre <= h && x.L2.length <= Math.max(lignesMax, 1);
  if (blocs.length > 1 && r0.L2.length > blocs.length) for (let k = taille; k >= taille * 0.72; k *= 0.96) { const x = disposer(k, w); if (va(x, k) && x.L2.length === blocs.length) { T = k; r0 = x; break; } } // on garde les lignes choisies, quitte à écrire un peu plus petit
  while (!va(r0, T) && T > taille * min) r0 = disposer(T *= 0.95, w);
  if (blocs.length === 1 && r0.L2.length > 1 && !r0.trop) { let a = w * 0.3, b = w; for (let i = 0; i < 8; i++) { const m = (a + b) / 2, x = disposer(T, m); if (x.trop || x.L2.length > r0.L2.length) a = m; else b = m; } const x = disposer(T, b); if (!x.trop && x.L2.length === r0.L2.length) r0 = x; } // des lignes de longueur voisine, jamais un petit mot tout seul
  const { L2 } = r0;
  L2.forEach((l, i) => { l.y = (i + 0.8) * T * serre; l.x = align === 'centre' ? (w - l.w) / 2 : align === 'droite' ? w - l.w : 0; }); r = { taille: T, h: L2.length * T * serre, pas: T * serre, lignes: L2, large: Math.max(0, ...L2.map(l => l.w)) };
  if (mises.size > 900) mises.clear(); mises.set(cle, r); return r;
}
/// Écrit un texte mis en page. quand(i, j) : à quel moment entre la ligne i, le mot j. facon : masque, mots, glisse, tampon, plume, rien
export function ecrire(c, mise, x, y, { t = 99, quand = i => i * 0.12, facon = 'masque', police: p, couleur, fort = couleur, degrade, contour, surligne, souligne } = {}) {
  const T = mise.taille; c.save(); c.textAlign = 'left';
  mise.lignes.forEach((l, i) => l.mots.forEach((m, j) => {
    const a = quand(i, j, m), parMot = facon === 'mots' || facon === 'tampon'; if (t < a) return; c.save(); regler(c, p, T, m.fort);
    const X = x + l.x + m.x, Y = y + l.y; let dx = 0, dy = 0, s = 1, o = 1, r = 0;
    if (facon === 'masque') { const q = P(t, a, 0.7); if (q < 1) { c.beginPath(); c.rect(X - T * 0.2, Y - T * 0.98, m.w + T * 0.4, T * 1.26); c.clip(); } dy = (1 - q) * T * 1.2; }
    else if (facon === 'mots') { const q = P(t, a, 0.42, E.rebond); s = L(0.5, 1, q); o = borne((t - a) / 0.12); }
    else if (facon === 'glisse') { const q = P(t, a, 0.55); dx = (1 - q) * -T * 1.6; o = borne((t - a) / 0.2); if (q < 1) c.transform(1, 0, (1 - q) * 0.35, 1, (1 - q) * -0.35 * Y, 0); }
    else if (facon === 'tampon') { const q = P(t, a, 0.3, E.sort); s = L(1.9, 1, q); o = borne((t - a) / 0.1); r = (1 - q) * 7; }
    else if (facon === 'plume') { const q = P(t, a, 0.28 + 0.05 * m.m.length, E.lin); if (q < 1) { c.beginPath(); c.rect(X - T * 0.2, Y - T * 1.1, (m.w + T * 0.4) * q, T * 1.6); c.clip(); } }
    c.globalAlpha *= o; c.translate(X + dx + (parMot ? m.w / 2 : 0), Y + dy - (parMot ? T * 0.34 : 0)); if (r) c.rotate(r * Math.PI / 180); if (s !== 1) c.scale(s, s); const ox = parMot ? -m.w / 2 : 0, oy = parMot ? T * 0.34 : 0;
    if (m.fort && surligne) { const q = P(t, a + 0.14, 0.4); c.fillStyle = surligne; c.save(); c.translate(ox - T * 0.1, oy - T * 0.8); c.rotate(-0.014); rond(c, 0, 0, (m.w + T * 0.2) * q, T * 1.04, T * 0.12); c.fill(); c.restore(); }
    if (contour) { c.lineJoin = 'round'; c.strokeStyle = contour; c.lineWidth = T * 0.3; c.strokeText(m.m, ox, oy); }
    c.fillStyle = m.fort ? fort : couleur; if (m.fort && degrade) { const g = c.createLinearGradient(ox, oy, ox + Math.max(m.w, T), oy - T * 0.4); degrade.forEach((k, i) => g.addColorStop(i / (degrade.length - 1), k)); c.fillStyle = g; } c.fillText(m.m, ox, oy);
    if (contour) { c.strokeStyle = c.fillStyle; c.lineWidth = T * 0.035; c.strokeText(m.m, ox, oy); }
    if (m.fort && souligne) { const q = P(t, a + 0.3, 0.45, E.deux); if (q > 0) { c.strokeStyle = souligne; c.lineWidth = T * 0.075; c.lineCap = 'round'; c.beginPath(); const N = 14; for (let k = 0; k <= N * q; k++) c.lineTo(ox + m.w * k / N, oy + T * (0.17 + 0.035 * Math.sin(k * 0.9 + m.w))); c.stroke(); } }
    c.restore();
  })); c.restore();
}
/// Un petit texte sur une ligne, réduit s'il dépasse
const COTES = { gauche: 'left', centre: 'center', milieu: 'center', droite: 'right' };
export function mot(c, s, x, y, { police, taille, couleur, align = 'left', max = Infinity, o = 1, contour }) { if (o <= 0) return 0; c.save(); regler(c, police, taille); let w = c.measureText(s).width; if (w > max) { regler(c, police, taille * max / w); w = max; } c.globalAlpha *= borne(o); c.textAlign = COTES[align] ?? align; if (contour?.ep > 0) { c.lineJoin = 'round'; c.lineWidth = contour.ep * 2; c.strokeStyle = contour.couleur ?? '#000000'; c.strokeText(s, x, y); } c.fillStyle = couleur; c.fillText(s, x, y); c.restore(); return w; }
export const largeur = (s, police, taille) => { regler(mesureur, police, taille); return mesureur.measureText(s).width; };
/// « 99 % », « 12 300 F », « +30 % » : le nombre monte, le reste ne bouge pas
export function compter(s, p) { return String(s).replace(/\d[\d\u00a0\u202f .]*(?:,\d+)?/, n => { const fin = /[ \u00a0\u202f.]$/.exec(n)?.[0] ?? '', k = n.slice(0, n.length - fin.length), dec = /,(\d+)$/.exec(k)?.[1].length ?? 0, v = Number(k.replace(/[\s\u00a0\u202f.]/g, '').replace(',', '.')); if (!Number.isFinite(v) || v > 1e13) return n; return (v * p).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: /\d[ \u00a0\u202f.]\d/.test(k) }).replace(/\u202f/g, '\u00a0') + fin; }); }
