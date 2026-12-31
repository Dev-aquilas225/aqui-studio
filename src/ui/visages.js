// Flouter ceux qui passent derrière : trouver les visages (YuNet, Shiqi Yu), les suivre d'une image à l'autre, savoir qui est le créateur, cacher les autres.
export const PAR_SECONDE = 8, COTE = 768, FAIBLE = 0.3, NET = 0.5, SUR = 0.65, CERTAIN = 0.8;
const MARGE = 0.35; // on floute un peu avant de voir le visage, et un peu après : il entre et sort de l'image de côté

/// La taille donnée au réseau : des multiples de 32
export const tailleReseau = (w, h) => { const k = COTE / Math.max(w, h), r = x => Math.max(32, Math.round(x * k / 32) * 32); return [r(w), r(h)]; };
export function versReseau(rgba, W, H) { const n = W * H, x = new Float32Array(3 * n); for (let i = 0; i < n; i++) { x[i] = rgba[4 * i + 2]; x[n + i] = rgba[4 * i + 1]; x[2 * n + i] = rgba[4 * i]; } return x; }
const commune = (a, b) => { const l = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return l > 0 && h > 0 ? l * h / (a[2] * a[3] + b[2] * b[3] - l * h) : 0; };
/// Les visages d'une image : [x, y, large, haut, certitude], en parts de l'image
export function lireVisages(r, W, H) {
  const l = [];
  for (const s of [8, 16, 32]) {
    const c = r['cls_' + s].data, o = r['obj_' + s].data, b = r['bbox_' + s].data, L = W / s;
    for (let i = 0; i < c.length; i++) { const p = Math.sqrt(Math.min(1, Math.max(0, c[i])) * Math.min(1, Math.max(0, o[i]))); if (p < FAIBLE) continue; const w = Math.exp(b[4 * i + 2]) * s, h = Math.exp(b[4 * i + 3]) * s, x = (i % L + b[4 * i]) * s, y = (Math.floor(i / L) + b[4 * i + 1]) * s; l.push([(x - w / 2) / W, (y - h / 2) / H, w / W, h / H, p]); }
  }
  const g = []; for (const f of l.sort((a, b) => b[4] - a[4])) if (g.every(x => commune(x, f) < 0.3)) g.push(f); return g;
}

