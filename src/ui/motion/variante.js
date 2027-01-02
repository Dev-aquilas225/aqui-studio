// Un style animé à soi : un des neuf styles, réglé autrement. Rien que des réglages, tous vérifiés ; le dessin reste dans styles.js.
// Ce fichier sert aussi hors de l'écran, là où un style partagé est relu.
import { mot } from '../styles.js'; import { EFFETS, apprendre, connu, infos } from '../effets.js'; import { nettoyerFond, nommerFond } from '../fond.js'; import { FICHES, GENRES, NOMS } from './regles.js'; import { nettoyerLibre } from './libres.js';

export const ECRITURES = { style: 'Celle du modèle', poppins: 'Poppins', bricolage: 'Bricolage', archivo: 'Archivo, large', manrope: 'Manrope', fraunces: 'Fraunces, élégante', caveat: 'Écrite à la main', satisfy: 'Pinceau' };
export const DECORS_M = { style: 'Celui du modèle', uni: 'Uni', lueurs: 'Lumières douces', degrade: 'Dégradé', grille: 'Grille', points: 'Petits points', rayons: 'Rayons', etincelles: 'Étincelles' };
export const FACONS = { style: 'Comme le modèle', masque: 'Montent ligne par ligne', mots: 'Mot à mot', glisse: 'Glissent de côté', tampon: 'Comme un tampon', plume: "S'écrivent" };
export const PASSAGES_M = { fondu: 'Fondu', cercle: 'Cercle', volet: 'Volet', diagonale: 'Diagonale', glisse: 'Glissé', monte: 'Vers le haut', zoom: 'Zoom', flash: 'Flash', coulure: 'Coulure' };
export const PLACES = { style: 'Comme le modèle', gauche: 'À gauche', centre: 'Au milieu' }, LEGENDES = { style: 'Comme le modèle', aucune: 'Non', pastille: 'Dans une pastille', contour: 'En gros, avec un contour' }, RYTHMES = { vif: 'Rapide', normal: 'Normal', pose: 'Tranquille' };
/// Où tombent les sons. entendu : ce que l'oreille de l'app repère dans une vidéo étudiée
export const ROLES_M = { passage: ['Entre deux scènes', 'coupe'], point: ['Sur chaque élément', 'texte'], fort: ['Sur les grands mots', 'titre'], nombre: ['Sur les chiffres', 'moment'], entree: ['Quand une scène s\'ouvre'], fin: ['À la fin'] };

const borne = (v, a, b, d) => { const n = typeof v === 'string' ? parseFloat(v) : v; return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; }, parmi = (v, o, d) => typeof v === 'string' && Object.hasOwn(o, v) ? v : d, teinte = v => typeof v !== 'string' ? '' : /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : /^#[0-9a-f]{3}$/i.test(v) ? '#' + [...v.slice(1).toLowerCase()].map(c => c + c).join('') : '';
const musiqueDe = m => { const r = nettoyerFond(m?.recette), f = /^son-[a-z0-9]+\.(mp3|m4a|wav)$/.test(m?.fichier ?? '') ? m.fichier : ''; return r || f ? { ...r ? { recette: r } : {}, nom: mot(m.nom, 40, r ? nommerFond(r) : 'Musique'), ...f ? { fichier: f } : {} } : null; };
/// fonds : une à trois couleurs de fond, la première est la principale. Rien : les couleurs du modèle
function couleursDe(c) { const fonds = [...new Set((Array.isArray(c?.fonds) ? c.fonds : []).map(teinte).filter(Boolean))].slice(0, 3); if (!fonds.length) return null; const accent = teinte(c.accent) || '#f97316', texte = teinte(c.texte); return { fonds, accent, second: teinte(c.second) || accent, ...texte ? { texte } : {} }; }

