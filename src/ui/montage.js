// Les décisions de l'IA : ce qu'on lui demande, et les garde-fous avant de s'en servir.
import { CONSIGNES_MOTION } from './motion/regles.js'; import { consigneVariante, lireVariante as verifierVariante } from './motion/variante.js'; import { PAS, fusion, dans } from './silences.js';
import { ICONES } from './textes.js';
import { PARLE, TEXTES, POLICES, MOMENTS, COUPES, POSITIONS } from './styles.js';
import { EFFETS, BRUITS, connu } from './effets.js';
import { simple, recaler } from './mots.js';

const phrasesDe = l => l.map(p => `[${p.debut.toFixed(2)}-${p.fin.toFixed(2)}] ${p.mots.map(m => m.t.toFixed(2) + ':' + m.mot).join(' ')}`).join('\n');

function regles({ ecran, style, images = [] }) {
  const parle = PARLE.includes(style.textes), carte = !parle && style.textes !== 'aucun', l = [];
  l.push(`- phrases_a_couper : faux départs, phrases reprises (garde la dernière version complète), remarques à soi-même (« tu supprimes »), interruptions (téléphone, quelqu'un qui parle), attente. Donne [début, fin, raison]. Coupe entre deux phrases, jamais au milieu d'un mot. Dans le doute, garde. Ne coupe jamais l'accroche.`);
  l.push(`- plans : {"debut","fin","disposition":"visage"} = son visage en plein écran : pour l'accroche (debut 0, jusqu'à ce qu'il montre quelque chose), pour la conclusion, et pour cacher un écran privé (messages, mot de passe).${ecran ? ' {"debut","fin","ecran_entier":true} = l\'écran en entier, quand il faut tout voir.' : ''}${style.alterne > 1 ? ' Pas de zoom : le style alterne déjà les plans serrés et larges.' : ' {"debut","fin","zoom":1.3} = se rapprocher de son visage sur une phrase forte, 2 à 4 s.'} 3 à 7 plans, sans chevauchement.`);
  if (carte || (parle && ecran && style.textes !== 'karaoke')) l.push(`- animations : ${carte ? 'une toutes les 4 à 6 s, 13 au plus' : "seulement pendant les passages où son écran est montré (son visage a déjà ses phrases écrites), 6 au plus"}, jamais deux en même temps, jamais dans un passage coupé. « t » = le temps exact du mot prononcé, copié de la liste.
  ${carte ? '{"type":"accroche","debut":0.2,"fin":3,"texte": ce que celui qui regarde y gagne, en 3 à 6 mots, avec un chiffre s\'il en donne un,"sous_texte": le sujet} ; ' : ''}{"type":"mot_cle","t","duree":1.8,"texte": 1 à 3 mots, 16 caractères au plus,"sous_texte": facultatif, 24 caractères au plus,"icone": facultatif} ; {"type":"compteur","t","duree":2,"valeur": nombre,"suffixe"} seulement pour un chiffre qu'il dit ; {"type":"etapes","fin","etapes":[{"t","texte": 22 caractères au plus}]} 2 à 4 étapes.
  « icone » = un nom de cette liste : ${Object.keys(ICONES).join(', ')}. Aucun emoji.`);
  if (parle) {
    l.push(`- mots_forts : ses phrases sont écrites à l'écran. Donne les mots à faire ressortir, écrits exactement comme dans la transcription : des verbes et des noms forts, un toutes les deux ou trois phrases, jamais « la » ou « des ».`);
    l.push(`- corrections : [["écrit comme dans la transcription","écrit correctement"]] pour chaque nom ou mot mal transcrit. Tout ce qu'il dit s'affiche en grand : relis bien.`);
  }
  if (style.moments.length) l.push(`- moments : {"type","t","fin"} ${style.moments.map(m => m === 'papier' ? '"papier" (1,5 à 2,5 s) = l\'idée à retenir' : '"noir_blanc" (1,5 à 2 s) = une difficulté, un manque').join(' ; ')}. Seulement quand on voit son visage en plein écran, ${style.rythme < 2.5 ? 'un toutes les 5 à 7 s' : '1 à 3 par 30 s'}, jamais deux fois le même à la suite.`);
  if (style.titre) l.push(`- carte_titre : {"lignes": 2 lignes très courtes (4 mots en tout),"sous": 2 à 5 mots,"t": un temps entre 1,5 et 5 s, à la fin d'une phrase}. Elle passe en plein écran pendant qu'il parle.`);
  if (style.sons?.volume > 0) l.push(`- effets : un vrai bruit quand il parle d'une chose précise, comme la caisse quand l'argent rentre : {"t","son"}. « t » = le temps exact du mot, copié de la liste. Un toutes les 6 s au plus, jamais deux fois le même, aucun si rien ne colle vraiment à ce qu'il dit. « son » parmi ${liste(BRUITS)}.`);
  if (images.length) l.push(`- images : il a ajouté ${images.map(i => `"${i}"`).join(', ')}. Place chacune au moment où il en parle : {"nom","t","duree": 2 à 4,"cadre":"carte" ou "plein"}. Si rien ne correspond, ne la mets pas.`);
  if (style.consigne) l.push(`- Le style choisi, « ${style.nom} » : ${style.consigne}`);
  l.push(`- miniature : titre de 2 lignes courtes (3 à 7 mots en tout), surtitre court, « orange » = un mot du titre, « t » = un des temps écrits sur la planche de portraits (regard franc, bouche fermée ou sourire).`);
  l.push(`- legendes : tiktok, instagram, facebook, linkedin (texte) et youtube {titre, description}. Français simple, concret, une question à la fin, 3 à 5 mots-dièse, aucun emoji. N'invente rien qu'il ne dit pas.`);
  l.push(`- La transcription est automatique, avec des erreurs : corrige les noms et les mots d'après le contexte et ce qu'on voit à l'écran.`);
  l.push(`- doute : ce qu'il doit vérifier lui-même (mot incertain, information privée visible à l'écran).`);
  return l.join('\n');
}
const FORME = '{"phrases_a_couper":[[0,0,""]],"doute":[""],"plans":[],"animations":[],"mots_forts":[],"corrections":[],"moments":[],"carte_titre":null,"effets":[],"images":[],"miniature":{"titre":["",""],"surtitre":"","orange":"","t":0},"legendes":{}}';
const intro = d => `Tu montes une vidéo pour les réseaux : ${d.ecran ? 'un tutoriel, son écran avec son visage dans une bulle' : 'le créateur face caméra'}. Le logiciel coupe déjà les silences et fabrique la vidéo. Tu donnes seulement les décisions, en une fois. Durée de la prise : ${d.duree.toFixed(1)} s. Tous les temps sont en secondes de la prise.\nCréateur : ${d.profil || 'non précisé'}`;
const vues = d => `Images jointes : ${d.nbEcrans ? `${d.nbEcrans} planche${d.nbEcrans > 1 ? 's' : ''} de l'écran avec le temps sous chaque vignette, puis ` : ''}une planche de portraits avec leur temps.`;

