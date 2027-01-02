// Habiller un des neuf styles autrement : ses couleurs, son écriture, ses fonds, ses passages, ses sons. Le dessin de chaque scène reste celui du modèle.
import { borne, E, P, L, hasard, melange, voile, clarte, contraste, lisible, surFond, halo, dans } from './outils.js'; import * as O from './objets.js'; import { STYLES } from './styles.js'; import { variantes, variante as tour } from '../banque.js'; import { infos } from '../effets.js'; import { nettoyerVariante } from './variante.js';
const F = (nom, gras, o = {}) => ({ nom, gras, ...o });
/// k : ce qu'il faut ajouter à la taille pour que cette écriture se voie autant que les autres
const FAMILLES = {
  poppins: { titre: F('MPoppins', 900, { serre: -0.025 }), corps: F('MPoppins', 600), corpsFort: F('MPoppins', 700) }, bricolage: { titre: F('MBricolage', 800, { serre: -0.035 }), corps: F('MBricolage', 500), corpsFort: F('MBricolage', 700, { serre: -0.02 }) },
  archivo: { titre: F('MArchivo', 900, { large: 'semi-expanded', serre: -0.03 }), corps: F('MArchivo', 600), corpsFort: F('MArchivo', 800) }, manrope: { titre: F('MManrope', 800, { serre: -0.03 }), corps: F('MManrope', 600), corpsFort: F('MManrope', 700) },
  fraunces: { titre: F('MFraunces', 600, { serre: -0.02, fortItalique: true }), corps: F('MManrope', 600), corpsFort: F('MManrope', 700), chiffre: F('MFraunces', 600, { serre: -0.04 }) },
  caveat: { titre: F('MCaveat', 700), corps: F('MPoppins', 600), corpsFort: F('MPoppins', 700), chiffre: F('MPoppins', 900, { serre: -0.05 }), k: 1.26 }, satisfy: { titre: F('MSatisfy', 400), corps: F('MPoppins', 600), corpsFort: F('MPoppins', 700), chiffre: F('MPoppins', 900, { serre: -0.05 }), k: 1.12 },
};
const proche = (c, clair) => { let r = c, e = 9; for (let p = 0; p <= 1; p += 0.05) for (const v of ['#ffffff', '#000000']) { const x = melange(c, v, p), d = Math.abs(Math.log((clarte(x) + 0.05) / (clair + 0.05))) + p * 0.02; if (d < e) { e = d; r = x; } } return r; };
const teint = h => { const [r, v, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, v, b), m = Math.min(r, v, b), d = M - m; return d < 0.02 ? 0 : 60 * (M === r ? ((v - b) / d + 6) % 6 : M === v ? (b - r) / d + 2 : (r - v) / d + 4); }, loin = (a, b) => { const d = Math.abs(teint(a) - teint(b)); return Math.min(d, 360 - d); };

/// Les couleurs d'un fond : ce qui s'écrit dessus se lit toujours
function ton(fond, c, K0) {
  const sombre = clarte(fond) < 0.2, texte = c.texte && contraste(c.texte, fond) >= 3 ? c.texte : surFond(fond), fort = [c.accent, c.second].find(x => contraste(x, fond) >= 3) ?? lisible(c.accent, fond, 3.2), vif = contraste(c.accent, fond) >= 1.35 ? c.accent : contraste(c.second, fond) >= 1.35 ? c.second : fort, carte = clarte(K0.carte) > 0.5 ? '#ffffff' : melange(fond, '#ffffff', sombre ? 0.11 : 0.6), encre = clarte(c.fonds.at(-1)) < 0.06 ? c.fonds.at(-1) : sombre ? melange(fond, '#000000', 0.3) : melange(c.accent, '#000000', 0.8);
  return { ...K0, fond, texte, doux: melange(texte, fond, 0.34), accent: fort, accentPlein: fort, vif, b: contraste(c.second, fond) >= 1.35 ? c.second : fort, b2: c.second, carte, ct: surFond(carte), encre: K0.encre === K0.fond ? fond : encre, nuit: melange(encre, '#000000', 0.5), sombre, logo: vif, bouton: fort, boutonTexte: surFond(fort), lueurs: [melange(fond, c.accent, 0.62), melange(fond, c.second, 0.5)],
    ...K0.degrade ? { degrade: [melange(fort, '#000000', 0.12), fort, melange(fort, '#ffffff', 0.32)] } : {}, ...K0.bord ? { bord: voile(fort, 0.5) } : {} };
}
/// Quel fond pour quel genre de scène : le premier porte la vidéo, le deuxième les moments sombres, le troisième les moments vifs
const rang = (B, n) => n === (B.ton.defaut ?? 'clair') ? 0 : n === 'nuit' ? 1 : n === 'craie' ? 0 : 2;

