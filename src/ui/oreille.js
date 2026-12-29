// Ce que la dictée entend et comment elle l'écrit. Rien que des calculs : tout s'essaie sans micro.
import { energie, PAS } from './silences.js';

/// Où est la voix dans ce son ? { debut, fin, voix, pause } en secondes, ou rien si personne ne parle
export function voixDans(son, sr) {
  const db = energie(son, sr); if (db.length < 20) return null;
  const tri = Float32Array.from(db).sort(), fond = tri[Math.floor(tri.length * 0.05)], haut = tri[Math.floor(tri.length * 0.95)];
  if (haut < -58 || haut < fond + 9) return null; // un bruit régulier (ventilateur, souffle) n'est pas une voix
  const seuil = Math.max(-60, Math.min(fond + 10, haut - 15)); let a = -1, b = -1, n = 0, suite = 0;
  for (let i = 0; i < db.length; i++) { suite = db[i] > seuil ? suite + 1 : 0; if (suite === 5) { if (a < 0) a = i - 4; n += 5; b = i + 1; } else if (suite > 5) { n++; b = i + 1; } } // 50 ms d'affilée : un clic ne compte pas
  return n * PAS < 0.15 ? null : { debut: a * PAS, fin: b * PAS, voix: n * PAS, pause: (db.length - b) * PAS };
}
/// L'instant le plus calme entre deux moments : là où l'on coupe une longue phrase
export function calme(son, sr, de, a) {
  const db = energie(son, sr); let m = 1e9, r = a; for (let i = Math.max(0, Math.floor(de / PAS)); i < Math.min(db.length - 12, a / PAS); i++) { let s = 0; for (let k = 0; k < 12; k++) s += db[i + k]; if (s < m) { m = s; r = (i + 6) * PAS; } }
  return r;
}

const INVENTE = /sous-titr\w* (réalisé|fait|par)|amara\.org|soustitreur|société radio-canada/i, POLITESSE = /^(merci( beaucoup)?( d'avoir regardé[^.]*)?|abonnez-vous[^.]*|à bientôt|au revoir)[\s.!]*$/i;
/// Whisper invente parfois une phrase quand il n'entend presque rien
export function propre(t, voix = 9) { t = String(t ?? '').replace(/\[[^\]]*\]|\([^)]*\)|[♪*]/g, ' ').replace(/\s+/g, ' ').trim(); return INVENTE.test(t) || voix < 1.2 && POLITESSE.test(t) || !/[\p{L}\p{N}]/u.test(t) ? '' : t; }

/// Où écrire : { avant, apres }. Un champ court se remplace, un long se complète (avant ses hashtags), une sélection se remplace partout.
export function place(texte, { court, refaire, sel } = {}) {
  if (sel && sel[0] !== sel[1]) return { avant: texte.slice(0, sel[0]), apres: texte.slice(sel[1]) };
  if (court || refaire) return { avant: '', apres: '' };
  const i = texte.search(/\s*\n\s*#[^\n]*\s*$/); return i > 0 ? { avant: texte.slice(0, i), apres: texte.slice(i) } : { avant: texte, apres: '' };
}
/// Le champ une fois écrit : { texte, curseur }, sans jamais dépasser sa longueur ni couper un mot
export function glisser({ avant, apres }, dit, { court, max = Infinity } = {}) {
  let t = dit.trim(); if (court) t = t.replace(/[\s.…,;:]+$/, '');
  const a = avant && !/\s$/.test(avant) && t ? avant + ' ' : avant, b = apres && !/^[\s.,!?…]/.test(apres) && t ? ' ' + apres : apres, place = Math.max(0, max - a.length - b.length);
  if (t.length > place) { const c = t.slice(0, place + 1), i = c.search(/\s+\S*$/); t = (i > 0 ? c.slice(0, i) : t.slice(0, place)).replace(/[\s,;:]+$/, ''); }
  return { texte: a + t + b, curseur: (a + t).length };
}
