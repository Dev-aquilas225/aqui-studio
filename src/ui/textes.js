// Tout ce qui s'écrit sur l'image : cartes, phrases, mots géants, karaoké, carte titre. Un seul moteur, réglé par le style.
import { doux } from './scene.js';
import { POLICES } from './styles.js';
const CREME = '#f3eee6', ORANGE = '#e88a57';
const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sortieDouce = t => 1 - (1 - borne(t)) ** 3;
const P = (g, t) => `${g} ${Math.round(t)}px Poppins, sans-serif`;
const poli = (s, gras, t, italique) => { const f = POLICES[s.police] ?? POLICES.poppins; return `${italique ? 'italic ' : ''}${gras ? f.gras : f.moyen} ${Math.round(t)}px ${f.css}`; };
const casse = (s, t) => s.majuscules ? String(t).toLocaleUpperCase('fr') : String(t);
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), rgba = (h, a) => `rgba(${rvb(h).join(',')},${a})`;
const clair = h => { const [r, g, b] = rvb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };

// icônes au trait, 24 × 24
export const ICONES = {
  boutique: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5', panier: 'M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01',
  téléphone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18h2', argent: 'M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M6 10h.01M18 15h.01',
  sécurité: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4', temps: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2', vidéo: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  commentaire: 'M4 4h16v12H9l-5 4z', idée: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3', étoile: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z',
  lien: 'M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.700 5.700L12 17', ordinateur: 'M3 4h18v12H3zM8 20h8M12 16v4', personne: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0', monde: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};
const chemins = {}; const chemin = n => chemins[n] ??= new Path2D(ICONES[n]);

const decoupe = (ctx, t, max) => { const r = []; for (const m of String(t).split(/ (?![?!:;»])/)) { const e = r.length ? r.at(-1) + ' ' + m : m; r.length && ctx.measureText(e).width <= max ? r[r.length - 1] = e : r.push(m); } return r; };
// même nombre de lignes, mais de longueurs proches : pas de mot tout seul en bas
const lignes = (ctx, t, max) => { let r = decoupe(ctx, t, max); for (let m = max * 0.95; r.length > 1 && m > max * 0.3; m *= 0.95) { const e = decoupe(ctx, t, m); if (e.length > r.length) break; r = e; } return r; };
const entree = (t, d, f) => Math.min(doux((t - d) / 0.28), doux((f - t) / 0.22));
const halo = h => { const [r, v, b] = rvb(h); return r * 0.299 + v * 0.587 + b * 0.114 < 90 ? '255,255,255' : '0,0,0'; }; // derrière un texte foncé, la lumière ; derrière un texte clair, l'ombre
/// La place donnée à la main : x et y en part de l'image, e = la taille. Le point (cx, cy) est le milieu de la chose
const LA = { x: 0, y: 0, e: 1 };
const placer = (ctx, W, H, p, cx, cy) => { if (!p) return; ctx.translate(cx + p.x * W, cy + p.y * H); ctx.scale(p.e, p.e); ctx.translate(-cx, -cy); };
/// Note où une chose est dessinée, pour pouvoir l'attraper avec la souris. boites.base : l'inverse du repère de départ
const noter = (ctx, boites, qui, x, y, w, h) => { if (!boites) return; const m = boites.base.multiply(ctx.getTransform()), a = m.transformPoint(new DOMPoint(x, y)), b = m.transformPoint(new DOMPoint(x + w, y + h)); boites.push({ ...qui, x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }); };
const ombre = (ctx, u, force = 1, c = '0,0,0') => { ctx.shadowColor = `rgba(${c},${Math.min(1, 0.55 * force * (c === '0,0,0' ? 1 : 1.5))})`; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 2 * u; };

// assombrit doucement derrière un texte blanc, éclaircit derrière un texte noir : il reste lisible sur tous les murs
function voile(ctx, W, H, y, h, a, c) {
  if (a <= 0.01) return; const m = 0.15 * H, g = ctx.createLinearGradient(0, y - m, 0, y + h + m), k = m / (h + 2 * m);
  g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(k, `rgba(${c},${a})`); g.addColorStop(1 - k, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, y - m, W, h + 2 * m);
}
// la ligne où se pose le bas du texte : au-dessus de la bulle, sous le menton ou en bas, jamais sous les boutons de TikTok
const ligneBasse = (W, H, nom, marge) => H > W ? { visage: 1590, cote: 1140, ecran: 1560 }[nom] ?? 1226 : marge ? H * 0.7 : H * 0.93;

// ---------------------------------------------------------------- cartes et mots simples
function dessinerAnims(ctx, W, H, t, mt, debout, images, boites) {
  const u = Math.min(W, H) / 1080, V = H > W, s = mt.style, nu = s.textes === 'titres', C = s.couleurs, z = s.taille, F = nu ? 'rgba(0,0,0,0)' : rgba(C.fond, 0.9), dessus = a => a.type !== 'image' && (a.libre || a.place); // ce que tu as placé toi-même passe devant les images
  for (const a of [...mt.anims.filter(a => !dessus(a)), ...mt.anims.filter(dessus)]) {
    if (t < a.debut || t > a.fin) continue;
    if (a.type === 'image') { dessinerImage(ctx, W, H, t, a, images, boites); continue; }
    const L0 = a.place?.[V ? 'v' : 'h'] ?? LA, k = entree(t, a.debut, a.fin), nom = mt.ou(a.debut + 0.01), marge = !V && debout && nom === 'visage'; // en large, à côté de la personne filmée debout
    const cx = V ? W / 2 : marge ? 312 : nom === 'cote' ? 32 + 608 : nom === 'visage' ? W / 2 : W * 0.42, enHaut = V && nom === 'visage' && s.position === 'haut', bas = enHaut ? 0.255 * H : ligneBasse(W, H, nom, marge); // en haut = au-dessus de la tête, et un texte long descend au lieu de sortir de l'image
    ctx.save(); ctx.globalAlpha = k; ctx.translate(cx + L0.x * W, bas + L0.y * H + (1 - k) * (nu ? 10 : 34) * u); const e = nu ? 1.12 - 0.12 * sortieDouce((t - a.debut) / 0.2) : 0.94 + 0.06 * k; ctx.scale(e, e); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const poser = (w, h, px, py, r) => { if (marge) { const q = Math.min(0.8, 580 / (w + 2 * px)); ctx.scale(q, q); } if (enHaut) ctx.translate(0, Math.max(0, 0.11 * H + h + 2 * py - bas)); ctx.translate(0, -h / 2 - py); ctx.scale(L0.e, L0.e); noter(ctx, boites, { genre: 'texte', o: a.de }, -w / 2 - px, -h / 2 - py, w + 2 * px, h + 2 * py); if (nu) { const R = Math.max(w, 300 * u) * 0.75, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${halo(C.texte)},.42)`); g.addColorStop(1, `rgba(${halo(C.texte)},0)`); ctx.save(); ctx.scale(1, Math.min(1, (h + 90 * u) / R)); ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore(); ombre(ctx, u, 1.5, halo(C.texte)); } else { ctx.fillStyle = F; ctx.beginPath(); ctx.roundRect(-w / 2 - px, -h / 2 - py, w + 2 * px, h + 2 * py, r); ctx.fill(); } };
    if (a.type === 'accroche' || (a.libre && a.texte != null && !a.icone)) { // un texte libre va à la ligne
      const T = (a.type === 'accroche' ? 78 : nu ? 96 : 72) * u * z; ctx.font = poli(s, 1, T); const l = lignes(ctx, casse(s, a.texte), V ? 860 * u : marge ? 620 : 1500 * u), h = l.length * T * 1.13 + (a.sous_texte ? 62 * u : 0), w = Math.max(...l.map(x => ctx.measureText(x).width), (a.type === 'accroche' ? 300 : 120) * u);
      poser(w, h, 46 * u, 34 * u, 34 * u); ctx.fillStyle = C.texte; l.forEach((x, i) => ctx.fillText(x, 0, -h / 2 + (i + 0.5) * T * 1.13));
      if (a.sous_texte) { ctx.fillStyle = C.accent; ctx.font = poli(s, 0, 38 * u); ctx.fillText(a.sous_texte, 0, h / 2 - 22 * u); }
    } else if (a.type === 'etapes') {
      ctx.font = poli(s, 0, 44 * u); const vus = a.etapes, w = Math.max(...vus.map(x => ctx.measureText(x.texte).width)) + 78 * u, h = Math.max(1, vus.reduce((q, x) => q + doux((t - x.t) / 0.3), 0)) * 66 * u; // la carte grandit à chaque étape
      poser(w, h, 34 * u, 24 * u); ctx.textAlign = 'left';
      vus.forEach((x, i) => { const p = i ? doux((t - x.t) / 0.3) : 1; if (p <= 0) return; ctx.globalAlpha = k * p; const y = -h / 2 + (i + 0.5) * 66 * u; ctx.fillStyle = C.accent; ctx.fillText(i + 1, -w / 2, y); ctx.fillStyle = C.texte; ctx.fillText(x.texte, -w / 2 + 62 * u + (1 - p) * 24 * u, y); });
    } else {
      const T = (nu ? 96 : 72) * u * z, n = casse(s, a.type === 'compteur' ? (a.valeur * doux((t - a.debut) / 0.8)).toLocaleString('fr-FR', { maximumFractionDigits: a.valeur % 1 ? 1 : 0 }) + (a.suffixe ? ' ' + a.suffixe : '') : a.texte);
      ctx.font = poli(s, 1, T); const ic = ICONES[a.icone] ? 84 * u * z : 0, w0 = ctx.measureText(n).width + ic, fit = Math.min(1, (V ? 900 * u : 1400 * u) / w0), w = Math.max(w0, 160 * u); let ws = 0;
      if (a.sous_texte) { ctx.font = poli(s, 0, 32 * u); ws = ctx.measureText(a.sous_texte).width; }
      if (fit < 1) ctx.scale(fit, fit);
      const L = Math.max(w, ws), hm = T * 1.17, h = hm + (a.sous_texte ? 44 * u : 0); poser(L, h, 38 * u, 20 * u);
      if (a.sous_texte) { ctx.fillStyle = C.accent; ctx.fillText(a.sous_texte, 0, -h / 2 + 20 * u); }
      ctx.font = poli(s, 1, T); ctx.fillStyle = C.texte; ctx.fillText(n, ic / 2, h / 2 - hm / 2);
      if (ic) { const q = 64 * u * z; ctx.save(); ctx.translate(-w0 / 2, h / 2 - hm / 2 - q / 2); ctx.scale(q / 24, q / 24); ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(chemin(a.icone)); ctx.restore(); }
    }
    ctx.restore();
  }
}
// une image à toi : plein écran, ou dans un cadre au-dessus
function dessinerImage(ctx, W, H, t, a, images, boites) {
  const i = images?.[a.nom]; if (!i) return; const k = entree(t, a.debut, a.fin), V = H > W, p = (t - a.debut) / Math.max(0.5, a.fin - a.debut), z = 1 + 0.06 * p, u = Math.min(W, H) / 1080, L0 = a.place?.[V ? 'v' : 'h'], qui = { genre: 'image', o: a.de }; ctx.save(); ctx.globalAlpha = k;
  if (a.cadre === 'plein') { const q0 = Math.max(W / i.width, H / i.height), q = q0 * z; placer(ctx, W, H, L0, W / 2, H / 2); noter(ctx, boites, qui, (W - i.width * q0) / 2, (H - i.height * q0) / 2, i.width * q0, i.height * q0); ctx.drawImage(i, (W - i.width * q) / 2, (H - i.height * q) / 2, i.width * q, i.height * q); }
  else {
    const mw = (V ? 0.84 : 0.5) * W, mh = (V ? 0.36 : 0.6) * H, q = Math.min(mw / i.width, mh / i.height), w = i.width * q, h = i.height * q, x = V ? (W - w) / 2 : W * 0.06, y = (V ? 0.1 * H : 0.2 * H) + (mh - h) / 2 + (1 - k) * 40 * u; placer(ctx, W, H, L0, x + w / 2, y + h / 2); noter(ctx, boites, qui, x, y, w, h);
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40 * u; ctx.shadowOffsetY = 14 * u; ctx.beginPath(); ctx.roundRect(x, y, w, h, 28 * u); ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip(); ctx.drawImage(i, x - w * (z - 1) / 2, y - h * (z - 1) / 2, w * z, h * z);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- phrases : un mot énorme entre deux petites lignes
const SERIF = '"New York", Georgia, "Times New Roman", serif';
function zoneBloc(W, H, dessus, moment, debout) {
  const V = H > W;
  if (moment === 'papier') return V ? [0.07 * W, 0.93 * W, 0.135 * H, 0.375 * H] : [0.05 * W, 0.46 * W, 0.2 * H, 0.8 * H];
  if (V) return dessus ? [0.07 * W, 0.93 * W, 0.1 * H, 0.265 * H] : [0.07 * W, 0.93 * W, 0.6 * H, 0.765 * H];
  return [0.045 * W, (debout ? 0.33 : 0.36) * W, 0.28 * H, 0.72 * H];
}
function composition(ctx, W, H, b, s, moment, debout) { // la mise en page ne dépend pas du temps : calculée une fois par bloc
  const enHaut = s.textes === 'geant' || s.position === 'haut', cle = `${W}x${H}${moment ?? ''}${debout ? 'd' : ''}${enHaut ? 'h' : ''}`; b.pages ??= {}; if (b.pages[cle]) return b.pages[cle];
  const geant = s.textes === 'geant', V = H > W, [x0, x1, y0, y1] = zoneBloc(W, H, enHaut, moment, debout), large = x1 - x0, haut = y1 - y0, [ga, gb] = b.gros, r = b.graine, n = b.mots.length;
  const serre = s.police === 'poppins' ? -0.045 : -0.01, dit = b.mots.map(m => casse(s, m.mot));
  const ligne = (i, j, T, gras, police, ital) => { ctx.font = police ?? poli(s, gras, T, ital); ctx.letterSpacing = (police ? 0 : serre * T).toFixed(1) + 'px'; let x = 0; const m = []; for (let k = i; k < j; k++) { const l = ctx.measureText(dit[k]).width; m.push({ k, x, l }); x += l + (police ? 0.25 : 0.24) * T; } ctx.letterSpacing = '0px'; return { mots: m, l: m.length ? m.at(-1).x + m.at(-1).l : 0, T, font: ctx.font, serre: police ? 0 : serre * T }; };
  const replier = (i, j, T, gras, police, ital) => { if (i >= j) return []; const l = ligne(i, j, T, gras, police, ital); if (l.l <= large || j - i === 1) return [l]; let m = i + 1, e = Infinity; for (let k = i + 1; k < j; k++) { const d = Math.abs(ligne(i, k, T, gras, police, ital).l - ligne(k, j, T, gras, police, ital).l); if (d < e) { e = d; m = k; } } return [ligne(i, m, T, gras, police, ital), ligne(m, j, T, gras, police, ital)]; };
  const cent = ligne(ga, gb, 100, 1).l; let G = Math.min((V ? 0.2 * W : 0.15 * H) * s.taille, 100 * (moment === 'papier' ? 0.8 : 0.9) * large / Math.max(1, cent)), rang, lg, pad, h;
  for (let e = 0; e < 7; e++) {
    const p = borne(G * (geant ? 0.46 : 0.4), 46 * Math.min(W, H) / 1080, 84 * Math.min(W, H) / 1080), pap = moment === 'papier' ? `italic 400 ${Math.round(p * 1.15)}px ${SERIF}` : null; pad = moment === 'papier' ? 0.18 * G : 0;
    lg = ligne(ga, gb, G, 1); const av = replier(0, ga, p, 0, null, geant && r % 3 === 0), ap = replier(gb, n, p, 0, pap, geant && r % 3 === 1); rang = []; h = 0;
    for (const l of av) { h += l.T * 0.95; rang.push({ ...l, y: h, role: 'a' }); h += l.T * 0.22; }
    h += pad + G * 0.76; rang.push({ ...lg, y: h, role: 'g' }); h += pad + G * 0.16;
    for (const l of ap) { h += l.T * 0.98; rang.push({ ...l, y: h, role: 'c' }); h += l.T * 0.2; }
    if (h <= haut) break; G *= Math.max(0.7, 0.96 * haut / h);
  }
  const Y = moment === 'papier' && V ? y1 - h : geant || (enHaut && V) ? y0 + (haut - h) * 0.8 : V ? y0 + Math.min(0.3 * (haut - h), 0.04 * H) : y0 + (haut - h) / 2, cx = (x0 + x1) / 2, gx = borne(cx - lg.l / 2, x0, Math.max(x0, x1 - lg.l));
  for (const l of rang) { if (l.role === 'g') { l.x = gx; continue; } const g = moment === 'papier' ? l.role === 'a' : (l.role === 'a' ? r % 2 === 0 : r % 2 === 1); l.x = borne(g ? gx + 0.01 * lg.l : gx + lg.l - l.l, x0, Math.max(x0, x1 - l.l)); }
  const page = { rang: rang.map(l => ({ ...l, y: Y + l.y })), haut: Y, h, bande: moment === 'papier' ? { x: V ? 0 : gx - 0.02 * W, l: V ? Math.min(W, gx + lg.l + 0.05 * W) : lg.l + 0.04 * W, y: Y + rang.find(l => l.role === 'g').y - G * 0.86, h: G * 1.16 } : null };
  return b.pages[cle] = page;
}
function dessinerBloc(ctx, W, H, t, mt, debout, lieu, boites) {
  const s = mt.style, b = mt.blocs.find(b => t >= b.debut && t < b.fin); if (!b || mt.ou(t) !== 'visage' || mt.titre && t >= mt.titre.debut - 0.05 && t < mt.titre.fin) return;
  const mo = b.moment, u = Math.min(W, H) / 1080, geant = s.textes === 'geant', p = composition(ctx, W, H, b, s, mo, debout), C = s.couleurs, fin = borne((b.fin - t) / 0.07); ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const g0 = Math.min(...p.rang.map(l => l.x)), g1 = Math.max(...p.rang.map(l => l.x + l.l)), cx = (g0 + g1) / 2, cy = p.haut + p.h / 2, L0 = mo === 'papier' ? null : lieu, { y: dy, e: k0 } = L0 ?? LA; // sur le papier, les mots restent au-dessus de la photo
  if (!mo || mo === 'noir_blanc') voile(ctx, W, H, cy + dy * H - p.h * k0 / 2, p.h * k0, (geant ? 0.14 : 0.24) * Math.min(1, (t - b.debut) / 0.15) * fin, halo(C.texte)); placer(ctx, W, H, L0, cx, cy); noter(ctx, boites, { genre: 'phrase', o: b, fixe: mo === 'papier' }, g0, p.haut, g1 - g0, p.h);
  if (p.bande) { const g = b.mots[b.gros[0]].t, q = sortieDouce((t - Math.max(b.debut, g - 0.16)) / 0.24); if (q > 0) { ctx.globalAlpha = fin; ctx.fillStyle = C.accent; ctx.fillRect(p.bande.x, p.bande.y, p.bande.l * q, p.bande.h); } }
  for (const l of p.rang) {
    ctx.font = l.font; ctx.letterSpacing = l.serre.toFixed(1) + 'px';
    for (const m of l.mots) {
      const x = b.mots[m.k], q = t - x.t; if (q < 0) continue; const gros = l.role === 'g'; ctx.save(); ctx.globalAlpha = (0.32 + 0.68 * borne(q / (gros ? 0.12 : 0.2))) * fin;
      const X = l.x + m.x, e = gros ? 1 + 0.1 * (1 - sortieDouce(q / 0.22)) : 1; ctx.translate(X + m.l / 2, l.y - l.T * 0.3); ctx.scale(e, e); ctx.translate(-m.l / 2, l.T * 0.3);
      if (mo !== 'papier') ombre(ctx, u, geant ? 0.7 : 1, halo(mo === 'noir_blanc' && gros ? C.accent : C.texte));
      if (gros && geant && x.fort) { const g = ctx.createLinearGradient(0, -l.T * 0.7, 0, l.T * 0.1); g.addColorStop(0, C.accent); g.addColorStop(1, eclaircir(C.accent, 0.25)); ctx.fillStyle = g; }
      else ctx.fillStyle = mo === 'papier' ? (gros ? surClair(C.accent) : '#161514') : mo === 'noir_blanc' && gros ? C.accent : C.texte;
      ctx.fillText(casse(s, x.mot), 0, 0); ctx.restore();
    }
  }
  ctx.restore();
}
/// blanc sur une couleur soutenue, noir sur une couleur claire (jaune, crème)
const surClair = h => { const [r, v, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + v * 0.587 + b * 0.114 > 165 ? '#161514' : '#ffffff'; };
const eclaircir = (h, k) => '#' + rvb(h).map(c => Math.round(c + (255 - c) * k).toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- karaoké : tous les mots, celui qu'on entend s'allume
function dessinerKaraoke(ctx, W, H, t, mt, debout, lieu, boites) {
  const b = mt.blocs.find(b => t >= b.debut && t < b.fin); if (!b || mt.titre && t >= mt.titre.debut && t < mt.titre.fin) return;
  const s = mt.style, V = H > W, u = Math.min(W, H) / 1080, C = s.couleurs, T = 92 * u * s.taille, nom = mt.ou(t), max = V ? 0.86 * W : 0.6 * W; ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = poli(s, 1, T); const esp = (s.contour ? 0.36 : 0.27) * T, m = b.mots.map(x => ({ ...x, dit: casse(s, x.mot) })), l = [[]]; let x = 0;
  for (const w of m) { w.l = ctx.measureText(w.dit).width; if (x && x + w.l > max) { l.push([]); x = 0; } w.x = x; x += w.l + esp; l.at(-1).push(w); }
  const pas = T * 1.2, h = l.length * pas, y0 = nom === 'visage' || nom === 'ecran' ? { haut: 0.15 * H, milieu: (H - h) / 2, bas: (V ? 0.735 : 0.9) * H - h }[s.position] : ligneBasse(W, H, nom, false) - h + (V ? 20 * u : 0), actif = m.findLast(w => t >= w.t) ?? m[0], pleine = Math.max(...l.map(r => r.at(-1).x + r.at(-1).l)), fit = Math.min(1, max / pleine), cx = V || debout || nom === 'visage' ? W / 2 : W * 0.42; placer(ctx, W, H, lieu, cx, y0 + h / 2); noter(ctx, boites, { genre: 'phrase', o: b }, cx - pleine * fit / 2, y0, pleine * fit, h);
  l.forEach((r, i) => { const L = r.at(-1).x + r.at(-1).l, gx = cx - L * fit / 2, y = y0 + (i + 0.5) * pas;
    for (const w of r) {
      const on = w === actif, e = (on ? 1 + Math.min(0.12, 0.16 * T / w.l) * (0.25 + 0.75 * (1 - Math.abs(borne((t - w.t) / 0.16) * 2 - 1))) : 1) * fit; ctx.save(); ctx.translate(gx + (w.x + w.l / 2) * fit, y); ctx.scale(e, e);
      if (on && s.surligne === 'boite') { ctx.fillStyle = C.accent; ctx.beginPath(); ctx.roundRect(-w.l / 2 - 0.14 * T, -T * 0.6, w.l + 0.28 * T, T * 1.16, T * 0.2); ctx.fill(); }
      if (s.contour) { ctx.strokeStyle = C.fond; ctx.lineWidth = T * 0.17; ctx.strokeText(w.dit, -w.l / 2, 0); } else if (!(on && s.surligne === 'boite')) ombre(ctx, u, 1.4);
      ctx.fillStyle = on ? s.surligne === 'boite' ? clair(C.accent) ? '#161514' : '#ffffff' : C.accent : C.texte; ctx.fillText(w.dit, -w.l / 2, 0); ctx.restore();
    } });
  ctx.restore();
}

// ---------------------------------------------------------------- carte titre : les lettres défilent, puis se posent
function dessinerTitre(ctx, W, H, t, mt, lieu, boites) {
  const T = mt.titre, L0 = lieu ?? LA; if (!T || t < T.debut || t >= T.fin) return; const s = mt.style, u = Math.min(W, H) / 1080, q = t - T.debut, d = T.fin - T.debut, A = s.couleurs.accent; ctx.save();
  const sort = doux((q - (d - 0.22)) / 0.22); if (sort > 0) { ctx.beginPath(); ctx.rect(0, 0, W, H * (1 - sort)); ctx.clip(); }
  const g = ctx.createLinearGradient(0, H, W, 0), [r, v, b] = rvb(A); g.addColorStop(0, `rgb(${r * 0.18 | 0},${v * 0.12 | 0},${b * 0.12 | 0})`); g.addColorStop(0.45, A); g.addColorStop(1, eclaircir(A, 0.28)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; const f = Math.min(0.85, d * 0.4), l = T.lignes.map(x => String(x).toLocaleUpperCase('fr'));
  if (q < f) { const G = (H > W ? 0.24 * W : 0.3 * H); ctx.font = poli(s, 1, G); const L = ctx.measureText(l.join(' ')).width, p = q / f; ctx.textAlign = 'left'; ctx.fillText(l.join(' '), W * 0.75 - (L + W * 0.25) * p, H * (0.5 + L0.y)); }
  else {
    const k = sortieDouce((q - f) / 0.28); let G = 118 * u; ctx.textAlign = 'center'; ctx.font = poli(s, 1, G); const L = Math.max(...l.map(x => ctx.measureText(x).width)), m = 0.8 * W; if (L > m) G *= m / L; ctx.font = poli(s, 1, G); ctx.globalAlpha = k; ctx.translate(W * (0.5 + L0.x), H * (0.5 + L0.y)); ctx.scale((1.14 - 0.14 * k) * L0.e, (1.14 - 0.14 * k) * L0.e); noter(ctx, boites, { genre: 'titre' }, -Math.min(L, m) / 2, -l.length * G * 0.58, Math.min(L, m), l.length * G * 1.16 + (T.sous ? G * 0.6 : 0));
    l.forEach((x, i) => ctx.fillText(x, 0, (i - (l.length - 1) / 2) * G * 1.16)); if (T.sous) { ctx.font = poli(s, 0, G * 0.36); ctx.globalAlpha = k * doux((q - f - 0.15) / 0.25); ctx.fillText(T.sous, 0, (l.length / 2) * G * 1.16 + G * 0.36); }
    const e = sortieDouce((q - f - 0.1) / 0.3), X = Math.min(L, m) / 2 + 36 * u; ctx.globalAlpha = k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round'; const y = G * 0.7; ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(X + 0.45 * 2 * y * e, y - 2 * y * e); ctx.stroke();
  }
  ctx.restore();
}
// un flash de lumière chaude, juste sur la coupe
export function dessinerEclat(ctx, W, H, q, accent) {
  const p = borne(q / 0.3), a = Math.sin(Math.PI * Math.min(1, p * 1.25 + 0.12)) * 0.8; if (a <= 0.01) return; ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a; const x = W * (-0.4 + 1.5 * p), g = ctx.createLinearGradient(x, 0, x + W * 0.95, H * 0.25);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, rgba(accent, 0.75)); g.addColorStop(0.5, '#ffe2a8'); g.addColorStop(0.68, rgba(eclaircir(accent, 0.3), 0.8)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}

/// lieux : les places données à la main aux phrases et au titre ; boites : si on le donne, tout ce qui est dessiné s'y note
export function dessinerTextes(ctx, W, H, t, mt, { debout = false, images, lieux, boites } = {}) {
  if (mt.style.textes === 'karaoke') dessinerKaraoke(ctx, W, H, t, mt, debout, lieux?.phrases, boites); else if (mt.blocs.length) dessinerBloc(ctx, W, H, t, mt, debout, lieux?.phrases, boites);
  dessinerAnims(ctx, W, H, t, mt, debout, images, boites); dessinerTitre(ctx, W, H, t, mt, lieux?.titre, boites);
}
export function dessinerMarque(ctx, W, H, texte, sombre, lieu, boites) { if (!texte) return; const u = Math.min(W, H) / 1080, y = (H > W ? 84 : 40) * u; ctx.save(); ctx.font = P(700, 30 * u); const l = ctx.measureText(texte).width; placer(ctx, W, H, lieu, W - 44 * u - l / 2, y + 17 * u); noter(ctx, boites, { genre: 'marque' }, W - 44 * u - l, y - 4 * u, l, 42 * u); ctx.textAlign = 'right'; ctx.textBaseline = 'top'; if (!sombre) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 10 * u; } ctx.fillStyle = sombre ? '#1c1b1a' : CREME; ctx.fillText(texte, W - 44 * u, y); ctx.restore(); }

export function dessinerMiniature(ctx, W, H, image, { titre = [], surtitre = '', orange = '' }) {
  const u = Math.min(W, H) / 1080, k = Math.max(W / image.w, H / image.h), w = image.w * k, h = image.h * k; image.dessiner(ctx, 0, 0, image.w, image.h, (W - w) / 2, (H - h) * 0.42, w, h);
  const g = ctx.createLinearGradient(0, H * 0.42, 0, H); g.addColorStop(0, 'rgba(28,27,26,0)'); g.addColorStop(0.55, 'rgba(28,27,26,.78)'); g.addColorStop(1, 'rgba(28,27,26,.95)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; let T = 132 * u; const max = W - 160 * u;
  ctx.font = P(900, T); const l = titre.filter(Boolean); const large = Math.max(1, ...l.map(x => ctx.measureText(x).width)); if (large > max) T *= max / large;
  const y0 = (H > W ? H * 0.78 : H * 0.88) - (l.length - 1) * T * 1.04; ctx.font = P(600, 54 * u); ctx.fillStyle = CREME; ctx.fillText(surtitre, 80 * u, y0 - T * 1.02);
  ctx.font = P(900, T); const net = m => m.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  l.forEach((li, i) => { let x = 80 * u; for (const m of li.split(' ')) { ctx.fillStyle = orange && net(m) === net(orange) ? ORANGE : CREME; ctx.fillText(m, x, y0 + i * T * 1.04); x += ctx.measureText(m + ' ').width; } });
}
