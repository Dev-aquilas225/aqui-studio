// Ici tourne le dessin qu'une IA a écrit. Ce fichier vit dans un enclos : ni fichiers, ni Internet, ni le reste de l'app (voir enclos.html et la règle dans main.js).
// On lui donne un film et un instant, il rend une image. Rien d'autre ne sort.
import * as O from './outils.js'; import * as V from './encre.js';

const films = new Map(), programmes = new Map(), REGLES = { Poppins: 'MPoppins', Bricolage: 'MBricolage', Archivo: 'MArchivo', Manrope: 'MManrope', Fraunces: 'MFraunces', Caveat: 'MCaveat', Satisfy: 'MSatisfy' };
/// police('Poppins', 700, { serre, large, italique }) : ce que mettre, ecrire et mot attendent
const police = (nom = 'Poppins', gras = 700, o = {}) => ({ nom: REGLES[nom] ?? 'MPoppins', gras, ...o });
/// Le hasard et l'heure changeraient l'image d'une fois à l'autre : ici, le même instant donne toujours la même image
const calme = () => { let g = 1; Math.random = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; };

function outils(cle) {
  const sien = k => cle + ':' + k, volume = {
    decor: (k, f) => V.decor(sien(k), f), image: (k, f) => V.couche(sien(k), f), vive: (i, k, f) => V.vive(Math.max(0, Math.min(7, i | 0)), sien(k), f),
    repere: V.repere, selon: V.selon, au: V.au, sens: V.sens, plus: V.plus, moins: V.moins, fois: V.fois, vers: V.vers, unit: V.unit, croix: V.croix, long: V.long, scal: V.scal, viser: V.viser,
    peindre(c, S, o) { const A = { soleil: [0.4, 0.9, 0.35], haut: [0.8, 0.8, 0.82], bas: [0.66, 0.64, 0.64], lumiere: [0.22, 0.2, 0.17], lampe: [0, 2.4, 0], ...o.ambiance }; c.save(); c.setTransform(...S.base); V.peindre(c, S.W, S.H, { mobiles() {}, bord: 0.12, ...o, camera: { o: [0, 1.5, 3], ...o.camera }, ambiance: A }); c.restore(); },
  };
  return { borne: O.borne, L: O.L, E: O.E, P: O.P, hasard: O.hasard, flotte: O.flotte, melange: O.melange, voile: O.voile, lisible: O.lisible, surFond: O.surFond, rond: O.rond, ombre: O.ombre, sansOmbre: O.sansOmbre, halo: O.halo, dans: O.dans, poser: O.poser, saute: O.saute, icone: O.icone, mettre: O.mettre, ecrire: O.ecrire, mot: O.mot, largeur: O.largeur, compter: O.compter, police, V: volume };
}
/// Le code devient un dessin. Il ne reçoit que la boîte à outils ; le reste du navigateur lui est caché
const CACHES = ['self', 'globalThis', 'window', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'postMessage', 'setTimeout', 'setInterval', 'queueMicrotask', 'Worker', 'indexedDB', 'caches', 'navigator', 'location', 'BroadcastChannel', 'performance', 'Date'];
function programme(cle, code) {
  let p = programmes.get(cle); if (p) return p; const B = outils(cle), noms = Object.keys(B); calme();
  const r = new Function(...noms, ...CACHES, `"use strict";\n${code}\n//# sourceURL=style.js`)(...noms.map(k => B[k])); if (typeof r?.dessiner !== 'function') throw new Error("Le code doit finir par : return { dessiner(c, S) { … } }");
  if (programmes.size > 12) programmes.clear(); programmes.set(cle, p = r); return p;
}
/// La ligne fautive, pour que l'IA sache où corriger
const dire = e => { const l = /style\.js:(\d+)/.exec(e?.stack ?? '')?.[1]; return `${e?.name ?? 'Erreur'} : ${String(e?.message ?? e).slice(0, 400)}${l ? ` (ligne ${Math.max(1, l - 3)})` : ''}`; };

function moment(f, T) {
  let i = f.scenes.findIndex(x => T < x.a + x.d); if (i < 0) i = f.scenes.length - 1; const x = f.scenes[i], t = T - x.a, mots = x.mots ?? [], k = mots.findIndex(m => t < m.b), g = f.legendes.find(g => T >= g.a - 0.05 && T < g.fin), kg = g ? g.mots.findIndex(m => T < m.b) : -1, ici = mots[k];
  return { W: f.W, H: f.H, v: f.v, T, duree: f.duree, t, d: x.d, i, n: f.scenes.length, s: x.s, avant: f.scenes[i - 1]?.s ?? null, apres: f.scenes[i + 1]?.s ?? null, scenes: f.scenes, marque: f.marque, images: f.images, couleur: f.couleur, legendes: f.montre,
    dit: mots.length ? { texte: x.s.dit, mots, k: k < 0 ? mots.length : k, parle: ici && t >= ici.a - 0.03 ? 0.35 + 0.65 * Math.abs(Math.sin((t - ici.a) * 17 + k)) : 0 } : null, groupe: g ? { mots: g.mots, k: kg < 0 ? g.mots.length - 1 : kg, texte: g.mots.map(m => m.mot).join(' '), a: g.a, fin: g.fin } : null };
}
const toiles = [];
function image({ id, t, w, h, mesure }) {
  const f = films.get(id); if (!f) throw new Error('film inconnu'); const p = programme(f.cle, f.code), toile = toiles.find(x => x.width === w && x.height === h) ?? (toiles.length > 4 && toiles.shift(), toiles.push(new OffscreenCanvas(w, h)), toiles.at(-1)), c = toile.getContext('2d', { alpha: false });
  c.reset(); c.fillStyle = '#000000'; c.fillRect(0, 0, w, h); c.scale(w / f.W, h / f.H); const S = moment(f, O.borne(t, 0, Math.max(0, f.duree - 0.001))); S.base = [w / f.W, 0, 0, h / f.H, 0, 0]; p.dessiner(c, S); if (mesure) c.getImageData(0, 0, 1, 1); /* pour chronométrer, on attend que la carte graphique ait fini */ return createImageBitmap(toile);
}

let pretes; const FAIRE = {
  /// Les polices arrivent en octets : d'ici, on ne peut rien aller chercher
  async polices({ l }) { await (pretes ??= Promise.all(l.map(async ({ nom, octets, o }) => { const f = new FontFace(nom, octets, o); await f.load(); self.fonts.add(f); }))); O.oublierMises(); return {}; },
  film({ id, film }) { films.set(id, film); if (films.size > 40) films.delete(films.keys().next().value); programme(film.cle, film.code); return { volume: V.sait() }; },
  async image(d) { const image_ = await image(d); return { image: image_, rendre: [image_] }; },
  oublier({ id }) { films.delete(id); return {}; },
};
export function partir(port) { port.onmessage = async ({ data: d }) => { try { const { rendre, ...r } = await FAIRE[d.quoi](d); port.postMessage({ n: d.n, ...r }, rendre ?? []); } catch (x) { port.postMessage({ n: d.n, erreur: dire(x) }); } }; port.postMessage({ pret: true }); }
