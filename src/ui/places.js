// Ce qu'on fait à la main sur le montage : couper, remettre, déplacer, agrandir, enlever. Que des calculs, rien à l'écran.
// Le projet est en secondes de la prise ; la piste est en secondes de la vidéo. g fait le lien entre les deux.
import * as S from './silences.js';

const net = x => +x.toFixed(3), borne = (v, a, b) => Math.max(a, Math.min(b, v));
export const RIEN = { x: 0, y: 0, e: 1 }, MINI = 0.2;

// ---------------------------------------------------------------- couper et remettre
/// Un passage enlevé l'est pour de bon : il sort aussi des silences qu'on avait remis
export function couper(p, a, b) { p.coupes = [...p.coupes ?? [], { debut: net(a), fin: net(b), raison: '' }].sort((x, y) => x.debut - y.debut); if (p.remis) p.remis = S.moins(p.remis, [[a, b]]); }
/// Un passage remis sort des coupes, et reste même si c'est un silence
export function remettre(p, a, b) { p.coupes = (p.coupes ?? []).flatMap(c => c.actif === false ? [c] : S.moins([[c.debut, c.fin]], [[a, b]]).map(([debut, fin]) => ({ ...c, debut: net(debut), fin: net(fin) }))); p.remis = S.fusion([...p.remis ?? [], [net(a), net(b)]], 0.001); }
/// Les morceaux de vidéo, tels qu'on les voit sur la piste : ce qui reste, coupé aussi là où on a mis un coup de ciseaux
export function morceaux(g, scissions = []) {
  const l = []; let m = 0; for (const [a, b] of g) { let d = a; for (const t of [...scissions].sort((x, y) => x - y).filter(t => t > a + 0.05 && t < b - 0.05)) { l.push({ a: d, b: t, m0: m, m1: m += t - d }); d = t; } l.push({ a: d, b, m0: m, m1: m += b - d }); } return l;
}
/// Tirer le bord d'un morceau : vers le dedans il se raccourcit, vers le dehors il reprend ce qui avait été enlevé
export function bordDe(l, i, cote, dm, duree) { const c = l[i]; return cote === 'g' ? borne(c.a + dm, l[i - 1]?.b ?? 0, c.b - MINI) : borne(c.b + dm, c.a + MINI, l[i + 1]?.a ?? duree); }
export function rogner(p, l, i, cote, vers) { const c = l[i], de = cote === 'g' ? c.a : c.b; if (Math.abs(vers - de) < 0.02) return; if (cote === 'g') vers > de ? couper(p, de, vers) : remettre(p, vers, de); else vers < de ? couper(p, vers, de) : remettre(p, de, vers); }

// ---------------------------------------------------------------- déplacer dans le temps
/// o : la chose comme elle est au début du geste, d0 et d1 : où elle est sur la piste. cote : 'g' ou 'd' pour un bord, sinon elle bouge en entier. Rend ce qui change
export function glisser(genre, o, [d0, d1], cote, dm, g, duree, { avant = 0, apres = duree } = {}) {
  const v = m => net(S.versPrise(borne(m, 0, duree - 0.01), g)), m = t => S.versMontage(t, g), mini = genre === 'plan' ? 1 : genre === 'moment' ? 0.8 : 0.3;
  if (genre === 'son') return { t: v(d0 + dm) };
  if (genre === 'titre') { const d = d1 - d0; return cote === 'd' ? { duree: net(borne(d + dm, 1.4, 6)) } : { t: v(borne(d0 + dm, 0, duree - d)) }; }
  let a = d0, b = d1; if (cote === 'g') a = borne(d0 + dm, avant, d1 - mini); else if (cote === 'd') b = borne(d1 + dm, d0 + mini, apres); else { const k = borne(dm, avant - d0, Math.max(avant, apres) - d1); a += k; b += k; }
  if (genre === 'plan') return { debut: v(a), fin: b >= duree - 0.02 ? net(g.at(-1)[1]) : v(b) }; if (genre === 'moment') return { t: v(a), fin: v(b) };
  const debut = v(a), r = { debut, fin: net(debut + b - a) }; if (o.type === 'accroche') r.libre = true; // elle n'est plus collée au début
  if (o.etapes) { const k = a - d0; r.etapes = o.etapes.map((e, i) => ({ ...e, t: cote === 'd' ? e.t : cote === 'g' && i ? e.t : v(m(e.t) + k) })); r.fin = v(b); } return r;
}

// ---------------------------------------------------------------- déplacer et agrandir à l'image
/// dx, dy : le déplacement en pixels de la vidéo ; k : combien de fois plus grand
export const bouger = (l, { dx = 0, dy = 0, k = 1 }, [W, H]) => ({ x: +(l.x + dx / W).toFixed(4), y: +(l.y + dy / H).toFixed(4), e: +borne(l.e * k, 0.25, 5).toFixed(3) });
export function bougerCadre([x, y, w, h], { dx = 0, dy = 0, k = 1 }, [W, H]) { // le visage ou l'écran : il en reste toujours un bout à attraper
  k = borne(k, 120 / Math.min(w, h), 5 * Math.max(W / w, H / h)); const l = w * k, c = h * k, R = 90, X = borne(x + w / 2 + dx - l / 2, R - l, W - R), Y = borne(y + h / 2 + dy - c / 2, R - c, H - R); return [X, Y, l, c].map(v => +v.toFixed(1));
}

