// Faire vivre les vidéos animées à l'écran : neuf petites à la fois sans fatiguer l'ordinateur, ou une seule en grand avec son son.
import { dessiner } from './film.js'; import { SR } from '../effets.js';
const calme = matchMedia('(prefers-reduced-motion:reduce)');

/// Des cartes vivantes. Celle qu'on survole passe avant les autres ; une carte hors de l'écran dort
export function vivantes() {
  const l = new Set(); let tic = 0, rang = 0, vivant = true; const oeil = new IntersectionObserver(e => { for (const { target, isIntersecting } of e) for (const v of l) if (v.toile === target) v.la = isIntersecting; });
  const peindre = (v, t) => { const x = v.ctx, k = v.toile.width / v.film.W; x.setTransform(k, 0, 0, k, 0, 0); dessiner(x, v.film, v.film.duree ? t % v.film.duree : 0); };
  const x0 = v => { const k = v.toile.width / v.film.W; v.ctx.setTransform(k, 0, 0, k, 0, 0); if (v.film.cadre) v.ctx.drawImage(v.film.cadre, 0, 0, v.film.W, v.film.H); }; // l'image d'un style dessiné arrive après coup
  const tour = () => {
    if (!vivant) return; tic = requestAnimationFrame(tour); const t = performance.now(), la = [...l].filter(v => v.la), une = la.find(v => v.vive); if (!la.length || document.hidden) return; if (une) { une.t += Math.min(0.1, (t - une.vu) / 1000); une.vu = t; peindre(une, une.t); }
    for (let i = 0; i < la.length && performance.now() - t < 7; i++) { const v = la[rang++ % la.length]; if (v === une || v.fixe || t - v.vu < 55) continue; v.t += Math.min(0.25, (t - v.vu) / 1000); v.vu = t; peindre(v, v.t); }
  };
  return {
    /// t0 : où commencer, pour que les neuf ne soient pas toutes au même endroit. fixe : ne bouge que sous la souris
    poser(film, large, t0 = 0, fixe) { const c = Object.assign(document.createElement('canvas'), { width: large, height: Math.round(large * film.H / film.W) }), v = { toile: c, film, ctx: c.getContext('2d', { alpha: false }), t: t0, vu: performance.now(), la: false, vive: false, fixe }; l.add(v); oeil.observe(c); film.surImage = () => { if (vivant && (fixe || !v.la) && !v.vive) { x0(v); } }; peindre(v, t0); if (!calme.matches) { c.onpointerenter = () => { v.vive = true; v.vu = performance.now(); }; c.onpointerleave = () => { v.vive = false; if (fixe) peindre(v, v.t = t0); }; tic ||= requestAnimationFrame(tour); } return v; },
    fermer() { vivant = false; cancelAnimationFrame(tic); oeil.disconnect(); l.clear(); },
  };
}
/// Le son d'un film, prêt à partir de n'importe où. voies : [gauche, droite]
export function jouerSon() {
  let ctx, tampon, source, a0 = 0, de = 0; const taire = () => { if (source) { source.onended = null; try { source.stop(); } catch {} source = null; } };
  return {
    charger(voies) { ctx ??= new AudioContext({ sampleRate: SR }); const b = ctx.createBuffer(2, Math.max(1, voies[0].length), SR); b.copyToChannel(voies[0], 0); b.copyToChannel(voies[1], 1); tampon = b; },
    partir(t) { taire(); de = t; ctx ??= new AudioContext({ sampleRate: SR }); ctx.resume(); a0 = ctx.currentTime + 0.03; if (tampon && t < tampon.duration) { source = ctx.createBufferSource(); source.buffer = tampon; source.connect(ctx.destination); source.start(a0, t); } },
    get t() { return ctx ? de + Math.max(0, ctx.currentTime - a0) : de; }, taire, fermer() { taire(); ctx?.close().catch(() => {}); ctx = null; tampon = null; },
  };
}