const milieu = p => [p[1] + p[3] / 2, p[2] + p[4] / 2], entre = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
const vitesse = p => { const b = p.at(-1), a = p.findLast(x => b[0] - x[0] >= 0.2) ?? p[0], d = b[0] - a[0]; return d > 0 ? [(milieu(b)[0] - milieu(a)[0]) / d, (milieu(b)[1] - milieu(a)[1]) / d] : [0, 0]; };
/// images : [{ t, l: visages }]. forme : largeur / hauteur de l'image. Rend une piste par personne suivie : { id, moi, pts: [[t, x, y, large, haut]] }
export function suivre(images, forme) {
  const toutes = []; let vives = [];
  for (const { t, l } of images) {
    vives = vives.filter(p => t - p.pts.at(-1)[0] < 0.6); const paires = [], pris = new Set(), servis = new Set();
    vives.forEach((p, i) => { const d = p.pts.at(-1), dt = t - d[0], v = vitesse(p.pts), [cx, cy] = milieu(d); l.forEach((f, j) => { const e = Math.hypot((f[0] + f[2] / 2 - cx - v[0] * dt) * forme, f[1] + f[3] / 2 - cy - v[1] * dt) / Math.max(d[4], f[3]), k = Math.abs(Math.log(f[3] / d[4])); if (e < 0.5 + dt && k < 0.4 + 0.5 * dt) paires.push([e + k, i, j]); }); });
    for (const [, i, j] of paires.sort((a, b) => a[0] - b[0])) { if (servis.has(i) || pris.has(j)) continue; servis.add(i); pris.add(j); const f = l[j]; vives[i].pts.push([t, ...f.slice(0, 4)]); if (f[4] > vives[i].sur) { vives[i].sur = f[4]; vives[i].net = t; } }
    l.forEach((f, j) => { if (!pris.has(j) && f[4] >= NET) { const p = { pts: [[t, ...f.slice(0, 4)]], sur: f[4], net: t }; vives.push(p); toutes.push(p); } }); // un visage à peine deviné ne commence pas une piste, il peut seulement en prolonger une
  }
  const l = toutes.filter(p => p.sur >= CERTAIN || (p.sur >= SUR && p.pts.length >= 4)); if (!l.length) return [];
  const temps = p => p.pts.at(-1)[0] - p.pts[0][0] + 1 / PAR_SECONDE, mediane = p => p.pts.map(x => x[4]).sort((a, b) => a - b)[p.pts.length >> 1], total = images.at(-1).t - images[0].t + 1 / PAR_SECONDE;
  for (const p of l) { p.haut = mediane(p); p.poids = temps(p) * p.haut ** 2; } const chef = l.reduce((a, b) => b.poids > a.poids ? b : a), moi = [chef];
  const ensemble = (a, b) => Math.min(a.pts.at(-1)[0], b.pts.at(-1)[0]) - Math.max(a.pts[0][0], b.pts[0][0]);
  for (const p of l.filter(p => p !== chef).sort((a, b) => b.poids - a.poids)) { // la même personne, perdue un instant puis retrouvée au même endroit ; ou une deuxième personne filmée avec elle, là depuis le début
    const k = p.haut / chef.haut; if (k > 0.6 && k < 1.7 && moi.every(m => ensemble(m, p) < 0.2)) { const a = moi.reduce((x, y) => Math.abs(ensemble(y, p)) < Math.abs(ensemble(x, p)) ? y : x), av = p.pts[0][0] > a.pts[0][0], [x, y] = milieu(av ? a.pts.at(-1) : a.pts[0]), [u, v] = milieu(av ? p.pts[0] : p.pts.at(-1)); if (Math.hypot((x - u) * forme, y - v) < 1.5 * chef.haut) { moi.push(p); continue; } }
    if (k > 0.65 && temps(p) > 0.6 * total) p.avec = true;
  }
  const nets = l.filter(p => p.sur >= CERTAIN), sous = p => p.pts.filter(x => nets.some(q => { const f = q !== p && ou(q, x[0]); return f && Math.abs(f[0] + f[2] / 2 - x[1] - x[3] / 2) * forme < 1.3 * f[3] && x[2] + x[4] / 2 - f[1] - f[3] / 2 > 0.6 * f[3] && x[2] - f[1] < 4 * f[3]; })).length > p.pts.length / 2;
  for (const p of l) p.doute = p.sur < CERTAIN && sous(p); // un motif de robe, un sac : peu sûr, et posé sur le corps de quelqu'un. On le montre dans la liste sans le flouter.
  return l.sort((a, b) => a.pts[0][0] - b.pts[0][0]).map((p, i) => ({ id: i + 1, moi: moi.includes(p) || !!p.avec, ...p.doute ? { doute: true } : {}, sur: +p.sur.toFixed(2), net: p.net, pts: p.pts.map(x => x.map(v => +v.toFixed(4))) }));
}

/// Où est ce visage à cet instant ? Rien s'il n'est pas là.
export function ou(p, t) {
  const l = p.pts, a = l[0], b = l.at(-1); if (t < a[0] - MARGE || t > b[0] + MARGE) return null;
  if (t <= a[0] || t >= b[0]) { const av = t <= a[0], v = vitesse(av ? l.slice(0, 4) : l.slice(-4)), c = av ? a : b, d = t - c[0]; return [c[1] + v[0] * d, c[2] + v[1] * d, c[3], c[4]]; }
  let i = 0, j = l.length - 1; while (j - i > 1) { const m = (i + j) >> 1; l[m][0] <= t ? i = m : j = m; } return entre(l[i], l[j], (t - l[i][0]) / (l[j][0] - l[i][0])).slice(1);
}
const cache = (p, flou) => !(flou.visibles ?? []).includes(p.id);
export const zones = (pistes, flou, t) => { const l = [], moi = []; for (const p of pistes) { const z = ou(p, t); if (z && cache(p, flou)) l.push(z); else if (z && p.moi) moi.push(z); } return { l, moi }; };
/// Au départ : le créateur visible, tous les autres floutés
export const auDepart = pistes => pistes.filter(p => p.moi || p.doute).map(p => p.id);
export const combien = (pistes, flou) => pistes.filter(p => cache(p, flou)).length;