/// Ce qui vient d'une IA, d'un fichier, du disque ou de la communauté : chaque valeur est vérifiée, jamais prise telle quelle
export function nettoyerVariante(x, id) {
  const s = x && typeof x === 'object' ? x : {}, o = s.sons && typeof s.sons === 'object' ? s.sons : {}, base = parmi(s.base, FICHES, 'cahier'), couleurs = couleursDe(s.couleurs), musique = musiqueDe(s.musique), libre = nettoyerLibre(s.libre), deroule = (Array.isArray(s.deroule) ? s.deroule : []).filter(k => typeof k === 'string' && Object.hasOwn(GENRES, k) && k !== 'image').slice(0, 14);
  for (const r of Object.values(o.recrees && typeof o.recrees === 'object' ? o.recrees : {}).slice(0, 6)) apprendre(r); // les sons recréés voyagent avec le style : ce ne sont que des nombres
  const sons = Object.fromEntries(Object.keys(ROLES_M).map(k => [k, typeof o[k] === 'string' && (o[k] === 'aucun' || Object.hasOwn(EFFETS, o[k]) || connu(o[k])) ? o[k] : 'style'])), recrees = Object.fromEntries(Object.values(sons).flatMap(k => { const r = infos(k)?.recette; return r ? [[k, r]] : []; }));
  return {
    id: /^[\w-]{1,60}$/.test(id ?? s.id ?? '') ? id ?? s.id : 'perso', motion: true, base, nom: mot(s.nom, 24, `Mon ${FICHES[base].nom}`.slice(0, 24)), phrase: mot(s.phrase, 130, FICHES[base].phrase.slice(0, 130)), ideal: mot(s.ideal, 60), source: mot(s.source, 200), auteur: mot(s.auteur, 24), modele: /^[\w-]{1,60}$/.test(s.modele ?? '') ? s.modele : '', perso: true,
    ...couleurs ? { couleurs } : {}, decor: parmi(s.decor, DECORS_M, 'style'), police: parmi(s.police, ECRITURES, 'style'), taille: borne(s.taille, 0.7, 1.35, 1), majuscules: s.majuscules === true, place: parmi(s.place, PLACES, 'style'), facon: parmi(s.facon, FACONS, 'style'),
    passages: [...new Set((Array.isArray(s.passages) ? s.passages : []).filter(k => typeof k === 'string' && Object.hasOwn(PASSAGES_M, k)))].slice(0, 5), legende: parmi(s.legende, LEGENDES, 'style'), rythme: parmi(s.rythme, RYTHMES, 'normal'), deroule: deroule.length > 2 ? deroule : [],
    sons: { ...sons, volume: borne(o.volume, 0, 1, 0.7), ...Object.keys(recrees).length ? { recrees } : {} }, ...musique ? { musique } : {}, consigne: mot(s.consigne, 600), ...libre ? { libre } : {},
  };
}
/// Un des neuf, écrit comme un style à soi : la fiche et les réglages lisent les deux de la même façon
export const duModele = k => ({ ...nettoyerVariante({ base: k, nom: FICHES[k].nom, phrase: FICHES[k].phrase, ideal: FICHES[k].ideal }, k), auteur: 'Aquilas Dev', perso: false });

