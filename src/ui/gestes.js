// Les décisions de l'IA, une par une, pendant qu'elle les écrit. Rien ici ne touche à l'écran : voir direct.js.
import { corriger } from './montage.js'; import { infos } from './effets.js';

/// Une réponse pas encore finie : tout ce qui est déjà complet dedans. fini = les parties terminées (« plans », « miniature »…)
export function lireEnCours(t) {
  const d0 = t.indexOf('{'); if (d0 < 0) return null;
  const pile = []; let txt = false, esc = false, sur = null, ferme = null;
  const note = i => { sur = [i, [...pile].reverse().join('')]; if (pile.length < 2) ferme = sur; };
  for (let i = d0; i < t.length; i++) {
    const c = t[i]; if (txt) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') txt = false; continue; }
    if (c === '"') txt = true; else if (c === '{' || c === '[') pile.push(c === '{' ? '}' : ']');
    else if (c === '}' || c === ']') { pile.pop(); if (pile.length < 3) note(i + 1); if (!pile.length) break; }
    else if (c === ',' && pile.length < 3) note(i);
  }
  const lire = x => { try { return JSON.parse(t.slice(d0, x[0]) + x[1]); } catch { return null; } };
  const d = sur && lire(sur); if (!d) return null; const f = ferme === sur ? d : ferme && lire(ferme), fini = new Set(Object.keys(f ?? {}));
  for (const k of Object.keys(d)) if (!Array.isArray(d[k]) && !fini.has(k)) delete d[k]; // un titre à moitié écrit ne s'affiche pas
  return { d, fini };
}

const court = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t, entre = t => `« ${t} »`;
const CLE = {
  coupe: c => `coupe ${c.debut} ${c.fin}`, plan: x => `plan ${x.debut} ${x.nom ?? 'zoom'}`, moment: x => `moment ${x.type} ${x.t}`, son: b => `son ${b.nom} ${b.t}`,
  texte: a => a.type === 'image' ? `image ${a.nom} ${a.debut}` : `texte ${a.type} ${a.debut} ${a.etapes ? a.etapes.map(e => e.texte).join('/') : a.texte ?? a.valeur}`,
  tout: (k, x) => `${k} ${JSON.stringify(x)}`,
};
const PLAN = { visage: ['personne', 'Ton visage en grand'], entier: ['ecran', 'Ton écran en entier'], zoom: ['loupe', "L'image se rapproche"] }, MOMENT = { noir_blanc: 'Passage en noir et blanc', papier: 'Passage sur papier' }, RESEAU = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube' };

/// Tout ce qu'il y a à montrer dans ces décisions, dans l'ordre où l'IA les prend
export function gestes(s, fini) {
  const l = [], g = (genre, cle, t, icone, titre, note = '', fin = null) => l.push({ genre, cle, t, fin, icone, titre, note }), a = k => !fini || fini.has(k);
  for (const c of s.coupes ?? []) g('coupe', CLE.coupe(c), c.debut, 'ciseaux', c.texte ? entre(court(c.texte, 64)) : 'Un passage vide', c.raison.length > 88 ? court(c.raison, 80) : c.raison, c.fin);
  for (const x of s.plans ?? []) g('plan', CLE.plan(x), x.debut, ...PLAN[x.nom ?? 'zoom'], '', x.fin);
  for (const x of s.animations ?? []) g('texte', CLE.texte(x), x.debut, x.type === 'image' ? 'image' : 'texte', x.type === 'image' ? `Ton image ${entre(x.titre)}` : x.etapes ? x.etapes.map(e => e.texte).join(', ') : x.texte ?? `${x.valeur} ${x.suffixe ?? ''}`.trim(), x.sous_texte, x.fin);
  if (s.forts?.length && a('mots_forts')) g('mots', CLE.tout('forts', s.forts), null, 'magie', 'Mots en couleur', court(s.forts.join(', '), 90));
  if (s.corrections?.length && a('corrections')) g('mots', CLE.tout('corrections', s.corrections), null, 'crayon', s.corrections.length > 1 ? `${s.corrections.length} corrections` : 'Une correction', court([...new Set(s.corrections.map(c => c[1]))].join(', '), 90));
  for (const x of s.moments ?? []) g('moment', CLE.moment(x), x.t, 'palette', MOMENT[x.type], '', x.fin);
  for (const b of s.bruits ?? []) g('son', CLE.son(b), b.t, 'son', infos(b.nom)?.nom ?? 'Un bruit');
  if (s.carteTitre && a('carte_titre')) g('texte', CLE.tout('carte', s.carteTitre), s.carteTitre.t ?? null, 'texte', `Grand titre ${entre(s.carteTitre.lignes.join(' '))}`, s.carteTitre.sous);
  if (s.miniature?.titre?.some(Boolean) && a('miniature')) g('miniature', CLE.tout('miniature', s.miniature), s.miniature.t, 'image', 'Miniature', s.miniature.titre.join(' '));
  if (Object.keys(s.legendes ?? {}).length && a('legendes')) g('legendes', CLE.tout('legendes', s.legendes), null, 'envoyer', 'Légendes', Object.keys(s.legendes).map(k => RESEAU[k] ?? k).join(', '));
  return l;
}
/// Le montage qu'on a déjà, lu comme des décisions : pour ne montrer que ce qu'une retouche change
export const actuels = p => gestes({ ...p, coupes: (p.coupes ?? []).filter(c => c.actif !== false), plans: (p.plans ?? []).filter(x => x.actif !== false), animations: (p.animations ?? []).filter(a => a.actif !== false), corrections: [] });
export function retraits(avant, apres) {
  const la = new Set(apres.map(g => g.cle)), n = k => avant.filter(g => g.genre === k && !la.has(g.cle)).length - apres.filter(g => g.genre === k && !avant.some(a => a.cle === g.cle)).length;
  return [['texte', 'texte', 'texte'], ['plan', 'loupe', 'plan'], ['son', 'son', 'bruit'], ['coupe', 'annuler', 'passage']].map(([k, i, nom]) => [k, i, nom, n(k)]).filter(x => x[3] > 0).map(([k, icone, nom, x]) => ({ genre: 'retrait', cle: 'retrait ' + k, t: null, fin: null, icone, titre: k === 'coupe' ? `${x} ${nom}${x > 1 ? 's' : ''} de retour` : `${x} ${nom}${x > 1 ? 's' : ''} en moins`, note: '' }));
}

/// Le projet tel qu'on le voit à cet instant : seulement les décisions déjà montrées
export function etat(s, faits, base, images = []) {
  const x = { coupes: s.coupes.filter(c => faits.has(CLE.coupe(c))), plans: s.plans.filter(p => faits.has(CLE.plan(p))), animations: [...s.animations.filter(a => faits.has(CLE.texte(a))), ...images], moments: s.moments.filter(m => faits.has(CLE.moment(m))), bruits: s.bruits ? s.bruits.filter(b => faits.has(CLE.son(b))) : base.bruits };
  if (faits.has(CLE.tout('forts', s.forts))) x.forts = s.forts; if (s.corrections.length && faits.has(CLE.tout('corrections', s.corrections))) x.mots = corriger(base.mots, s.corrections);
  if (s.carteTitre && faits.has(CLE.tout('carte', s.carteTitre))) x.carteTitre = s.carteTitre; if (faits.has(CLE.tout('miniature', s.miniature))) x.miniature = s.miniature;
  return x;
}
