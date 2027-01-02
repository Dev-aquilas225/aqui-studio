// Les sons : ceux de l'app, ceux recréés d'une vidéo, ceux de la communauté. Deux sortes : les effets sonores, et les sons de fond.
import { SR, EFFETS, LETTRES, effet, infos, apprendre, nettoyerRecette, nommer, empreinteDe } from './effets.js'; import { nettoyerFond, nommerFond } from './fond.js'; import { BANQUE, RAYONS } from './banque.js'; import { E, options } from './base.js'; import { soigner } from './medias.js';
const atelier = (x, ceder, avance = () => {}) => new Promise((ok, non) => { const f = new Worker('atelier.js', { type: 'module' }), fin = (g, v) => { f.terminate(); g(v); }; f.onerror = e => fin(non, new Error(e.message || "L'atelier des sons n'a pas démarré.")); f.onmessage = ({ data: d }) => d.avance ? avance(d.avance) : d.erreur ? fin(non, new Error(d.erreur)) : fin(ok, d); f.postMessage(x, ceder); });
export const NEUF = 7 * 864e5, new_ = '<span class="new">New</span>';

/// Écoute la vidéo étudiée. Rend les effets et le fond à garder, et ce que le style doit jouer sur ses coupes et ses textes.
export async function ecouterVideo(son, coupes, avance) {
  const copie = () => son.slice(0, 60 * SR), x = copie(), nette = soigner('voix', { son: copie() }).catch(e => { console.warn('voix :', e.message); return null; }); // en même temps, la voix à part : elle sert à trouver les sons joués une seule fois
  const { effets, fond, sol } = await atelier({ son: x, coupes }, [x.buffer], a => avance?.(a * 0.9)), neufs = [], joue = {}, entendus = [], voix = await nette, y = voix && copie(), { seuls = [] } = voix ? await atelier({ son: y, voix, deja: effets.flatMap(e => e.quand) }, [y.buffer, voix.buffer]).catch(e => { console.warn('sons seuls :', e.message); return {}; }) : {};
  for (const e of effets) {
    const noter = (etat, id, fidele) => entendus.push({ ou: e.ou, etat, id, fidele: +fidele.toFixed(2), quand: e.quand }); // pour la fiche du style
    if (e.fois < 6 && Math.max(e.fidele, e.mp) < 0.78) continue; // entendu peu de fois et de loin : un bout de voix, pas un effet
    if (e.mp >= 0.88) { joue[e.ou] = e.pareil; noter('connu', e.pareil, e.mp); continue; } if (e.fidele < 0.6 || e.fois < (e.ou === 'texte' ? 4 : 3)) { if (e.mp > 0.75) { joue[e.ou] = e.pareil; noter('proche', e.pareil, e.mp); } else noter('perdu', null, 0); continue; } // c'est déjà un des nôtres, ou trop flou pour le refaire
    const recette = nettoyerRecette(e.recette), id = apprendre(recette); joue[e.ou] = id; noter('refait', id, e.fidele); neufs.push({ id, type: 'effet', nom: infos(id).nom, recette, ou: e.ou, fois: e.fois });
  }
  for (const e of seuls) { // forts et joués une fois : celui de l'ouverture va au grand titre, le premier autre aux passages, tous vont dans « Sons »
    if (e.mp < 0.88 && e.fidele < 0.6) continue; const connu = e.mp >= 0.88, recette = nettoyerRecette(e.recette), id = connu ? e.pareil : apprendre(recette); if (!joue[e.ou]) { joue[e.ou] = id; entendus.push({ ou: e.ou, etat: connu ? 'connu' : 'refait', id, fidele: +(connu ? e.mp : e.fidele).toFixed(2), quand: e.quand }); } if (!connu && !neufs.some(x => x.id === id)) neufs.push({ id, type: 'effet', nom: infos(id).nom, recette, ou: e.ou, fois: 1 });
  }
  const f = nettoyerFond(fond); if (f) neufs.push({ id: empreinteDe('f', f), type: 'fond', nom: nommerFond(f), recette: f, sous: Math.min(26, Math.max(8, -8 - (sol ?? -25))) }); return { neufs, joue, entendus }; // sol : la musique, comparée à la voix
}
/// En clair, pour l'IA qui dessine le style
export const direSons = ({ neufs, joue }) => { const t = [joue.coupe && `un effet sonore sur les coupes (${infos(joue.coupe).nom})`, joue.texte && `un petit son sur les textes (${infos(joue.texte).nom})`, joue.titre && `un son fort à l'ouverture (${infos(joue.titre).nom})`, joue.moment && `un son fort sur un passage (${infos(joue.moment).nom})`, neufs.some(x => x.type === 'fond') && 'une musique de fond'].filter(Boolean); return t.length ? ` ; déjà recréés par l'app : ${t.join(', ')}` : ''; };

