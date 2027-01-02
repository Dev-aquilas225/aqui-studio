// Les styles de montage. Un style n'est que des réglages : le même moteur dessine tout, à l'aperçu comme dans la vidéo.
import { EFFETS, apprendre, connu, infos } from './effets.js'; import { nettoyerFond, nommerFond } from './fond.js';

export const POLICES = {
  poppins: { nom: 'Poppins', css: 'Poppins, sans-serif', gras: 900, moyen: 700 },
  georgia: { nom: 'Georgia', css: 'Georgia, "Times New Roman", serif', gras: 700, moyen: 700 },
  impact: { nom: 'Impact', css: 'Impact, "Arial Black", sans-serif', gras: 400, moyen: 400 },
  courier: { nom: 'Machine à écrire', css: '"Courier New", Courier, monospace', gras: 700, moyen: 700 },
};
export const TEXTES = {
  cartes: { nom: 'Mots-clés en carte', aide: 'Les mots importants, dans une petite carte.' },
  titres: { nom: 'Mots-clés simples', aide: 'Les mots importants, posés sur ta vidéo.' },
  editorial: { nom: 'Phrases et mot géant', aide: 'Tes phrases, avec un mot énorme au milieu.' },
  geant: { nom: 'Mots géants en haut', aide: 'Tes phrases en très gros, au-dessus de ta tête.' },
  karaoke: { nom: 'Karaoké', aide: 'Tous tes mots, un par un.' },
  aucun: { nom: 'Aucun texte', aide: 'Ta vidéo, sans rien écrit dessus.' },
};
export const MOMENTS = { noir_blanc: 'Noir et blanc', papier: 'Papier froissé' };
export const COUPES = { nette: 'Nette', flash: 'Flash de lumière', zoom: 'Petit coup de zoom' };
export const POSITIONS = { haut: 'En haut', milieu: 'Au milieu', bas: 'En bas' };
/// Ces textes écrivent tout ce que tu dis ; les autres ne montrent que les mots choisis.
export const PARLE = ['editorial', 'geant', 'karaoke'];

const BASE = {
  textes: 'cartes', police: 'poppins', majuscules: false, taille: 1, contour: false, surligne: 'couleur', position: 'bas',
  couleurs: { texte: '#f3eee6', accent: '#e88a57', fond: '#1c1b1a' }, moments: [], titre: false, coupes: 'nette', alterne: 1, rythme: 4,
  image: { contraste: 1, saturation: 1 }, sons: { texte: 'pop', coupe: 'aucun', moment: 'basse', titre: 'impact', partout: false, volume: 0.6 }, consigne: '',
};
const S = (id, nom, phrase, ideal, x) => ({ ...BASE, ...x, id, nom, phrase, ideal, auteur: 'Aquilas Dev', couleurs: { ...BASE.couleurs, ...x.couleurs }, image: { ...BASE.image, ...x.image }, sons: { ...BASE.sons, ...x.sons } });

export const FIXES = [
  S('mots_cles', 'Mots-clés', 'Les mots importants arrivent quand tu les dis, avec un petit pop.', 'Les tutos à l\'écran', {}),
  S('editorial', 'Éditorial', 'Tes phrases en gros, un mot géant au milieu, et des passages sur papier froissé.', 'Une idée, une histoire', {
    textes: 'editorial', couleurs: { texte: '#ffffff', accent: '#f8700e' }, moments: ['noir_blanc', 'papier'], sons: { volume: 0.55 } }),
  S('podcast', 'Podcast', 'Un pop à chaque groupe de mots, des plans courts, du noir et blanc et du rouge.', 'Tu racontes, tu expliques', {
    textes: 'editorial', couleurs: { texte: '#ffffff', accent: '#c4201a' }, moments: ['noir_blanc', 'papier'], alterne: 1.14, rythme: 1.8, sons: { partout: true, volume: 0.45 } }),
  S('annonce', 'Annonce', 'Un grand titre qui défile, un boum à chaque changement de plan.', 'Une annonce, un résultat', {
    textes: 'titres', couleurs: { texte: '#ffffff', accent: '#f26a12' }, titre: true, alterne: 1.24, rythme: 3, sons: { texte: 'tic', coupe: 'boum', volume: 0.7 } }),
  S('cinetique', 'Cinétique', 'Des mots géants au-dessus de ta tête, des flashs de lumière sur les coupes.', 'Une vidéo courte et rapide', {
    textes: 'geant', couleurs: { texte: '#ffffff', accent: '#f8700e' }, coupes: 'flash', alterne: 1.12, rythme: 3.2, position: 'haut', sons: { texte: 'aucun', coupe: 'souffle', volume: 0.55 } }),
  S('karaoke', 'Karaoké', 'Chaque mot s\'allume quand tu le dis. On te suit même sans le son.', 'Tout ce qui se regarde en silence', {
    textes: 'karaoke', majuscules: true, contour: true, couleurs: { texte: '#ffffff', accent: '#ffc93c', fond: '#141312' }, alterne: 1.08, rythme: 5, coupes: 'zoom', sons: { texte: 'aucun' } }),
];
export const PAR_DEFAUT = 'mots_cles';