// ---------------------------------------------------------------- l'IA et la main
/// Ce qu'on montre à l'IA : pas ce qui a été posé à la main, elle le referait à sa façon
export const pourIA = p => ({ ...p, animations: (p.animations ?? []).filter(a => !a.libre), plans: (p.plans ?? []).filter(x => !aMoi(x)) });
const dit = a => a.nom ?? a.texte ?? a.etapes?.map(e => e.texte).join('/') ?? `${a.valeur} ${a.suffixe ?? ''}`, aMoi = x => x.cadres && !['visage', 'entier'].includes(x.nom), touche = (a, b) => Math.min(a.fin, b.fin) - Math.max(a.debut, b.debut) > 0.3;
/// Ce que l'IA a recopié sans y toucher revient au centième près : ses réponses sont recalées sur les mots, les réglages faits à la main ne doivent pas l'être
const intacts = (vieux, neufs, bruts, pareil, proche) => { const l = vieux.filter(v => (Array.isArray(bruts) ? bruts : []).some(b => b && pareil(v, b))); return [...l, ...neufs.filter(n => !l.some(v => proche(v, n)))]; }, pres = (a, b) => Math.abs(a - b) < 0.03, moitie = (a, b) => Math.min(a.fin, b.fin) - Math.max(a.debut, b.debut) > 0.5 * Math.min(a.fin - a.debut, b.fin - b.debut);
/// Après une retouche de l'IA : chaque chose retrouve sa place, et ce que tu as posé toi-même reste. brut : sa réponse telle quelle
export function garderMain(avant, apres, brut = {}) {
  const su = pourIA(avant), debutDe = b => +(b.debut ?? b.t ?? b.etapes?.[0]?.t), finDe = b => +(b.fin ?? b.t + +b.duree);
  apres = { ...apres, coupes: intacts((avant.coupes ?? []).filter(c => c.actif !== false), apres.coupes ?? [], brut.phrases_a_couper, (v, b) => pres(v.debut, +b[0]) && pres(v.fin, +b[1]), moitie).sort((a, b) => a.debut - b.debut),
    plans: intacts(su.plans.filter(x => x.actif !== false), apres.plans ?? [], brut.plans, (v, b) => pres(v.debut, +b.debut) && pres(v.fin, +b.fin) && (v.nom === 'visage' ? b.disposition === 'visage' : v.nom === 'entier' ? !!b.ecran_entier : pres(v.zoom, +b.zoom)), (v, n) => touche(v, n)),
    animations: intacts(su.animations.filter(a => a.actif !== false && a.type !== 'image'), apres.animations ?? [], brut.animations, (v, b) => v.type === b.type && dit(v) === dit(b) && pres(v.debut, debutDe(b)) && pres(v.fin, finDe(b)), (v, n) => v.type === n.type && (Math.abs(v.debut - n.debut) < 0.35 || (dit(v) === dit(n) && Math.abs(v.debut - n.debut) < 1.5))),
    moments: intacts(avant.moments ?? [], apres.moments ?? [], brut.moments, (v, b) => v.type === b.type && pres(v.t, +b.t) && pres(v.fin, +b.fin), (v, n) => Math.min(v.fin, n.fin) > Math.max(v.t, n.t)).sort((a, b) => a.t - b.t) };
  const vieux = (avant.animations ?? []).filter(a => a.place || a.muet), libres = (avant.animations ?? []).filter(a => a.libre || a.actif === false);
  const animations = (apres.animations ?? []).map(a => { const l = vieux.filter(x => x !== a && x.type === a.type && (dit(x) === dit(a) || Math.abs(x.debut - a.debut) < 0.3)).sort((x, y) => (dit(y) === dit(a)) - (dit(x) === dit(a)) || Math.abs(x.debut - a.debut) - Math.abs(y.debut - a.debut))[0]; return l ? { ...a, ...l.place ? { place: l.place } : {}, ...l.muet ? { muet: true } : {} } : a; });
  const anciens = avant.plans ?? []; let plans = (apres.plans ?? []).map(x => { const v = anciens.find(y => !aMoi(y) && (y.cadres || y.libre) && y.nom === x.nom && touche(x, y)); return v ? { ...x, ...v.cadres ? { cadres: v.cadres } : {}, ...v.libre ? { libre: true } : {} } : x; });
  for (const m of anciens.filter(aMoi)) plans = [...plans.flatMap(x => S.moins([[x.debut, x.fin]], [[m.debut, m.fin]]).filter(([a, b]) => b - a > 0.8).map(([debut, fin]) => ({ ...x, debut, fin }))), m];
  return { coupes: apres.coupes, moments: apres.moments, animations: [...animations, ...libres.filter(a => !animations.includes(a))].sort((a, b) => a.debut - b.debut), plans: plans.sort((a, b) => a.debut - b.debut) };
}
/// Pour repartir d'un montage neuf : les gestes faits sur l'ancien n'ont plus de sens, la place de la bulle et des phrases, si
export function oublier(p) { for (const k of ['remis', 'scissions', 'tus', 'sansAuto', 'mesMoments', 'sansPhrases']) delete p[k]; if (p.mots?.some(m => m.cache)) p.mots = p.mots.map(({ cache, ...m }) => m); }