const FONDS = {
  uni() {}, lueurs({ c, t, W, H, K }) { const [a, b] = K.lueurs; for (const [x, y, r, k, o, d] of [[0.14, 0.1, 0.46, a, 0.55, 0], [0.9, 0.86, 0.5, b, 0.5, 0.4]]) halo(c, W * x + Math.sin(t * 0.7 + d * 6) * 40, H * y + Math.cos(t * 0.6 + d * 6) * 34, Math.max(W, H) * r, k, o); },
  degrade({ c, W, H, K }) { const g = c.createLinearGradient(0, 0, W * 0.35, H); g.addColorStop(0, melange(K.fond, K.lueurs[0], 0.55)); g.addColorStop(0.55, K.fond); g.addColorStop(1, melange(K.fond, K.sombre ? '#000000' : K.lueurs[1], 0.35)); c.fillStyle = g; c.fillRect(0, 0, W, H); },
  grille({ c, t, W, H, K }) { c.strokeStyle = voile(K.texte, 0.09); c.lineWidth = 2; const q = 90, d = t * 9 % q; c.beginPath(); for (let x = -q + d; x < W + q; x += q) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = -q + d; y < H + q; y += q) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); halo(c, W / 2, H * 0.42, Math.max(W, H) * 0.42, K.lueurs[0], 0.3); },
  points({ c, W, H, K }) { c.fillStyle = voile(K.texte, 0.13); const q = 54; for (let x = (W % q) / 2; x < W; x += q) for (let y = (H % q) / 2; y < H; y += q) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } },
  rayons({ c, t, W, H, K }) { O.rayons(c, W / 2, H * 0.46, Math.max(W, H) * 0.85, t, K.lueurs[0], 14, 0.75); }, etincelles({ c, t, W, H, K }) { halo(c, W / 2, H * 0.45, Math.max(W, H) * 0.5, K.lueurs[0], 0.4); O.etincelles(c, W, H, t, [K.accent, K.b], 18); },
};
/// Un son choisi ne sonne pas deux fois pareil : ses frères de la même famille, ou le même un peu plus haut, un peu plus bas
const famille = (k, B) => k === 'style' ? B : k === 'aucun' || !infos(k) ? [] : variantes(k) > 1 ? Array.from({ length: variantes(k) }, (_, i) => tour(k, i)) : [{ nom: k }, { nom: k, ton: 1.06 }, { nom: k, ton: 0.95 }, { nom: k, ton: 1.03 }];