const borne = (v, a, b, d) => { const n = typeof v === 'string' ? parseFloat(v) : v; return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
const parmi = (v, o, d) => typeof v === 'string' && Object.hasOwn(o, v) ? v : d;
/// Un texte court et propre : sans retour à la ligne, ni signe invisible qui l'écrirait à l'envers
export const mot = (v, n, d = '') => (typeof v === 'string' ? v.slice(0, 4000).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\s]+/g, ' ').trim().slice(0, n) : '') || d;
const teinte = (v, d) => /^#[0-9a-f]{6}$/i.test(v ?? '') ? v.toLowerCase() : /^#[0-9a-f]{3}$/i.test(v ?? '') ? '#' + [...v.slice(1).toLowerCase()].map(c => c + c).join('') : d;
const SONS = { ...EFFETS, aucun: 1 };

/// La musique d'un style : huit nombres et son niveau sous la voix. fichier : la vraie, choisie par la personne dans « Ma musique », jamais partagée.
const fondDe = m => { const r = nettoyerFond(m?.recette), f = /^son-[a-z0-9]+\.(mp3|m4a|wav)$/.test(m?.fichier ?? '') ? m.fichier : ''; return r || f ? { ...r ? { recette: r } : {}, nom: mot(m.nom, 40, r ? nommerFond(r) : 'Musique'), sous: borne(m.sous, 8, 26, 17), ...f ? { fichier: f } : {} } : null; };
/// Un style venu d'une IA, d'un fichier ou d'un ancien réglage : chaque valeur est vérifiée, jamais prise telle quelle.
export function nettoyerStyle(x, id) {
  const s = x && typeof x === 'object' ? x : {}, c = s.couleurs ?? {}, i = s.image ?? {}, o = s.sons ?? {}, B = BASE;
  for (const r of Object.values(o.recrees && typeof o.recrees === 'object' ? o.recrees : {}).slice(0, 6)) apprendre(r); // les sons recréés voyagent avec le style : ce ne sont que des nombres
  const son = k => typeof o[k] === 'string' && (Object.hasOwn(SONS, o[k]) || connu(o[k])) ? o[k] : B.sons[k], sons = { texte: son('texte'), coupe: son('coupe'), moment: son('moment'), titre: son('titre') }, recrees = Object.fromEntries(Object.values(sons).flatMap(k => { const r = infos(k)?.recette; return r ? [[k, r]] : []; }));
  return {
    id: /^[\w-]{1,60}$/.test(id ?? s.id ?? '') ? id ?? s.id : 'perso', nom: mot(s.nom, 24, 'Mon style'), phrase: mot(s.phrase, 130), ideal: mot(s.ideal, 60), source: mot(s.source, 200), auteur: mot(s.auteur, 24), modele: /^[\w-]{1,60}$/.test(s.modele ?? '') ? s.modele : '', perso: true, // modele : le style public dont il vient
    textes: parmi(s.textes, TEXTES, B.textes), police: parmi(s.police, POLICES, B.police), majuscules: s.majuscules === true, taille: borne(s.taille, 0.7, 1.4, 1), contour: s.contour === true,
    surligne: s.surligne === 'boite' ? 'boite' : 'couleur', position: parmi(s.position, POSITIONS, B.position),
    couleurs: { texte: teinte(c.texte, B.couleurs.texte), accent: teinte(c.accent, B.couleurs.accent), fond: teinte(c.fond, B.couleurs.fond) },
    moments: Array.isArray(s.moments) ? Object.keys(MOMENTS).filter(m => s.moments.includes(m)) : [], titre: s.titre === true, coupes: parmi(s.coupes, COUPES, B.coupes),
    alterne: borne(s.alterne, 1, 1.35, 1), rythme: borne(s.rythme, 1.2, 12, 4), image: { contraste: borne(i.contraste, 0.8, 1.35, 1), saturation: borne(i.saturation, 0, 1.6, 1) },
    sons: { ...sons, partout: o.partout === true, volume: borne(o.volume, 0, 1, B.sons.volume), ...Object.keys(recrees).length ? { recrees } : {} },
    ...fondDe(s.musique) ? { musique: fondDe(s.musique) } : {}, consigne: mot(s.consigne, 600),
  };
}
export const trouverStyle = (id, perso = []) => FIXES.find(s => s.id === id) ?? perso.find(s => s.id === id) ?? FIXES[0];
