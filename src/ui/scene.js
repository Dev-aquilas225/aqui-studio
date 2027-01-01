// Où vont l'écran et le visage, à chaque instant. Le même dessin sert à l'aperçu et à la vidéo finale.
export const TAILLE = { v: [1080, 1920], h: [1920, 1080] };
export const FONDS = { noir: '#1c1b1a', creme: '#f3eee6', sable: '#e6d6c1', peche: '#e7c1a3' };
export const FONDU = 0.45;
const M = (ecran, er, eo, visage, vr, vo) => ({ ecran, er, eo, visage, vr, vo });

const MISES = {
  v: {
    bulle: M([24, 150, 1032, 1190], 30, 1, [330, 1250, 420, 420], 210, 1),
    cote: M([24, 150, 1032, 990], 30, 1, [24, 1164, 1032, 732], 30, 1),
    visage: M([24, 150, 1032, 990], 30, 0, [0, 0, 1080, 1920], 0, 1),
    ecran: M([24, 150, 1032, 1620], 30, 1, [330, 1250, 420, 420], 210, 0),
    entier: M([24, 440, 1032, 581], 24, 1, [330, 1250, 420, 420], 210, 1),
  },
  h: {
    bulle: M([0, 0, 1920, 1080], 0, 1, [1552, 712, 320, 320], 160, 1),
    cote: M([32, 198, 1216, 684], 26, 1, [1280, 32, 608, 1016], 26, 1),
    visage: M([0, 0, 1920, 1080], 0, 0, [0, 0, 1920, 1080], 0, 1),
    ecran: M([0, 0, 1920, 1080], 0, 1, [1552, 712, 320, 320], 160, 0),
    entier: M([0, 0, 1920, 1080], 0, 1, [1552, 712, 320, 320], 160, 1),
  },
};
const lerp = (a, b, t) => a + (b - a) * t, lerpL = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export const doux = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/// la disposition dont il s'agit vraiment : sans écran filmé, c'est toujours le visage
export const clef = (nom, { sansEcran, sansVisage } = {}) => sansEcran ? 'visage' : sansVisage ? 'ecran' : nom;
/// cadres : ce qui a été déplacé à la main, par disposition. { bulle: { visage: [x, y, l, h], ecran: false } }, où false veut dire enlevé
export function mise(format, nom, abs, cadres) {
  const k = clef(nom, abs), m = MISES[format][k] ?? MISES[format].bulle, c = cadres?.[k]; if (!c) return m; const r = { ...m }, [W, H] = TAILLE[format];
  for (const [x, rayon, vu] of [['visage', 'vr', 'vo'], ['ecran', 'er', 'eo']]) { const b = c[x]; if (b === false) r[vu] = 0; else if (b) { r[x] = b; r[rayon] = m[rayon] ? m[rayon] * b[2] / m[x][2] : b[0] <= 1 && b[1] <= 1 && b[0] + b[2] >= W - 1 && b[1] + b[3] >= H - 1 ? 0 : 30; } }
  return r;
}
function melange(a, b, t) {
  // ce qui est caché prend la place de l'autre disposition : il apparaît ou disparaît sur place
  const ea = a.eo ? a : b, eb = b.eo ? b : a, va = a.vo ? a : b, vb = b.vo ? b : a;
  return { ecran: lerpL(ea.ecran, eb.ecran, t), er: lerp(ea.er, eb.er, t), eo: lerp(a.eo, b.eo, t),
    visage: lerpL(va.visage, vb.visage, t), vr: lerp(va.vr, vb.vr, t), vo: lerp(a.vo, b.vo, t) };
}
// plans : [{debut, fin, nom, zoom, cadres}] en temps du montage, triés, sans chevauchement. Un plan peut avoir ses propres cadres
const aLui = (cadres, p, format, abs) => { const x = p.cadres?.[format]; if (!x) return cadres; const k = clef(p.nom, abs); return { ...cadres, [k]: { ...cadres?.[k], ...x } }; };
export const miseDe = (format, p, abs, cadres) => mise(format, p.nom, abs, aLui(cadres, p, format, abs));
export function miseA(t, format, defaut, plans, abs, cadres) {
  const D = mise(format, defaut, abs, cadres); let m = D, z = 1;
  for (const p of plans) {
    if (t < p.debut || t > p.fin + FONDU) continue;
    const k = t <= p.fin ? (p.debut <= 0.05 ? 1 : doux((t - p.debut) / FONDU)) : 1 - doux((t - p.fin) / FONDU);
    if (p.nom) m = melange(m, miseDe(format, p, abs, cadres), k);
    if (p.zoom) z = lerp(z, p.zoom, k);
  }
  return { ...m, zoom: z };
}