// ---- ce qu'on demande à l'IA pour copier une vidéo animée
const liste = o => Object.entries(o).map(([k, v]) => `"${k}" (${v})`).join(', '), txt = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
export const REGLAGES_M = ['couleurs', 'decor', 'police', 'taille', 'majuscules', 'place', 'facon', 'passages', 'legende', 'deroule'];
export const consigneVariante = d => `Tu crées un style de vidéo animée (motion design) pour un logiciel. Personne n'est filmé : tout est dessiné, scène par scène. Un style part d'un des modèles du logiciel, et le règle : le logiciel ne sait faire que ce qui est dans la liste.
${d.mesures ? `Le créateur aime la vidéo montrée sur les planches jointes (le temps est écrit sous chaque image). Mesures : ${txt(d.mesures, 2500)}` : 'Le créateur décrit ce qu\'il veut.'}
Ce qu'il en dit : ${txt(d.aime, 600) ? `« ${txt(d.aime, 600)} »` : 'rien, trouve ce qui fait son style'}
Nom : ${txt(d.nom, 24) ? `« ${txt(d.nom, 24)} »` : 'trouve un nom court et simple, sans nom de personne ni de marque'}

Rapproche-toi le plus possible avec ces réglages :
- "base" : le modèle le plus proche par ses dessins et sa façon de raconter. ${Object.entries(FICHES).map(([k, f]) => `"${k}" : ${f.phrase}`).join(' ')}
- "couleurs" : {"fonds": une à trois couleurs de fond, la plus vue d'abord, "texte" : les lettres, "accent" : les mots forts et les boutons, "second" : la deuxième couleur vive}, en #rrggbb, relevées sur les images
- "decor" (derrière les scènes) : ${liste(DECORS_M)}
- "police" : ${liste(ECRITURES)} ; "majuscules" ; "taille" des titres de 0.7 à 1.35 ; "place" des titres : ${liste(PLACES)}
- "facon" (comment les titres entrent) : ${liste(FACONS)}
- "passages" (d'une scène à l'autre), un à cinq : ${liste(PASSAGES_M)}
- "legende" (ce que dit la voix, écrit en bas) : ${liste(LEGENDES)} ; "rythme" : ${liste(RYTHMES)}
- "deroule" : les genres de scènes, dans l'ordre, de 4 à 14, parmi ${Object.entries(NOMS).filter(([k]) => k !== 'image').map(([k, n]) => `"${k}" (${n})`).join(', ')}
"phrase" = ce qu'on voit, en une phrase simple, 110 caractères au plus. "ideal" = pour quelles vidéos, 40 caractères au plus.
"consigne" = des conseils pour l'IA qui écrira les prochaines vidéos dans ce style : comment ça commence, comment on parle, ce qu'on montre, 500 caractères au plus. Le style, pas le sujet : ni nom, ni marque, ni produit de cette vidéo.
"manque" = ce que ce style ne peut pas reprendre, en une ou deux phrases simples, ou "".
"suffit" = true seulement si ce modèle réglé donnerait presque la même vidéo au premier regard : même façon de dessiner, même point de vue, mêmes sortes de personnages et de décors. Dans le doute, false : le style sera alors dessiné sur mesure.
"filme" = true seulement si la vidéo montrée filme une personne presque tout le temps ; sinon false.${d.details ? `
"details" = ce qu'on voit dans la vidéo, de 6 à 11 lignes, le plus frappant d'abord. Le créateur s'en sert pour vérifier ta copie : sois précis et sévère. Pour chacune : "reglage" parmi ${REGLAGES_M.map(k => `"${k}"`).join(', ')}, ou "autre" quand aucun réglage ne sait le faire ; "vu" = ce qu'il y a dans la vidéo, concret, 70 caractères au plus ; "note" = "pareil", "proche" ou "absent". Une ligne par réglage au plus, sauf "autre". Ni les sons ni le rythme : ils sont déjà mesurés.
"scenes" = la même vidéo refaite avec nos scènes, pour la comparer à l'original sur cet ordinateur : une par scène vue, dans l'ordre, 14 au plus. "type" ; "a" = la seconde où elle commence ; "lignes" = les mots écrits à l'écran, tels quels, le mot coloré entre étoiles ; et si la scène en a besoin : "mot", "valeur", "titre", "action", "note", "jour", "heure", "points" (texte, valeur, detail, icone). Ce que les scènes lisent : ${Object.entries(GENRES).filter(([k]) => k !== 'image').map(([k, [, b]]) => `${k} : ${b}`).join(' ; ')}.` : ''}

Réponds uniquement par un objet JSON : {"base":"","nom":"","phrase":"","ideal":"","couleurs":{"fonds":["#000000"],"texte":"#ffffff","accent":"#ffffff","second":"#ffffff"},"decor":"","police":"","majuscules":false,"taille":1,"place":"","facon":"","passages":[""],"legende":"","rythme":"","deroule":[""],"consigne":"","manque":"","suffit":false,"filme":false${d.details ? ',"details":[{"reglage":"","vu":"","note":""}],"scenes":[{"type":"","a":0,"lignes":[""]}]' : ''}}`;
/// La réponse : les réglages, ce que l'IA a vu, et la vidéo refaite scène par scène, à sa vitesse
export function lireVariante(d, duree) {
  if (!d || typeof d !== 'object' || typeof d.nom !== 'string' || !('base' in d)) return null; const l = Array.isArray(d.scenes) ? d.scenes.filter(s => s && typeof s === 'object').slice(0, 14) : [], a = l.map(s => borne(s.a, 0, 600, null)), fin = borne(duree, 1, 60, null);
  return { ...d, manque: txt(d.manque, 260), vus: (Array.isArray(d.details) ? d.details : []).map(x => ({ reglage: REGLAGES_M.includes(x?.reglage) ? x.reglage : 'autre', vu: txt(x?.vu, 90), note: ['pareil', 'proche', 'absent'].includes(x?.note) ? x.note : 'proche' })).filter(x => x.vu).slice(0, 14),
    temoin: l.map(({ a: _, dit, duree: __, ...s }, i) => { const de = a[i], vers = a[i + 1] ?? (i === l.length - 1 ? fin : null), n = de != null && vers != null ? vers - de : 0; return { ...s, ...n > 0.3 ? { duree: Math.min(12, n) } : {} }; }) };
}