/// Les couleurs d'un modèle, pour partir d'elles quand on choisit les siennes
export function couleursDuModele(k) { const B = STYLES[k] ?? STYLES.cahier, T = B.tons, n = [B.ton.defaut ?? 'clair', 'nuit', 'vif', ...Object.keys(T)].filter(x => T[x]), bon = x => /^#[0-9a-f]{6}$/i.test(x ?? ''), K = T[n[0]], fonds = [...new Set(n.map(x => T[x].fond).filter(bon))].slice(0, 3), accent = [K.accent, K.accentPlein, K.vif, K.b].find(bon) ?? '#f97316'; return { fonds, accent, second: [K.b, K.b2, K.vif].find(x => bon(x) && x !== accent) ?? accent }; }
const faits = new Map();
/// brut : tel qu'il est gardé. Il est relu ici, pour que rien d'inconnu n'arrive au dessin
export function habiller(brut) {
  const cle = JSON.stringify(brut), deja = faits.get(cle); if (deja) return deja; if (faits.size > 60) faits.clear();
  const v = nettoyerVariante(brut), B = STYLES[v.base] ?? STYLES.cahier, c = v.couleurs, fam = FAMILLES[v.police], st = { ...B, nom: v.nom, phrase: v.phrase, propre: v.id, force: v.sons.volume / 0.7, titre: { ...B.titre }, polices: { ...B.polices }, legende: { ...B.legende }, sons: { ...B.sons }, allure: { vif: 0.78, pose: 1.28 }[v.rythme] ?? 1 };
  if (c) {
    st.tons = Object.fromEntries(Object.entries(B.tons).map(([n, K]) => { const i = rang(B, n), fond = c.fonds[i] ?? c.fonds[i - 1] ?? c.fonds[0]; return [n, ton(n === 'craie' && clarte(fond) > 0.03 && clarte(fond) < 0.5 ? melange(fond, '#ffffff', 0.94) : fond, c, K)]; })); st.appliTon = B.appliTon;
    // les couleurs écrites dans le dessin : chacune prend la teinte nouvelle la plus proche de son rôle, aussi claire qu'avant pour que tout reste lisible
    const K0 = B.tons[B.ton.defaut ?? 'clair'], vus = new Map(), fond0 = K0.fond, deux = loin(K0.accent, K0.b) > 25; st.teintes = h => { let x = vus.get(h); if (!x) { const vers = clarte(fond0) < 0.5 && loin(h, fond0) < 12 && Math.abs(clarte(h) - clarte(fond0)) < 0.05 && teint(fond0) ? c.fonds[0] : deux && loin(h, K0.b) < loin(h, K0.accent) ? c.second : c.accent; vus.set(h, x = Math.abs(Math.log((clarte(vers) + 0.05) / (clarte(h) + 0.05))) < 0.45 ? vers : proche(vers, clarte(h))); } return x; };
    const noir = [...c.fonds, '#14110e'].find(x => clarte(x) < 0.05); Object.assign(st.legende, st.legende.genre === 'contour' ? { contour: noir } : { fond: noir }, { texte: '#ffffff', accent: lisible(c.accent, noir, 4) });
  }
  if (v.decor !== 'style') { const f = FONDS[v.decor]; st.tons = Object.fromEntries(Object.entries(st.tons).map(([n, K]) => [n, { lueurs: [melange(K.fond, K.vif, 0.62), melange(K.fond, K.b, 0.5)], ...K }])); st.fond = S => { S.c.fillStyle = S.K.fond; S.c.fillRect(0, 0, S.W, S.H); dans(S.c, () => f(S)); }; }
  if (fam) { st.titre.police = fam.titre; st.polices = { ...B.polices, fort: fam.k ? fam.chiffre : fam.titre, corps: fam.corps, corpsFort: fam.corpsFort, chiffre: fam.chiffre ?? fam.titre }; st.titre.taille = B.titre.taille * (fam.k ?? 1); }
  st.titre.taille *= v.taille; st.titre.majuscules = v.majuscules; if (v.place !== 'style') st.titre.align = v.place; if (v.facon !== 'style') { st.titre.facon = v.facon; if (v.facon !== B.titre.facon) delete st.titre.pas; }
  if (v.passages.length) st.passages = v.passages; if (v.legende !== 'style' && v.legende !== B.legende.genre) { const noir = c?.fonds.find(x => clarte(x) < 0.05) ?? '#14110e', K = Object.values(st.tons)[0]; st.legende = { genre: v.legende, texte: '#ffffff', accent: lisible(c?.accent ?? K.accent, noir, 4), ...v.legende === 'contour' ? { contour: noir, taille: 80, y: 0.72 } : { fond: noir } }; }
  for (const [k, x] of Object.entries(v.sons)) if (k in B.sons) { st.sons[k] = famille(x, B.sons[k]); if (x === 'aucun' && k === 'fort') for (const q of ['charniere', 'marque', 'tampon']) delete st.sons[q]; }
  faits.set(cle, st); return st;
}
