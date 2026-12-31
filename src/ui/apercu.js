// Montrer un style : sa petite vidéo quand il en a une, sinon le vrai moteur, en direct, sur la vidéo modèle.
import { TAILLE } from './scene.js'; import { image, monter } from './medias.js'; import { effet, infos, pret, SR } from './effets.js'; import { charger, variante } from './banque.js'; import { FIXES } from './styles.js'; import { E } from './base.js';
// la vidéo modèle : Aquilas, avec ce qu'il dit et quand
const DIT = [[0.05,0.14,"C'est"],[0.14,0.17,"ce"],[0.17,0.44,"qu'on"],[0.44,0.85,"appelle"],[0.85,1.57,"l'acquisition"],[1.57,1.68,"et"],[1.68,1.8,"la"],[1.8,2.61,"rétention."],[2.92,2.92,"Si"],[2.92,2.94,"tu"],[2.94,3.01,"as"],[3.01,3.04,"ce"],[3.04,3.3,"genre"],[3.3,3.4,"de"],[3.4,3.92,"problème,"],[3.92,4.07,"si"],[4.07,4.12,"tu"],[4.12,4.57,"n'arrives"],[4.57,4.73,"pas"],[4.73,4.78,"à"],[4.78,5.08,"avoir"],[5.08,5.14,"de"],[5.14,5.45,"client"],[5.45,5.55,"en"],[5.55,6.04,"freelance"],[6.04,6.12,"et"],[6.12,6.35,"tout"]];
export const MODELE = { format: 'v', disposition: 'visage', fond: 'noir', visage: true, camera: '/films-fixes/modele.mp4', duree: 6.47, g: [[0,2.8],[2.8,3.92],[3.92,6.47]], plans: [], silences: false, mots: DIT.map(([t, fin, mot]) => ({ t, fin, mot })), forts: ['acquisition', 'rétention', 'problème', 'client'],
  carteTitre: { t: 2.8, lignes: ['Zéro client ?'], sous: 'Voilà pourquoi' }, animations: [['rétention', 'Garder ses clients', 'personne'], ['problème', 'Un problème ?', 'idée'], ['client', 'Zéro client', 'boutique']].map(([m, texte, icone]) => { const t = DIT.find(x => x[2].includes(m))[0]; return { type: 'mot_cle', debut: t, fin: t + 1.4, texte, icone }; }) };
MODELE.paroles = MODELE.g;


const film = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' }), visage = { get w() { return film.videoWidth; }, get h() { return film.videoHeight; }, dessiner: (c, ...a) => c.drawImage(film, ...a) };
const vus = new Set(); let tic; const calme = matchMedia('(prefers-reduced-motion:reduce)');
const tourner = () => { for (const v of vus) { if (!v.toile.isConnected) { if (v.pose) vus.delete(v); continue; } v.pose = true; if (film.readyState > 1) v.peindre(film.currentTime); } if (!vus.size) { clearInterval(tic); tic = null; film.pause(); film.muted = true; } };
/// un aperçu vivant ; changer(style) le met à jour, ecouter() joue la voix et les effets
export function apercu(style, large = 330) {
  const c = Object.assign(document.createElement('canvas'), { width: large * 1.5, height: large * 1.5 * 16 / 9, className: 'apercu' }), x = c.getContext('2d', { alpha: false }), k = c.width / TAILLE.v[0], v = { toile: c, peindre };
  function peindre(m) { x.setTransform(k, 0, 0, k, 0, 0); image(x, MODELE, v.mt, m, m, { visage }); }
  v.changer = s => { v.mt = monter(MODELE, s); charger(v.mt.sons.map(x => x.nom)); }; v.changer(style); vus.add(v); if (!film.src) film.src = MODELE.camera; if (calme.matches) film.currentTime = 1.6; else film.play().catch(() => {}); tic ??= setInterval(tourner, 40);
  v.ecouter = () => { seul(film); film.currentTime = 0; film.play().catch(() => {}); jouerSons(v.mt.sons, 0); };
  return v;
}

// ---- les petites vidéos des styles
const filmDe = s => FIXES.some(x => x.id === s.id) ? `/films-fixes/${s.id}.mp4` : [...E.films].filter(f => f === s.id || (s.modele && f.startsWith(`pub-${s.modele}-`))).map(f => `/films/${f}.mp4`)[0];
const oeil = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: on }) => on && !calme.matches ? v.play().catch(() => {}) : v.pause()));
let entendu; const muets = () => { if (entendu) { entendu.muted = true; entendu.loop = true; entendu = null; } };
const seul = v => { couperSons(); v.muted = false; entendu = v; };
export function petitFilm(src) {
  const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'metadata', src, className: 'apercu' }); oeil.observe(v);
  v.onended = () => { muets(); if (!calme.matches) v.play().catch(() => {}); };
  return { toile: v, ecouter: () => { if (entendu === v) return muets(); seul(v); v.loop = false; v.currentTime = 0; v.play().catch(() => {}); } };
}
/// La carte d'un style : sa vidéo, ou l'aperçu en direct
export const vitrine = s => { const f = filmDe(s); return f ? petitFilm(f) : apercu(s, 216); };

// ---- jouer les effets
let ctx, dest, lecture = 0; const tampons = {}, sons = new Set(), tours = {};
export function jouerEffet(nom, vol = 1, dans = 0, ton = 1) {
  if (!infos(nom)) return; ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); if (!dest) { dest = ctx.createGain(); dest.gain.value = 0.5; dest.connect(ctx.destination); }
  const k = variante(nom, tours[nom] = (tours[nom] ?? -1) + 1), quand = ctx.currentTime + Math.max(0, dans), ici = lecture; if (pret(k)) return sonner(k, vol, quand, ton);
  charger([k]).then(() => { if (ici === lecture && (!dans || ctx.currentTime - quand < 0.1)) sonner(k, vol, quand, ton); }); // un son arrivé trop tard pour son image se tait
}
function sonner(nom, vol, quand, ton) {
  const x = effet(nom); if (!x) return; let b = tampons[nom]; if (!b) { b = ctx.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); if (pret(nom)) tampons[nom] = b; }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = ton; g.gain.value = vol; s.connect(g).connect(dest); s.start(Math.max(ctx.currentTime, quand)); sons.add(s); s.onended = () => sons.delete(s);
}
const arreter = () => { lecture++; for (const s of sons) try { s.stop(); } catch {} sons.clear(); };
export const couperSons = () => { arreter(); muets(); };
export const jouerSons = (l, depuis) => { arreter(); for (const s of l) if (s.t >= depuis) jouerEffet(s.nom, s.vol, s.t - depuis - infos(s.nom).avance / (s.ton ?? 1), s.ton); };
