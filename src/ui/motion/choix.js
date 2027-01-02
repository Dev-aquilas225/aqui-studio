// Un style animé choisi : un des neuf, ou un à soi. Ici, de quoi le nommer, le montrer et le faire entendre, partout de la même façon.
import { E, enClair } from '../base.js'; import { musiqueDe, wavDe } from '../sons.js'; import { nettoyerFond, nommerFond } from '../fond.js';
import { STYLES, dessiner } from './film.js'; import { EXEMPLES, MODELES } from './exemples.js'; import { jouerSon } from './lecteur.js'; import { bandeSon, filmDe } from './sortie.js';

/// { style : le modèle, propre : ses réglages quand il est à soi }
export const choixDe = s => s.perso || s.auteur !== 'Aquilas Dev' || !Object.hasOwn(STYLES, s.id) ? { style: s.base, propre: s } : { style: s.id };
export const lequel = id => { if (Object.hasOwn(STYLES, id ?? '')) return { style: id }; const v = E.anims.find(v => v.id === id); return v ? { style: v.base, propre: v } : { style: 'cahier' }; };
export const nomDe = c => c.propre?.nom ?? STYLES[c.style].nom, idDe = c => c.propre?.id ?? c.style;
/// Ce qu'on montre d'un style : son propre déroulé s'il en a un, sinon l'exemple de son modèle
export const scenesDe = c => c.propre?.libre ? c.propre.libre.exemple : c.propre?.deroule?.length ? c.propre.deroule.filter(k => MODELES[k]).map(k => ({ type: k, ...MODELES[k] })) : EXEMPLES[c.style].scenes;
const enFilm = (c, format, { scenes, exact, effets } = {}) => filmDe({ ...c, format, scenario: { scenes: scenes ?? scenesDe(c) }, marque: { nom: 'Ta marque' }, effets }, {}, exact);
export const exemple = (c, format, o) => { const f = enFilm(c, format, o); return f.scenes.length ? f : enFilm({ ...c }, format, { scenes: EXEMPLES[c.style].scenes }); };

const celle = ({ style, propre }) => { const r = nettoyerFond(STYLES[style].musique), m = propre?.musique; return m ? { id: 'motion-' + propre.id, musique: m } : { id: 'motion-' + style, musique: { recette: r, nom: `${STYLES[style].nom}, ${nommerFond(r)}` } }; };
/// La musique du style, gardée pour une vidéo : la sienne, sinon celle de son modèle
export const musiqueStyle = async c => { const m = await musiqueDe(celle(c)) ?? await musiqueDe(celle({ style: c.style })); if (m) delete m.sous; return m; };
const composees = new Map();
/// La même, le temps d'un aperçu : rien ne s'ajoute à sa bibliothèque
async function pourApercu(c) { const { musique: m } = celle(c); if (m.fichier && (await studio.musiques()).some(x => x.nom === m.fichier)) return { nom: m.fichier, commune: true }; const r = m.recette ?? celle({ style: c.style }).musique.recette, k = JSON.stringify(r); if (!composees.has(k)) { if (composees.size > 6) composees.clear(); composees.set(k, await wavDe(r)); } return { octets: composees.get(k) }; }
export const sonDe = async (c, film, { sien = true } = {}) => { const musique = await pourApercu(sien ? c : { ...c, propre: c.propre && { ...c.propre, musique: c.propre.musique?.recette ? { ...c.propre.musique, fichier: undefined } : undefined } }).catch(e => { console.warn('musique :', enClair(e)); return null; }); return bandeSon('', { ...c, ...musique ? { musique } : {} }, film); };

/// Un style qui tourne en grand, avec son son quand on le demande. Il s'arrête de lui-même quand il quitte l'écran
export function enScene(c, format, { ech = 0.5, surSon = () => {}, ...o } = {}) {
  let film = exemple(c, format, o), vivant = true, t0 = performance.now(), sonne = false, n = 0, vu = false, fige = 0; const toile = Object.assign(document.createElement('canvas'), { className: 'apercu' }), x = toile.getContext('2d', { alpha: false }), son = jouerSon();
  const mesurer = () => { toile.width = Math.round(film.W * ech); toile.height = Math.round(film.H * ech); }; mesurer(); const temps = () => sonne ? son.t : (performance.now() - t0) / 1000, taire = () => { if (sonne) { t0 = performance.now() - son.t * 1000; sonne = false; } n++; son.taire(); surSon(false); };
  const tour = () => { if (!vivant) return; if (!toile.isConnected) { if (vu) return v.fermer(); } else vu = true; requestAnimationFrame(tour); if (document.hidden && !sonne) return; let t = temps(); if (t >= film.duree + 0.4) { t = 0; if (sonne) son.partir(0); else t0 = performance.now(); } fige = t; x.setTransform(ech, 0, 0, ech, 0, 0); dessiner(x, film, t); };
  const v = { toile, get film() { return film; }, get t() { return fige; }, get sonne() { return sonne; }, taire, aller: t => { if (sonne) son.partir(t); else t0 = performance.now() - t * 1000; },
    async ecouter() { if (sonne) return taire(); const ici = ++n; surSon(true); try { const b = await sonDe(c, film); if (ici !== n || !vivant) return; son.charger(b); son.partir(0); sonne = true; } catch (e) { surSon(false); throw e; } },
    changer(c2, o2) { c = c2; if (o2) o = { ...o, ...o2 }; const t = temps(), jouait = sonne; if (jouait) taire(); film = exemple(c, format, o); mesurer(); t0 = performance.now() - Math.min(t, film.duree - 0.1) * 1000; },
    fermer() { vivant = false; son.fermer(); } };
  tour(); return v;
}