const ranger = ({ miens, publics }) => { // un seul rayon : les miens d'abord connus, puis ceux des autres ; le nom de la communauté l'emporte
  const l = new Map(); for (const x of miens) l.set(x.id, { ...x, mien: true, neuf: Date.now() - x.quand < NEUF }); for (const x of publics) { const r = x.type === 'fond' ? nettoyerFond(x.recette) : nettoyerRecette(x.recette); if (r) l.set(x.id, { ...l.get(x.id), id: x.id, type: x.type, nom: String(x.nom).slice(0, 40), recette: r, quand: x.quand, neuf: x.neuf }); }
  for (const x of l.values()) if (x.type === 'effet') apprendre(x.recette, x.nom); E.sons = [...l.values()].sort((a, b) => b.neuf - a.neuf || b.quand - a.quand); return E.sons;
};
export const lireSons = async () => ranger(await studio.sons()); // ce qu'on a déjà ici, même sans Internet
export const relireSons = async () => ranger(await studio.relireSons()); // et ce qu'il y a de nouveau
export const garderSons = async (l, prive) => l.length ? ranger(await studio.garderSons(l.map(({ id, type, nom, recette }) => ({ id, type, nom, recette })), prive)) : E.sons;
export const listeEffets = () => ({ aucun: 'Aucun', ...EFFETS, ...Object.fromEntries((E.sons ?? []).filter(x => x.type === 'effet').map(x => [x.id, { nom: x.nom + (x.neuf ? ' · New' : '') }])) });

/// Le menu d'un style : l'essentiel, puis les rayons de la banque
export const menuEffets = (l, choisi) => options(l, choisi) + Object.entries(RAYONS).map(([k, nom]) => `<optgroup label="${nom}">${options(Object.fromEntries(Object.entries(BANQUE).filter(([, x]) => x.rayon === k)), choisi)}</optgroup>`).join('');

/// Un fond, prêt à écouter ou à ranger dans « Ma musique »
export async function wavDe(recette) {
  const { g, d } = await atelier({ fond: recette }, []), n = g.length, b = new DataView(new ArrayBuffer(44 + n * 4)), mot = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); mot(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); mot(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); mot(36, 'data'); b.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, g[i] * 32000, true); b.setInt16(46 + i * 4, d[i] * 32000, true); } return new Uint8Array(b.buffer);
}
/// La musique qu'un style amène avec lui, prête pour le montage : la vraie si la personne l'a donnée, sinon celle refaite (composée une seule fois)
export async function musiqueDe(s) {
  const m = s?.musique; if (!m) return null; const l = await studio.musiques(), vraie = m.fichier && l.find(x => x.nom === m.fichier); if (!vraie && !m.recette) return null;
  const id = m.recette && empreinteDe('f', m.recette), x = vraie || l.find(x => x.de === id) || await studio.garderFond(await wavDe(m.recette), m.nom, id); return { nom: x.nom, titre: x.titre, sous: m.sous, commune: true, style: s.id };
}
/// Ce qu'un style copié garde de la musique entendue
export const fondCopie = neufs => { const f = (neufs ?? []).find(x => x.type === 'fond'); return f ? { musique: { recette: f.recette, nom: f.nom, sous: f.sous } } : {}; };
/// Le dessin d'un effet : sa force au fil du temps
const force = (k, N) => { const x = effet(k); return Array.from({ length: N }, (_, i) => { let m = 0; for (let j = Math.floor(i * x.length / N); j < (i + 1) * x.length / N; j++) m = Math.max(m, Math.abs(x[j])); return m; }); };
export function dessin(k) { const l = BANQUE[k] ? [...BANQUE[k].onde].map(c => (LETTRES.indexOf(c) / 35) ** 2) : force(k, 22), h = Math.max(...l); return `<svg class="onde" viewBox="0 0 88 30" aria-hidden="true">${l.map((v, i) => { const y = Math.max(2, Math.sqrt(v / h) * 28); return `<rect x="${i * 4}" y="${(15 - y / 2).toFixed(1)}" width="2.4" height="${y.toFixed(1)}" rx="1.2"/>`; }).join('')}</svg>`; }