// ---- le flou : le visage est réduit à une dizaine de points, puis agrandi. Les traits n'existent plus, on ne peut pas revenir en arrière.
const CASES = 10, FIN = 96; let a80, a10, a96;
const toile = n => { const c = new OffscreenCanvas(n, n), x = c.getContext('2d', { willReadFrequently: false }); x.imageSmoothingQuality = 'high'; return [c, x]; };
const ovale = ([x, y, l, h], w, H) => { const L = l * w, K = h * H; return { cx: (x + l / 2) * w, cy: (y + h * 0.46) * H, rx: Math.max(L, 0.82 * K) * 0.76, ry: K * 0.78 }; };
function tache(x, o, r, X, Y, kx, ky, dedans) { x.save(); x.translate((o.cx - X) * kx, (o.cy - Y) * ky); x.scale(o.rx * r * kx, o.ry * r * ky); const g = x.createRadialGradient(0, 0, dedans, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); if (x.globalCompositeOperation === 'destination-in') x.rect(-50, -50, 100, 100); x.fill(); x.restore(); }
/// La même source d'image, avec ces visages cachés, quel que soit le cadrage
export function flouter(v, { l, moi }) {
  if (!l.length) return v; a80 ??= toile(80); a10 ??= toile(CASES); a96 ??= toile(FIN);
  const nu = (c, sx, sy, sw, sh, dx, dy, dw, dh) => {
    v.dessiner(c, sx, sy, sw, sh, dx, dy, dw, dh); const kx = dw / sw, ky = dh / sh;
    for (const z of l) {
      const o = ovale(z, v.w, v.h), X = Math.max(0, o.cx - o.rx * 1.2), Y = Math.max(0, o.cy - o.ry * 1.2), W = Math.min(v.w, o.cx + o.rx * 1.2) - X, H = Math.min(v.h, o.cy + o.ry * 1.2) - Y;
      if (W < 2 || H < 2 || X > sx + sw || Y > sy + sh || X + W < sx || Y + H < sy) continue;
      const [t1, x1] = a80, [t2, x2] = a10, [t3, x3] = a96; x1.clearRect(0, 0, 80, 80); v.dessiner(x1, X, Y, W, H, 0, 0, 80, 80); x2.clearRect(0, 0, CASES, CASES); x2.drawImage(t1, 0, 0, CASES, CASES);
      x3.globalCompositeOperation = 'copy'; x3.drawImage(t2, 0, 0, FIN, FIN); x3.globalCompositeOperation = 'destination-in'; tache(x3, o, 1.18, X, Y, FIN / W, FIN / H, 0.82);
      x3.globalCompositeOperation = 'destination-out'; for (const m of moi) if (m[3] > z[3] * 0.9) { const q = ovale(m, v.w, v.h); tache(x3, { ...q, cy: q.cy - 0.05 * m[3] * v.h, rx: q.rx * 0.9 }, 1, X, Y, FIN / W, FIN / H, 0.88); } x3.globalCompositeOperation = 'source-over'; // le créateur est devant : son visage reste net
      c.save(); c.shadowColor = 'transparent'; c.imageSmoothingQuality = 'high'; c.beginPath(); c.rect(dx, dy, dw, dh); c.clip(); c.drawImage(t3, dx + (X - sx) * kx, dy + (Y - sy) * ky, W * kx, H * ky); c.restore();
    }
  };
  return { w: v.w, h: v.h, dessiner: (c, ...a) => { if (c.globalAlpha > 0.995 || a.length < 8) return nu(c, ...(a.length < 8 ? [0, 0, v.w, v.h, a[0], a[1], a[2] ?? v.w, a[3] ?? v.h] : a)); const t = new OffscreenCanvas(Math.max(1, Math.round(a[6])), Math.max(1, Math.round(a[7]))); nu(t.getContext('2d'), ...a.slice(0, 4), 0, 0, t.width, t.height); c.drawImage(t, ...a.slice(4)); } }; // un fondu : on cache d'abord, on rend transparent ensuite
}