/// Ce qu'on demande à l'IA. Le serveur utilise exactement le même texte.
export const CONSIGNES = { ...CONSIGNES_MOTION,
  montage: d => `${intro(d)}

Règles
${regles(d)}

Réponds uniquement par un objet JSON : ${FORME}

Ce qu'il dit, phrase par phrase, avec le temps de chaque mot :
${phrasesDe(d.phrases)}

${vues(d)}`,
  retouche: d => `${intro(d)}

Le montage existe déjà. Voici les décisions actuelles :
${JSON.stringify(d.actuel)}

Il demande ce changement : « ${d.demande} »
Renvoie l'objet complet : change seulement ce qu'il demande, recopie tout le reste tel quel. S'il demande un autre aspect (couleur, taille, place des textes, sons, zooms), ajoute "style" avec seulement les réglages qui changent, parmi : ${CHOIX_STYLE}
Deux outils du logiciel : "voix_nette" (true = enlever les bruits de fond, garder sa voix ; false = remettre le son de départ) et "flouter_passants" (true = flouter les visages de ceux qui passent derrière lui ; false = ne plus flouter). N'ajoute une de ces clés à ta réponse que si ce changement la demande ; sinon ne l'écris pas, et l'outil reste comme il est. Le logiciel fait le travail après ta réponse : dis seulement que tu le lances, sans annoncer de résultat.
"reponse" = une phrase courte et simple qui dit ce que tu as changé, ou pourquoi ce n'est pas possible.

Règles
${regles(d)}

Réponds uniquement par un objet JSON : {"reponse":"","style":{},${FORME.slice(1)}

Ce qu'il dit, phrase par phrase, avec le temps de chaque mot :
${phrasesDe(d.phrases)}`,
  style: d => `Tu crées un style de montage pour un logiciel. Un style est un ensemble de réglages, rien d'autre : le logiciel ne sait faire que ce qui est dans la liste.
${d.mesures ? `Le créateur aime la vidéo montrée sur les planches jointes (le temps est écrit sous chaque image). Mesures : ${d.mesures}` : 'Le créateur décrit ce qu\'il veut.'}
Ce qu'il en dit : ${d.aime ? `« ${d.aime} »` : 'rien, trouve ce qui fait son style'}
Nom : ${d.nom ? `« ${d.nom} »` : 'trouve un nom court et simple, sans nom de personne ni de marque'}

Regarde la taille, la place, la couleur et la forme des textes, ce qui change aux coupes, les passages particuliers. Rapproche-toi le plus possible avec ces réglages :
${CHOIX_STYLE}
"phrase" = ce qu'on voit, en une phrase simple qui parle au créateur (« tes mots »), 110 caractères au plus. "ideal" = pour quelles vidéos, 40 caractères au plus.
"consigne" = des conseils pour l'IA qui choisira les mots et les plans, 400 caractères au plus.
"manque" = ce que ce style ne peut pas reprendre de la vidéo, en une ou deux phrases simples, ou "".
"anime" = true seulement si la vidéo montrée est une animation dessinée où personne n'est filmé, d'un bout à l'autre ; sinon false.${d.details ? `
"details" = ce qu'on voit dans la vidéo, de 6 à 10 lignes, le plus frappant d'abord. Le créateur s'en sert pour vérifier ta copie : sois précis et sévère. Pour chacune : "reglage" parmi ${REGLAGES.map(k => `"${k}"`).join(', ')}, ou "autre" quand aucun réglage ne sait le faire ; "vu" = ce qu'il y a dans la vidéo, concret, 70 caractères au plus (« mots jaunes en majuscules, un par un, au milieu ») ; "note" = "pareil" si ton réglage donne la même chose, "proche" s'il s'en rapproche, "absent" si le style ne le fait pas. Une ligne par réglage au plus, sauf "autre". Seulement le montage : ni le décor, ni la personne, ni ce qu'elle dit. Ni les sons ni le rythme : ils sont déjà mesurés.` : ''}

Réponds uniquement par un objet JSON : {"nom":"","phrase":"","ideal":"","textes":"","police":"","majuscules":false,"taille":1,"contour":false,"surligne":"","position":"","couleurs":{"texte":"#ffffff","accent":"#ffffff","fond":"#000000"},"moments":[],"titre":false,"coupes":"","alterne":1,"rythme":4,"image":{"contraste":1,"saturation":1},"sons":{"texte":"","coupe":"","moment":"","titre":"","partout":false,"volume":0.6},"consigne":"","manque":"","anime":false${d.details ? ',"details":[{"reglage":"","vu":"","note":""}]' : ''}}`,
  motion_style: consigneVariante,
};
const liste = o => Object.entries(o).map(([k, v]) => `"${k}" (${v.nom ?? v})`).join(', ');
const REGLAGES = ['textes', 'police', 'taille', 'majuscules', 'position', 'couleurs', 'coupes', 'image', 'moments', 'titre'];
const CHOIX_STYLE = `- "textes" : ${liste(TEXTES)}
- "police" : ${liste(POLICES)} ; "majuscules" ; "taille" de 0.7 à 1.4 ; "contour" (trait autour des lettres, karaoké) ; "surligne" : "couleur" ou "boite" (mot en cours, karaoké) ; "position" : ${liste(POSITIONS)}
- "couleurs" : {"texte","accent","fond"} en #rrggbb ; accent = la couleur des mots forts
- "moments" : ${liste(MOMENTS)} ; "titre" : true pour une carte titre plein écran
- "coupes" : ${liste(COUPES)} ; "alterne" de 1 (jamais) à 1.35 : plans serrés puis larges ; "rythme" de 1.2 à 12 : secondes entre deux changements de plan
- "image" : {"contraste" de 0.8 à 1.35, "saturation" de 0 à 1.6}
- "sons" : {"texte","coupe","moment","titre"} parmi ${liste(EFFETS)}, "aucun", ou un vrai bruit de la liste des effets ; "partout" : un son à chaque groupe de mots ; "volume" de 0 à 1`;
/// Un style n'a ni plans ni textes : on le reconnaît à ses propres champs.
export const lireStyle = t => { const d = lireObjet(t, d => d && typeof d.nom === 'string' && 'textes' in d); return d && { ...d, manque: txt(d.manque, 260), vus: liste2(d.details).map(x => ({ reglage: REGLAGES.includes(x?.reglage) ? x.reglage : 'autre', vu: txt(x?.vu, 90), note: ['pareil', 'proche', 'absent'].includes(x?.note) ? x.note : 'proche' })).filter(x => x.vu).slice(0, 14) }; }; const liste2 = l => Array.isArray(l) ? l : [];

/// Un scénario de motion design : des scènes
export const lireVariante = (t, duree) => verifierVariante(lireObjet(t, d => d && typeof d.nom === 'string' && 'base' in d), duree);
export const lireScenario = t => lireObjet(t, d => d && Array.isArray(d.scenes) && d.scenes.length > 0);
export const lireJson = t => lireObjet(t, d => d && ['phrases_a_couper', 'plans', 'miniature'].every(c => c in d));
function lireObjet(t, bon) { // une accolade de trop ou un mot autour ne doit pas perdre un appel payé
  let s = t.slice(Math.max(0, t.indexOf('{')));
  for (let e = 0; e < 5; e++) {
    let n = 0, txt = false, esc = false, i = 0;
    for (; i < s.length; i++) { const c = s[i]; if (esc) { esc = false; continue; } if (c === '\\') esc = txt; else if (c === '"') txt = !txt; else if (!txt && c === '{') n++; else if (!txt && c === '}' && !--n) break; }
    let d; try { d = JSON.parse(s.slice(0, i + 1)); } catch { return null; }
    if (bon(d)) return d; if (i + 1 >= s.length) return null;
    s = s.slice(0, i) + s.slice(i + 1); // objet fermé trop tôt : on enlève cette accolade
  }
  return null;
}

function auSilence(t, act, loin = 0.45) {
  const i = Math.max(0, Math.min(act.length - 1, Math.round(t / PAS))); if (!act[i]) return +t.toFixed(2);
  for (let k = 1; k < loin / PAS; k++) for (const j of [i - k, i + k]) if (j >= 0 && j < act.length && !act[j]) return +(j * PAS).toFixed(2);
  return +t.toFixed(2);
}

const num = x => { const n = typeof x === 'string' ? parseFloat(x.replace(/\s/g, '').replace(',', '.')) : x; return Number.isFinite(n) ? n : null; };
const txt = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';

/// Les noms mal entendus, corrigés partout où ils apparaissent
export function corriger(mots, corrections) {
  let l = mots; for (const [de, vers] of corrections) { const s = de.split(/\s+/).map(simple).filter(Boolean); if (!s.length) continue;
    for (let i = 0; i + s.length <= l.length; i++) if (s.every((x, k) => simple(l[i + k].mot) === x)) { const fin = l[i + s.length - 1].mot.match(/[.,;:?!…]+$/)?.[0] ?? '', n = recaler(l.slice(i, i + s.length), vers + (/[.,;:?!…]$/.test(vers) ? '' : fin)); l = [...l.slice(0, i), ...n, ...l.slice(i + s.length)]; i += n.length - 1; } }
  return l;
}
/// Le montage actuel, dans les mots de l'IA, pour lui demander une retouche
export const versIA = p => ({ phrases_a_couper: (p.coupes ?? []).filter(c => c.actif !== false).map(c => [c.debut, c.fin, c.raison ?? '']), plans: (p.plans ?? []).filter(x => x.actif !== false).map(x => ({ debut: x.debut, fin: x.fin, ...x.nom === 'visage' ? { disposition: 'visage' } : x.nom === 'entier' ? { ecran_entier: true } : { zoom: x.zoom } })),
  animations: (p.animations ?? []).filter(a => a.actif !== false && a.type !== 'image').map(a => a.type === 'accroche' ? { type: a.type, debut: a.debut, fin: a.fin, texte: a.texte, sous_texte: a.sous_texte } : a.etapes ? { type: a.type, fin: a.fin, etapes: a.etapes } : { type: a.type, t: a.debut, duree: +(a.fin - a.debut).toFixed(2), texte: a.texte, valeur: a.valeur, suffixe: a.suffixe, sous_texte: a.sous_texte, icone: a.icone }),
  images: (p.animations ?? []).filter(a => a.actif !== false && a.type === 'image').map(a => ({ nom: a.titre, t: a.debut, duree: +(a.fin - a.debut).toFixed(2), cadre: a.cadre })), effets: (p.bruits ?? []).map(b => ({ t: b.t, son: b.nom })), mots_forts: p.forts ?? [], corrections: [], moments: p.moments ?? [], carte_titre: p.carteTitre ?? null, miniature: p.miniature ?? {}, legendes: p.legendes ?? {}, voix_nette: !!p.nette, flouter_passants: !!p.flou?.actif });

export function nettoyer(d, { act, duree, phrases, ecran, images = [] }) {
  const notes = [], mots = phrases.flatMap(p => p.mots), liste = x => Array.isArray(x) ? x : [];
  const coupes = [];
  for (const c of liste(d.phrases_a_couper)) {
    const a0 = num(c?.[0]), b0 = num(c?.[1]); if (a0 == null || b0 == null) continue;
    const a = a0 < 0.3 ? 0 : auSilence(a0, act), b = b0 > duree - 0.5 ? duree : auSilence(b0, act);
    if (b - a > 0.15) coupes.push({ debut: a, fin: b, raison: txt(c[2], 90), texte: mots.filter(m => m.t >= a && m.t < b).map(m => m.mot).join(' ') });
  }
  const ret = fusion(coupes.map(c => [c.debut, c.fin]));
  if (ret.reduce((s, [a, b]) => s + b - a, 0) > 0.7 * duree) throw new Error("L'IA voulait couper presque toute la vidéo : rien n'a été changé. Relance-la.");
  const plans = []; let bout = -1;
  for (const p of liste(d.plans).map(p => ({ ...p, debut: Math.max(0, num(p?.debut) ?? -1), fin: Math.min(duree, num(p?.fin) ?? -1) })).sort((a, b) => a.debut - b.debut)) {
    const debut = Math.max(p.debut, bout), q = { debut, fin: p.fin }; if (p.fin - debut < 1) continue;
    if (p.disposition === 'visage') q.nom = 'visage'; else if (p.ecran_entier && ecran) q.nom = 'entier'; else if (num(p.zoom)) q.zoom = Math.min(1.5, Math.max(1.15, num(p.zoom))); else continue;
    plans.push(q); bout = p.fin;
  }
  const cale = t => { let m = null; for (const x of mots) if (!m || Math.abs(x.t - t) < Math.abs(m.t - t)) m = x; return m && Math.abs(m.t - t) < 0.6 ? m.t : t; };
  const l = [];
  for (const x of liste(d.animations)) {
    const type = x?.type; let a;
    if (type === 'accroche' && txt(x.texte, 60)) a = { type, debut: 0.2, fin: Math.min(4, Math.max(2.4, num(x.fin) ?? 3)), texte: txt(x.texte, 60), sous_texte: txt(x.sous_texte, 40) };
    else if (type === 'etapes') {
      const e = liste(x.etapes).map(i => ({ t: num(i?.t), texte: txt(i?.texte, 30) })).filter(i => i.t != null && i.texte && !dans(i.t, ret)).map(i => ({ ...i, t: cale(i.t) })).slice(0, 4);
      if (e.length) a = { type, debut: e[0].t, fin: Math.min(duree, Math.max(num(x.fin) ?? 0, e.at(-1).t + 1.4)), etapes: e };
    } else if (type === 'mot_cle' || type === 'compteur') {
      const t = num(x.t); if (t == null) continue; const s = cale(t); a = { type, debut: s, fin: Math.min(duree, s + Math.min(2.6, Math.max(1.3, num(x.duree) ?? 1.8))), sous_texte: txt(x.sous_texte, 34) };
      if (type === 'compteur') { a.valeur = num(x.valeur); a.suffixe = txt(x.suffixe, 18); if (a.valeur == null) continue; } else { a.texte = txt(x.texte, 26); if (!a.texte) continue; }
      if (x.icone) Object.hasOwn(ICONES, x.icone) ? a.icone = x.icone : notes.push('icône inconnue : ' + x.icone);
    }
    if (!a) { notes.push('animation ignorée : ' + type); continue; }
    if (dans(a.debut, ret)) { notes.push(`« ${a.texte ?? type} » était dans un passage coupé`); continue; }
    l.push(a);
  }
  const animations = [];
  for (const a of l.sort((x, y) => x.debut - y.debut)) {
    const p = animations.at(-1);
    if (p && a.debut < p.fin + 0.15) { if (a.debut - 0.15 - p.debut >= 1.2) p.fin = +(a.debut - 0.15).toFixed(2); else { notes.push(`« ${a.texte ?? a.type} » trop près du texte d'avant`); continue; } }
    animations.push(a);
  }
  for (const x of liste(d.images)) { // les images à lui, au moment où il en parle
    const i = images.find(i => i.titre === x?.nom), t = num(x?.t); if (!i || t == null || dans(t, ret)) continue; const debut = Math.max(0, cale(t) - 0.1);
    animations.push({ type: 'image', nom: i.nom, titre: i.titre, cadre: x.cadre === 'plein' ? 'plein' : 'carte', debut, fin: Math.min(duree, debut + Math.min(6, Math.max(1.5, num(x.duree) ?? 3))) });
  }
  let bruits = null; if (Array.isArray(d.effets)) { bruits = []; for (const x of d.effets.map(x => ({ t: num(x?.t), nom: x?.son })).filter(x => x.t != null && x.t >= 0 && x.t < duree && connu(x.nom) && !dans(x.t, ret)).sort((a, b) => a.t - b.t)) if (bruits.length < 40 && x.t - (bruits.at(-1)?.t ?? -9) >= 0.4) bruits.push(x); }
  const forts = liste(d.mots_forts).map(x => txt(x, 30)).filter(Boolean).slice(0, 60), corrections = liste(d.corrections).filter(c => txt(c?.[0], 60) && txt(c?.[1], 60)).map(c => [txt(c[0], 60), txt(c[1], 60)]).slice(0, 60);
  const moments = liste(d.moments).map(x => ({ type: x?.type, t: num(x?.t), fin: num(x?.fin) })).filter(x => ['noir_blanc', 'papier'].includes(x.type) && x.t != null && !dans(x.t, ret)).map(x => ({ ...x, fin: Math.min(duree, Math.max(x.t + 1, Math.min(x.t + 4, x.fin ?? x.t + 2))) }));
  const ct = d.carte_titre, cl = liste(ct?.lignes).map(x => txt(x, 18)).filter(Boolean).slice(0, 3), carteTitre = cl.length ? { lignes: cl, sous: txt(ct.sous, 34), ...num(ct.t) != null ? { t: Math.min(8, Math.max(1.2, num(ct.t))) } : {} } : null;
  const m = d.miniature ?? {}, leg = {};
  for (const [k, v] of Object.entries(d.legendes ?? {})) leg[txt(k, 20)] = typeof v === 'string' ? v : [v?.titre, v?.description].filter(Boolean).join('\n\n');
  return { coupes, plans, animations, bruits, forts, corrections, moments, carteTitre, outils: { nette: typeof d.voix_nette === 'boolean' ? d.voix_nette : null, flou: typeof d.flouter_passants === 'boolean' ? d.flouter_passants : null }, reponse: txt(d.reponse, 240), style: d.style && typeof d.style === 'object' && !Array.isArray(d.style) ? d.style : null, miniature: { titre: liste(m.titre).map(x => txt(x, 30)).slice(0, 2), surtitre: txt(m.surtitre, 36), orange: txt(m.orange, 24), t: num(m.t) ?? 0 }, legendes: leg, doute: liste(d.doute).map(x => txt(x, 240)).filter(Boolean), notes };
}