// le cadre suit la souris, sans trembler : zone morte puis glissement
export function suivre(curseur, pas = 1 / 30, duree = 0) {
  const n = Math.ceil(duree / pas) + 1, X = new Float32Array(n), Y = new Float32Array(n);
  let x = borne(curseur[0]?.[1] ?? 0.5, 0, 1), y = borne(curseur[0]?.[2] ?? 0.5, 0, 1), tx = x, ty = y, j = 0;
  for (let i = 0; i < n; i++) {
    while (j + 1 < curseur.length && curseur[j + 1][0] <= i * pas) j++;
    const c = curseur[j];
    if (c) { const cx = borne(c[1], 0, 1), cy = borne(c[2], 0, 1); if (Math.abs(cx - tx) > 0.12) tx = cx; if (Math.abs(cy - ty) > 0.12) ty = cy; }
    x += (tx - x) * 0.07; y += (ty - y) * 0.07; X[i] = x; Y[i] = y;
  }
  return t => { const i = Math.max(0, Math.min(n - 1, Math.round(t / pas))); return [X[i], Y[i]]; };
}

let flou;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
function cadre(sw, sh, w, h, cx, cy, zoom) { // plus grand morceau de la source à la forme du cadre
  const k = Math.min(sw / w, sh / h) / zoom, cw = w * k, ch = h * k;
  return [borne(cx * sw - cw / 2, 0, sw - cw), borne(cy * sh - ch / 2, 0, sh - ch), cw, ch];
}
/* source : { w, h, dessiner(ctx, sx, sy, sw, sh, dx, dy, dw, dh) } */
/// un plan serré grossit autour d'un point sous le menton : la bouche ne descend jamais sur le texte
function hauteur(cy, z, a, foyer) { if (foyer == null || a <= 1) return cy; const c = Math.min(1 - 0.5 / z, Math.max(0.5 / z, cy)); return c - 0.5 / z + foyer / z * (1 - 1 / a) + 0.5 / (z * a); }
export function dessiner(ctx, W, H, m, { fond = 'noir', ecran, visage, centre = [0.5, 0.5], zoomEcran = 1, zoomVisage = 1, dx = 0, dy = 0, miroir = false, filtre, foyer }) {
  ctx.fillStyle = FONDS[fond] ?? fond; ctx.fillRect(0, 0, W, H);
  const poser = (s, [x, y, w, h], r, o, c) => {
    if (!s || !s.w || o <= 0.004) return;
    ctx.save(); ctx.globalAlpha = o; ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.clip();
    if (c.miroir) { ctx.translate(2 * x + w, 0); ctx.scale(-1, 1); }
    const large = s.w < s.h ? borne((w / h - 1) / 0.6, 0, 1) : 0; // filmé debout, montré en large : la personne entière au milieu, son décor flou autour
    if (large > 0) {
      flou ??= new OffscreenCanvas(32, 18); const f = flou.getContext('2d'); s.dessiner(f, ...cadre(s.w, s.h, w, h, c.cx, c.cy, 1), 0, 0, flou.width, flou.height);
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(flou, x, y, w, h); ctx.fillStyle = 'rgba(28,27,26,.55)'; ctx.fillRect(x, y, w, h);
    }
    const l = lerp(w, Math.min(w, h * 0.62), large); s.dessiner(ctx, ...cadre(s.w, s.h, l, h, c.cx, c.cy, c.z), x + (w - l) / 2, y, l, h);
    ctx.restore();
  };
  poser(ecran, m.ecran, m.er, m.eo, { cx: centre[0], cy: centre[1], z: zoomEcran });
  if (filtre) ctx.filter = filtre;
  poser(visage, m.visage, m.vr, m.vo, { cx: 0.5 + dx, cy: hauteur(0.42 + dy, zoomVisage, m.zoom ?? 1, visage && H > W && m.visage[3] > 0.6 * H && visage.h / m.visage[3] <= visage.w / m.visage[2] ? foyer : null), z: zoomVisage * (m.zoom ?? 1), miroir });
  if (filtre) ctx.filter = 'none';
}

