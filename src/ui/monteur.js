// Du projet (temps de la prise) au montage (temps de la vidéo) : ce qui reste, les plans, les textes, les sons du style.
import * as S from './silences.js';
import { suivre } from './scene.js';
import { FIXES, PARLE } from './styles.js';
import { composer, marquer } from './mots.js';
import { infos } from './effets.js'; import { variante, variantes, souple } from './banque.js';

const TONS = [1, 1.14, 0.9, 1.06, 0.84, 1.2, 0.95], FORCES = [1, 0.78, 0.92, 0.7, 0.86];
const lesForts = p => p.forts?.length ? p.forts : (p.animations ?? []).filter(a => a.type === 'mot_cle').map(a => a.texte);
export const motsForts = p => marquer(p.mots ?? [], lesForts(p));

export function monter(p, style = FIXES[0]) {
  const retire = (p.coupes ?? []).filter(c => c.actif !== false).map(c => [c.debut, c.fin]);
  const g = p.g ?? S.garder(p.paroles ?? [], p.duree, { silences: p.silences !== false, retire, remis: p.remis ?? [] }), duree = S.dureeDe(g), m = t => S.versMontage(t, g), parle = PARLE.includes(style.textes);
  const plans = (p.plans ?? []).filter(x => x.actif !== false && (x.nom || x.libre || style.alterne <= 1)).map(x => ({ ...x, de: x, debut: m(x.debut), fin: m(x.fin) })).filter(x => x.fin - x.debut > 0.8); // de : ce que c'est dans le projet
  const abs = { sansEcran: !p.ecran, sansVisage: !p.visage }, defaut = p.disposition ?? 'bulle';
  const ou = t => abs.sansEcran ? 'visage' : abs.sansVisage ? 'ecran' : plans.find(x => x.nom && t >= x.debut && t <= x.fin)?.nom ?? defaut;

  // les phrases à l'écran, pour les styles qui écrivent tout
  const garde = t => S.dans(t, g) || !S.dans(t, retire), forts = lesForts(p);
  const blocs = parle && p.mots && !p.sansPhrases ? composer(marquer(p.mots.map((x, i) => ({ ...x, i })), forts).filter(x => !x.cache && garde((x.t + x.fin) / 2)).map(x => ({ ...x, t: m(x.t), fin: Math.max(m(x.t) + 0.05, m(x.fin)) })), style.textes) : [];

  // la carte titre, après la première phrase
  const bornes = []; { let s = 0; for (const [a, b] of g) { bornes.push(s); s += b - a; } }
  let titre = null; const T = p.carteTitre ?? { lignes: p.miniature?.titre, sous: p.miniature?.surtitre }, tl = (T.lignes ?? []).filter(Boolean);
  if (style.titre && p.sansTitre !== true && tl.length && duree > 6) { const debut = T.t != null ? m(T.t) : bornes.find(b => b > 1.6 && b < 6) ?? 2.4; titre = { debut, fin: Math.min(duree, debut + (T.duree ?? 2.1)), lignes: tl, sous: T.sous }; }
  const hors = t => !titre || t < titre.debut - 0.1 || t > titre.fin;

  // les textes et les images posés un par un ; sans mots-clés, on prend les mots forts : changer de style ne redemande rien à l'IA
  const anims = [], auto = [];
  if ((style.textes === 'cartes' || style.textes === 'titres') && p.mots && !p.sansAuto && (forts.length || p.mots.some(m => m.fort)) && !(p.animations ?? []).some(a => a.type !== 'image' && a.type !== 'accroche')) {
    let d = 2.6; const l = marquer(p.mots, forts); for (let i = 0; i < l.length; i++) { if (!l[i].fort) continue; let j = i; while (l[j + 1]?.fort && j - i < 2) j++; const x = l.slice(i, j + 1).map(w => w.mot).join(' ').replace(/[.,;:?!…"»)]+$/, ''); if (l[i].t - d > 2.4 && x.length <= 24) { d = l[i].t; auto.push({ type: 'mot_cle', debut: d, fin: Math.min(p.duree, d + 1.8), texte: x[0].toLocaleUpperCase('fr') + x.slice(1) }); } i = j; }
  }
  for (const a of [...p.animations ?? [], ...auto]) {
    if (a.actif === false || ((a.type !== 'accroche' || a.libre) && !garde(a.debut))) continue; // libre : posé ou déplacé à la main, il s'affiche dans tous les styles
    const debut = a.type === 'accroche' && !a.libre ? 0.2 : m(a.debut); if (a.type !== 'image' && !a.libre && (style.textes === 'aucun' || style.textes === 'karaoke' || (parle && blocs.length && ou(debut) === 'visage') || (titre && a.type === 'accroche'))) continue;
    const etapes = a.etapes?.filter(e => garde(e.t)).map(e => ({ ...e, t: m(e.t) })); if (a.etapes && !etapes.length) continue;
    anims.push({ ...a, de: a, etapes, debut, fin: Math.min(duree, a.etapes ? Math.max(m(a.fin), etapes.at(-1).t + 1.4) : debut + a.fin - a.debut) });
  }
  anims.sort((a, b) => (a.type === 'image') - (b.type === 'image') || a.debut - b.debut);
  for (let i = 1; i < anims.length; i++) if (anims[i].type !== 'image' && ![anims[i - 1], anims[i]].some(a => a.libre || a.place) && anims[i].debut < anims[i - 1].fin + 0.1) anims[i - 1].fin = Math.max(anims[i - 1].debut + 0.3, anims[i].debut - 0.1);

  // les passages en noir et blanc ou sur papier : ceux de l'IA, sinon posés sur les mots forts
  const moments = [], libre = b => !b.moment && ou(b.debut + 0.05) === 'visage' && ou(b.fin - 0.05) === 'visage' && hors(b.debut) && hors(b.fin);
  const poser = (type, l, de) => { if (!l.length) return; for (const b of l) b.moment = type; moments.push({ type, de, debut: l[0].debut, fin: l.at(-1).fin }); };
  if (style.moments.length && blocs.length) {
    const v = (p.moments ?? []).filter(x => style.moments.includes(x.type) && garde(x.t));
    if (v.length) for (const x of v) { const a = m(x.t), b = Math.max(a + 0.8, m(x.fin)); poser(x.type, blocs.filter(k => libre(k) && (k.debut + k.fin) / 2 >= a - 0.05 && (k.debut + k.fin) / 2 <= b + 0.05), x); }
    else if (!p.mesMoments) { let der = -2, i = 0; const pas = style.rythme < 2.5 ? 6 : 9, marque = blocs.some(b => b.mots.some(x => x.fort)); for (const b of blocs) if (b.debut - der > pas && b.debut > 2 && libre(b) && b.mots.some((x, k) => (marque ? x.fort : x.mot.length >= 6) && k >= b.gros[0] && k < b.gros[1]) && b.fin - b.debut > 0.7) { poser(style.moments[i++ % style.moments.length], [b]); der = b.debut; } }
    moments.sort((a, b) => a.debut - b.debut);
  }

  // plans serrés et larges, alternés sur les coupes
  const cadres = []; let der = 0, serre = false;
  if (style.alterne > 1 && p.visage) for (const t of [...bornes, ...blocs.map(b => b.debut)].sort((a, b) => a - b)) {
    if (t - der < style.rythme || t > duree - 0.8) continue; if (ou(t + 0.05) !== 'visage') { der = t; continue; }
    serre = !serre; cadres.push({ t, z: serre ? style.alterne : 1 }); der = t;
  }
  const cadre = t => { if (!cadres.length) return 1; const c = cadres.findLast(c => c.t <= t); return ou(t) === 'visage' ? c?.z ?? 1 : 1; };
  const coupes = []; for (const t of [...cadres.map(c => c.t), ...plans.filter(x => x.nom && x.nom !== defaut).flatMap(x => [x.debut, x.fin])].sort((a, b) => a - b)) if (t > 0.3 && t < duree - 0.4 && hors(t) && t - (coupes.at(-1) ?? -9) > 1.1) coupes.push(t);

  // les effets sonores, calés sur ce qui arrive à l'image
  const sons = [], O = style.sons, vol = O.volume * (p.effets ?? 1), tus = (p.tus ?? []).map(m), son = (t, nom, k = 1, de) => { if (nom && nom !== 'aucun' && vol * k > 0.01 && t < duree - 0.05 && !de?.muet && !tus.some(x => Math.abs(x - t) < 0.06)) sons.push({ t: +t.toFixed(3), nom, vol: +(vol * k).toFixed(3), de }); }; // tus : les sons du style enlevés à la main
  const bruits = (p.bruits ?? []).filter(b => infos(b.nom) && !S.dans(b.t, retire)).map(b => ({ ...b, de: b, t: S.versMontage(b.t, g) })); // les bruits posés à un moment précis, même dans un style sans sons
  for (const c of coupes) son(c, O.coupe);
  for (const x of moments) son(x.debut, O.moment, 0.9);
  if (titre) son(titre.debut, O.titre, 1.2);
  for (const a of anims) if (a.etapes) a.etapes.forEach(e => son(e.t, O.texte, 1, a.de)); else if (a.type !== 'image') son(a.debut, O.texte, 1, a.de); else son(a.debut, O.texte === 'aucun' ? 'aucun' : 'declic', 0.8, a.de);
  // sur tes mots : les importants d'abord. Un style qui sonne « partout » en ajoute là où il reste du silence, jamais en rafale
  if (O.texte !== 'aucun') {
    const dits = blocs.filter(b => (ou(b.debut + 0.05) === 'visage' || style.textes === 'karaoke') && hors(b.debut)).map(b => b.mots[b.gros[0]]), pris = [...moments.map(x => x.debut), ...bruits.map(b => b.t)], loin = (t, d) => pris.every(x => Math.abs(x - t) >= d);
    for (const [l, d] of [[dits.filter(m => m.fort), O.partout ? 0.9 : 0.38], [O.partout ? dits.filter(m => !m.fort) : [], 1.9]]) for (const { t } of l) if (loin(t, d)) { son(t, O.texte); pris.push(t); }
  }
  for (const b of bruits) { const v = Math.max(0.6, O.volume) * (p.effets ?? 1); if (v > 0.01 && b.t < duree - 0.05) sons.push({ t: +b.t.toFixed(3), nom: b.nom, vol: +v.toFixed(3), de: b.de, pose: true }); }
  sons.sort((a, b) => a.t - b.t);
  // le même effet ne sonne jamais deux fois pareil : un autre son de sa famille d'abord, puis un peu plus haut, plus grave, plus doux
  const fois = {}; for (const s of sons) {
    const k = fois[s.nom] = (fois[s.nom] ?? -1) + 1, n = variantes(s.nom), tour = Math.floor(k / n); s.nom = variante(s.nom, k);
    if (k) s.vol = +(s.vol * FORCES[k % FORCES.length]).toFixed(3); if (tour && souple(s.nom)) s.ton = TONS[(n > 1 ? tour : k) % TONS.length];
  }
  return { style, g, duree, plans, anims, auto, abs, defaut, ou, blocs, moments, titre, cadre, coupes, sons, centre: suivre(p.ecran ? p.curseur ?? [] : [], 1 / 30, p.duree) };
}

/// Où comparer des styles : le passage de L secondes où ils se distinguent le plus, sinon là où on est si c'est presque aussi bien
export function passage(montages, depart, L = 7, pas = 0.35) {
  const duree = montages[0]?.duree ?? 0, max = Math.max(0, duree - L), ici = Math.max(0, Math.min(depart, max)), dans = (l, t) => l.find(x => t >= x.debut && t <= x.fin); if (!max) return 0;
  const vu = (mt, t) => { const k = mt.style.textes, dit = (k === 'karaoke' || mt.ou(t) === 'visage') && dans(mt.blocs, t); return [dit ? k : '', dans(mt.anims.filter(a => a.type !== 'image'), t) ? (k === 'titres' ? 2 : 1) : '', dans(mt.moments, t)?.type ?? '', mt.titre && dans([mt.titre], t) ? 'titre' : '', mt.cadre(t) > 1 ? 'serre' : ''].join('|'); };
  const cumul = [0]; for (let t = pas / 2; t < duree; t += pas) cumul.push(cumul.at(-1) + new Set(montages.map(mt => vu(mt, t))).size);
  const note = a => { const i = Math.round(a / pas); return cumul[Math.min(cumul.length - 1, i + Math.round(L / pas))] - cumul[i]; }, essais = []; for (let a = 0; a <= max; a += pas) essais.push([a, note(a)]);
  const mieux = Math.max(...essais.map(e => e[1])); if (note(ici) >= mieux * 0.8) return ici;
  return essais.filter(e => e[1] >= mieux * 0.92).sort((a, b) => Math.abs(a[0] - ici) - Math.abs(b[0] - ici))[0][0];
}