// ---- papier froissé, calculé une fois : des plis éclairés de biais, et un peu de grain
const feuilles = {};
function feuille(W, H) {
  const cle = W > H ? 'h' : 'v'; if (feuilles[cle]) return feuilles[cle];
  const w = Math.round(W / 4), h = Math.round(H / 4), z = new Float32Array(w * h), M = Math.max(w, h); let g = 7; const r = () => (g = (Math.imul(g, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 46; i++) { // chaque pli : une crête droite, de portée limitée
    const a = r() * Math.PI, c = Math.cos(a), s = Math.sin(a), px = r() * w / M, py = r() * h / M, P = 0.07 + r() * 0.27, L = 0.02 + r() * 0.07, k = (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.7);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x / M - px, dy = y / M - py, d = dx * c + dy * s, l = -dx * s + dy * c, e = (l / P) ** 2 + (d / L) ** 2; if (e < 9) z[y * w + x] += k * Math.abs(d) * Math.exp(-e); }
  }
  const lum = new Float32Array(w * h); let m = 1e-9; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = (z[i + 1] - z[i - 1]) * 0.75 + (z[i + w] - z[i - w]) * 0.65; lum[i] = v; m += Math.abs(v); } m = m / (w * h) * 3.2;
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 1 + 0.085 * Math.max(-1.8, Math.min(1.4, lum[i] / m)) + 0.014 * (r() - 0.5); d.data.set([236 * v, 233 * v, 228 * v, 255], i * 4); } x.putImageData(d, 0, 0); return feuilles[cle] = c;
}
/// moment « papier » : la personne devient une photo posée sur la feuille
export function dessinerPapier(ctx, W, H, visage, q, { zoomVisage = 1, dx = 0, miroir = false } = {}) {
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(feuille(W, H), 0, 0, W, H); if (!visage?.w) return;
  const V = H > W, w = V ? 0.76 * W : 0.42 * W, h = V ? 0.5 * H : 0.78 * H, k = doux(q / 0.3), b = 0.012 * Math.min(W, H) + 6; ctx.save(); ctx.translate(V ? W / 2 : 0.72 * W, (V ? 0.665 : 0.5) * H + (1 - k) * 0.03 * H); ctx.rotate((V ? -1.6 : 1.4) * Math.PI / 180 * k);
  ctx.save(); ctx.shadowColor = 'rgba(60,45,30,.42)'; ctx.shadowBlur = 0.04 * H; ctx.shadowOffsetY = 0.012 * H; ctx.fillStyle = '#fffdf9'; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); ctx.restore();
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); if (miroir) ctx.scale(-1, 1); visage.dessiner(ctx, ...cadre(visage.w, visage.h, w, h, 0.5 + dx, 0.4, zoomVisage * (1.04 + 0.03 * Math.min(4, q))), -w / 2, -h / 2, w, h); ctx.restore();
}
