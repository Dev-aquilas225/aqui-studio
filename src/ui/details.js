// La fiche d'un style : tout ce qu'il fait. Pour une copie, la vidéo d'origine est à côté, détail par détail, pour voir ce qui est pareil et ce qui ne l'est pas.
import { q, E, avis, rate, regler, ecran, auDepart, pages, aller, demander, retour, enregistrer, neuf as nouveau, decouvrir, dialogue } from './base.js'; import { icone, aigle, ech, el, pluriel, duree } from './outils.js';
import { TEXTES, POLICES, MOMENTS, COUPES, POSITIONS, PARLE, FIXES } from './styles.js'; import { infos } from './effets.js'; import { dessin, garderSons, lireSons, wavDe } from './sons.js'; import { apercu, vitrine, petitFilm, jouerEffet, couperSons } from './apercu.js'; import { nettoyerReleve } from './releve.js';

const ecrit = s => s.textes !== 'aucun', part = (v, zero) => Math.abs(v - 1) < 0.015 ? zero : `${v > 1 ? '+' : '−'} ${Math.round(Math.abs(v - 1) * 100)} %`, sec = v => `${v.toFixed(1).replace('.', ',')} s`;
/// Chaque réglage d'un style, en clair. dit(s) : ce que le style fait vraiment, jamais ce que l'IA en dit ; rien quand il ne sert pas
export const REGLES = {
  textes: ['Forme', 'texte', s => TEXTES[s.textes].nom], police: ['Écriture', 'texte', s => ecrit(s) && POLICES[s.police].nom], taille: ['Taille', 'texte', s => ecrit(s) && part(s.taille, 'Normale')], majuscules: ['Majuscules', 'texte', s => ecrit(s) && (s.majuscules ? 'Oui' : 'Non')],
  position: ['Place', 'texte', s => ecrit(s) && (s.textes === 'karaoke' ? POSITIONS[s.position] : s.position === 'haut' || s.textes === 'geant' ? 'Au-dessus de la tête' : POSITIONS.bas)], couleurs: ['Couleurs', 'texte', s => ecrit(s) && [s.couleurs.texte, s.couleurs.accent, ...['cartes', 'karaoke'].includes(s.textes) ? [s.couleurs.fond] : []].join(' ')],
  coupes: ['Aux coupes', 'image', s => COUPES[s.coupes]], rythme: ['Rythme', 'image', s => s.alterne > 1 ? `Un plan toutes les ${sec(s.rythme)}` : 'Coupé à tes silences'], image: ['Image', 'image', s => [`Couleurs ${part(s.image.saturation, "d'origine")}`, ...Math.abs(s.image.contraste - 1) < 0.015 ? [] : [`contraste ${part(s.image.contraste)}`]].join(', ')],
  moments: ['Passages', 'image', s => PARLE.includes(s.textes) && s.textes !== 'karaoke' && s.moments.length ? s.moments.map(m => MOMENTS[m]).join(', ') : 'Aucun'], titre: ['Grand titre', 'image', s => s.titre ? 'Au début' : 'Non'],
};
const NOTES = { pareil: ['ok', 'Pareil'], proche: ['proche', 'Proche'], absent: ['croix', 'Pas repris'], change: ['crayon', 'Modifié'], ajoute: ['plus', 'Ajouté'] };
const ROLES = { coupe: 'Sur les coupes', texte: 'Sur les textes', moment: 'Sur les passages', titre: 'Sur le grand titre' };
/// Deux familles de styles se lisent ici : le montage, et le motion design, qui pose la sienne depuis motion/mes-styles.js
export const GENRES = { montage: {
  page: 'styles', ajuster: 'ajuster', regles: REGLES, roles: ROLES, blocs: [['Textes', 'texte'], ['Image', 'image']], vide: 'Aucun texte', joue: (s, k) => s.sons[k], garder: enregistrer, choisir: s => regler({ style: s.id }), enBref: s => s.phrase,
  sert: (s, k) => k === 'moment' ? REGLES.moments[2](s) !== 'Aucun' : k === 'titre' ? s.titre : k === 'texte' ? ecrit(s) : true, ou: (s, k, joue) => k === 'texte' && joue && s.sons.partout && PARLE.includes(s.textes) ? 'À chaque groupe de mots' : ROLES[k],
  rythme: (s, r) => { if (!(r?.coupes.length > 1)) return null; const p = r.etudie / r.coupes.length, e = s.alterne > 1 ? Math.abs(Math.log(s.rythme / p)) : 9; return { vu: `Une coupe toutes les ${sec(p)}`, note: e < 0.25 ? 'pareil' : e < 0.8 ? 'proche' : 'absent' }; },
  montrer: (s, r) => r ? apercu(s) : vitrine(s),
} };
export const genre = s => GENRES[s?.motion ? 'motion' : 'montage'], secondes = sec, enPart = part;
const photo = s => { const G = genre(s); return { ...Object.fromEntries(Object.entries(G.regles).map(([k, [, , dit]]) => [k, dit(s) || ''])), ...Object.fromEntries(Object.keys(G.roles).map(k => ['s-' + k, G.joue(s, k)])) }; };
/// Ce que l'IA a vu et ce que l'app a mesuré, prêts à être comparés. Le départ dit ce que la copie faisait avant qu'on y touche
export const preparer = (r, d, s) => r && nettoyerReleve({ ...r, vus: d.vus, manque: d.manque, temoin: d.temoin, note: d.note, depart: photo(s) });

/// Les lignes de la fiche : { nom, ou, vu, fait, note }
export function comparer(s, r) {
  const G = genre(s), change = k => r && r.depart[k] != null && r.depart[k] !== photo(s)[k], rien = f => ['Aucun', 'Non', '', false].includes(f), l = [];
  for (const [k, [nom, ou, dit]] of Object.entries(G.regles)) {
    const fait = dit(s), vus = (r?.vus ?? []).filter(x => x.reglage === k && k !== 'rythme'); const pas = k === 'rythme' && G.rythme(s, r); if (pas) vus.push(pas);
    if (!fait && !vus.length) continue; if (!vus.length) { l.push({ k, nom, ou, fait, note: change(k) ? 'change' : '' }); continue; }
    vus.forEach((v, i) => l.push({ k, nom: i ? '' : nom, ou, vu: v.vu, fait: i ? '' : fait || G.vide, note: change(k) ? 'change' : rien(fait) && !/^(pas|aucun|sans|rien|non)\b/i.test(v.vu) ? 'absent' : v.note })); // l'IA a beau dire « proche » : si le style n'en fait rien, ce n'est pas repris
  }
  for (const v of (r?.vus ?? []).filter(x => !Object.hasOwn(G.regles, x.reglage))) l.push(v.quoi ? { k: 'autre', nom: ech(v.quoi), ou: 'dessin', vu: v.vu, fait: v.fait, note: v.note } : { k: 'autre', nom: '', ou: 'autre', vu: v.vu, fait: '', note: v.note === 'pareil' ? 'proche' : v.note }); // aucun réglage ne sait le faire : ce n'est jamais pareil
  return l;
}
/// En une ligne, sans détour : cette copie ressemble-t-elle à l'original ? Elle se lit avant tout le reste
export function verdict(r, l) {
  const v = l.filter(x => x.vu && x.note); if (!r || (v.length < 3 && r.note == null)) return null; const n = r.note ?? v.reduce((s, x) => s + ({ pareil: 10, proche: 6 }[x.note] ?? 0), 0) / v.length;
  return n >= 7.5 ? ['bien', 'Très ressemblant', "On reconnaît le style du premier coup d'œil."] : n >= 5.5 ? ['moyen', 'Ressemblant, pas identique', 'Le style est là, avec des différences. Regarde la liste.'] : ['loin', "Trop loin de l'original", "Cette copie ne ressemble pas assez à la vidéo. Ne la garde que si elle te plaît comme elle est."];
}
/// Les sons : ce qu'on entend dans la vidéo, ce que le style joue à la place
export function comparerSons(s, r) {
  const G = genre(s), change = (k, id) => r.depart['s-' + k] != null && r.depart['s-' + k] !== id;
  return Object.keys(G.roles).flatMap(k => {
    const e = r?.entendus.find(e => e.ou === k), id = G.joue(s, k), joue = id !== 'aucun' && infos(id) ? id : null, sert = G.sert(s, k), ou = G.ou(s, k, joue); if (!e && (!joue || !sert)) return [];
    const x = { k, ou, joue, nom: joue ? infos(joue).nom : 'Aucun son', fois: e?.quand.length ?? 0, extrait: e?.extrait };
    if (!r) return [{ ...x, note: '' }]; if (!e) return [{ ...x, note: change(k, id) ? 'change' : 'ajoute', dit: G.ajoute ?? 'Pas repéré dans la vidéo, choisi par l\'IA' }];
    if (change(k, id)) return [{ ...x, note: 'change' }]; if (e.etat === 'perdu' || e.id !== id) return [{ ...x, note: 'absent', dit: joue ? 'Trop mêlé à la voix. Celui-ci le remplace.' : 'Trop mêlé à la voix pour être refait' }];
    if (!sert) return [{ ...x, note: 'proche', fidele: e.fidele, dit: `Refait, mais ce style n'a pas ${k === 'titre' ? 'de grand titre' : 'de passage spécial'}. Il est dans « Sons ».` }];
    return [{ ...x, note: e.etat !== 'proche' && e.fidele >= 0.8 ? 'pareil' : 'proche', fidele: e.fidele, dit: e.etat === 'refait' ? '' : 'Déjà dans tes effets' }];
  });
}

// ---- de la fiche aux réglages et retour, la vidéo étudiée reste ; partout ailleurs, elle s'efface
export const enDessin = { la: false }; // l'aigle dessine un style, peut-être réduit dans un coin
let suite = false; export const passer = (page, ...a) => { suite = true; return aller(page, ...a); }; export const finCopie = film => { if (suite) suite = false; else { studio.finEtude(); if (film?.startsWith('/dessin/')) studio.finDessin(); } };
/// Garder une copie : le style, ses sons, et le relevé qui permet de la revoir
export async function garderCopie(s, { trouves = [], releve, dessin } = {}) { await genre(s).garder(s); if (dessin) studio.finirDessin(dessin, { garde: true }).catch(() => {}); /* rangé chez lui : le serveur peut l'oublier */ if (releve) await studio.garderReleve(s.id, releve).catch(rate); if (trouves.length) await garderSons(trouves).catch(rate); await genre(s).choisir(s); }

const blob = (b, type) => URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type }));
/// copie : { releve, trouves, manque, film } quand on vient d'étudier une vidéo ; de : la page d'où l'on vient ; voir : on regarde, sans rien changer
pages.details = async (s, copie, { de = genre(s).page, voir } = {}) => {
  const G = genre(s); await G.pret?.(); await lireSons(); decouvrir('details'); const r = copie ? copie.releve : nettoyerReleve(await studio.releve(s.id).catch(() => null)), l = comparer(s, r), sons = comparerSons(s, r), notes = [...l, ...sons].map(x => x.note);
  const n = el(`<div class="details ${r ? 'duel' : ''}"><div class="gauche"><div class="tuiles"></div>${r ? '<div class="frise"></div>' : ''}</div><div class="colonne"><div class="volet"></div><div class="droite pied"></div></div></div>`), z = q('.volet', n), tuiles = q('.tuiles', n);
  const quitter = async () => { if (!copie || await demander('Jeter ce style ?', "Il n'est pas encore gardé.", 'Jeter', 'Revenir')) aller(de); }; ecran([retour(quitter), `<h1>${ech(s.nom)}</h1>`], n);
  // un seul son à la fois, d'où qu'il vienne
  const a = new Audio(), liens = []; let sonne = null, tic, v, vivant = true; const url = (b, t) => { const u = blob(b, t); liens.push(u); return u; }, taire = () => { a.pause(); couperSons(); if (v?.sonne) v.taire(); sonne?.classList.remove('sonne'); sonne = null; }; a.onended = taire;
  auDepart(() => { vivant = false; taire(); v?.fermer?.(); clearInterval(tic); a.removeAttribute('src'); for (const u of liens) URL.revokeObjectURL(u); if (copie) finCopie(copie.film); });
  const jouer = async (b, f) => { const deja = sonne === b; taire(); if (deja) return; sonne = b; b.classList.add('sonne'); await f(); }, lire = async (src, fort = 0.8) => { a.src = src; a.volume = fort; await a.play(); };

  // à gauche, les deux vidéos
  const tuile = (nom, t, parler) => { const x = el(`<figure class="tuile"><span class="cadre"></span>${nom ? `<figcaption>${nom}</figcaption>` : ''}${parler ? `<button class="rond" aria-label="Écouter ${nom || 'ce style'}">${icone('son')}</button>` : ''}</figure>`); q('.cadre', x).append(t); if (parler) q('button', x).onclick = () => { taire(); parler(); }; tuiles.append(x); return x; };
  let film; if (r && copie?.film) { film = petitFilm(copie.film); tuile('Original', film.toile, film.ecouter).classList.toggle('large', !r.debout); }
  else if (r?.images.length) { const d = el(`<div class="diapo">${r.images.map(b => `<img alt="" src="data:image/jpeg;base64,${b}">`).join('')}</div>`); let i = 0; const la = () => [...d.children].forEach((x, k) => x.classList.toggle('la', k === i % d.children.length)); la(); const M = r.moments?.length === r.images.length ? r.moments : null, suivre = () => { const t = M?.[i % M.length]; if (t == null) return; const c = q('.ici', n); if (c) { c.hidden = false; c.style.left = `${Math.min(100, t / r.etudie * 100)}%`; } if (v?.aller && !v.sonne && t < v.film.duree) v.aller(t); }; /* la copie montre le même moment que la photo */ setTimeout(suivre); tic = setInterval(() => { i++; la(); suivre(); }, M ? 2200 : 1300); tuile('Original', d).classList.toggle('large', !r.debout); }
  v = G.montrer(s, r); tuile(r ? 'Ta copie' : '', v.toile, () => v.mt && !v.mt.sons.length ? avis('Ce style ne met pas de sons.') : v.ecouter()).classList.toggle('large', !!(G.couche && r && !r.debout));

  // dessous, la vidéo d'un bout à l'autre : chaque coupe, chaque son
  if (r) {
    const x = t => `style="left:${(t / r.etudie * 100).toFixed(2)}%"`, f = q('.frise', n), noms = r.entendus.map(e => [e.ou, e.id && infos(e.id) ? infos(e.id).nom : { coupe: 'Son de coupe', titre: "Son d'ouverture", moment: 'Son de passage' }[e.ou] ?? 'Petit son', e.quand.length]);
    f.innerHTML = `<div class="rail ${film ? 'vif' : ''}">${r.coupes.map(t => `<i class="c" ${x(t)}></i>`).join('')}${r.entendus.flatMap(e => e.quand.map(t => `<i class="p ${e.ou}" ${x(t)} title="${duree(t)}"></i>`)).join('')}<i class="ici" hidden></i></div><div class="legende-frise"><span>${duree(r.etudie)}${r.duree > r.etudie + 2 ? ' : le début de la vidéo' : ''}</span><span><i class="c"></i>${pluriel(r.coupes.length, 'coupe')}</span>${noms.map(([k, t, nb]) => `<span><i class="p ${k}"></i>${ech(t)}, ${nb} fois</span>`).join('')}${r.gris > 0.04 ? `<span>${Math.round(r.gris * 100)} % en noir et blanc</span>` : ''}</div>`;
    if (film) { const ici = q('.ici', f), m = film.toile; ici.hidden = false; tic = setInterval(() => { ici.style.left = `${Math.min(100, m.currentTime / r.etudie * 100)}%`; if (v.aller && !v.sonne && m.currentTime < v.film.duree && Math.abs(m.currentTime - v.t) > 0.3) v.aller(m.currentTime); }, 60); /* côte à côte, au même moment */ q('.rail', f).onclick = e => { const b = e.currentTarget.getBoundingClientRect(), t = Math.max(0, (e.clientX - b.left) / b.width * r.etudie - 0.3); taire(); film.ecouter(); m.currentTime = t; }; }
  }

  // à droite, tout le reste
  const marque = k => k ? `<em class="marque m-${k}">${icone(NOTES[k][0])}${NOTES[k][1]}</em>` : '', valeur = t => /^#/.test(t) ? `<span class="pastilles">${t.split(' ').map(c => `<i style="background:${/^#[0-9a-f]{6}$/.test(c) ? c : '#000'}"></i>`).join('')}</span>` : ech(t);
  const ligne = x => `<div class="trait-style"><b>${x.nom}</b><div>${x.vu ? `<p>${ech(x.vu)}</p>` : ''}${x.fait ? `<p class="${x.vu ? 'fait' : ''}">${x.vu ? aigle() : ''}${valeur(x.fait)}</p>` : ''}</div>${marque(x.note)}</div>`, bloc = (t, ou) => { const k = l.filter(x => x.ou === ou); return k.length ? `<h2>${t}</h2><div class="bloc traits">${k.map(ligne).join('')}</div>` : ''; };
  const zik = G.musique?.(s), ecoute = (i, quoi, t) => `<button class="gros petit calme" data-i="${i}" data-quoi="${quoi}">${icone('lecture')}${t}</button>`, compte = Object.keys(NOTES).map(k => [k, notes.filter(x => x === k).length]).filter(([, c]) => c), manquants = l.some(x => x.ou === 'autre'), reste = [...manquants || !r?.manque ? [] : [r.manque]];
  const V = verdict(r, l); z.innerHTML = `${V ? `<div class="verdict v-${V[0]}">${aigle(V[0] === 'loin' ? 'repos' : undefined)}<div><b>${V[1]}</b><p>${V[2]}</p></div></div>` : ''}${r && compte.length ? `<div class="bilan">${compte.map(([k, c]) => `<span class="m-${k}"><b>${c}</b>${NOTES[k][1].toLowerCase()}${c > 1 && k !== 'absent' ? 's' : ''}</span>`).join('')}</div>` : ''}<p class="en-bref">${ech(G.enBref(s))}</p>
    ${bloc('Image et mouvement', 'dessin')}<h2>Sons</h2><div class="bloc traits">${sons.map((x, i) => `<div class="son-style"><span class="forme">${x.joue ? dessin(x.joue) : icone('son')}</span><div><b>${ech(x.nom)}</b><small>${x.ou}${x.fois ? ` · ${x.fois} fois dans la vidéo` : ''}${x.fidele ? ` · fidèle à ${Math.round(x.fidele * 100)} %` : ''}</small>${x.dit ? `<small>${x.dit}</small>` : ''}<div class="rang">${x.extrait ? ecoute(i, 'vrai', 'Original') : ''}${x.joue ? ecoute(i, 'copie', x.extrait ? 'Copie' : 'Écouter') : ''}</div></div>${marque(x.note)}</div>`).join('') || `<p>${r ? 'Aucun effet sonore qui revient dans cette vidéo.' : 'Ce style ne met pas de sons.'}</p>`}
      ${r?.fond ? `<div class="son-style"><span class="forme">${icone('note')}</span><div><b>${ech(r.fond.nom)}</b><small>Musique de fond, refaite dans la même ambiance. Elle vient avec le style.</small><div class="rang">${r.fond.extrait ? ecoute('fond', 'vrai', 'Original') : ''}${ecoute('fond', 'copie', 'Copie')}</div></div>${marque('proche')}</div>` : zik ? `<div class="son-style"><span class="forme">${icone('note')}</span><div><b>${ech(zik.nom)}</b><small>Musique de fond</small><div class="rang">${ecoute('fond', 'copie', 'Écouter')}</div></div></div>` : ''}${sons.some(x => x.joue) ? `<div class="trait-style"><b>Volume</b><div><p>${Math.round(s.sons.volume * 100)} %</p></div></div>` : ''}</div>${r ? '<p class="doux mot">Un son joué une ou deux fois seulement n\'est pas repéré.</p>' : ''}
    ${G.blocs.map(b => bloc(...b)).join('')}${bloc('Aucun réglage ne sait le faire', 'autre')}${reste.length ? `<h2>Ce qui ne passe pas</h2><div class="bloc"><p>${ech(reste[0])}</p></div>` : ''}${s.consigne ? `<h2>Conseils pour l'IA</h2><div class="bloc"><p>${ech(s.consigne)}</p></div>` : ''}${copie?.trouves?.length ? '<p class="doux mot">Garde ce style, et ses sons rejoignent aussi la communauté. Ta vidéo, elle, ne part pas.</p>' : ''}`;
  const faits = {}; z.onclick = e => { const b = e.target.closest('[data-quoi]'); if (!b) return; const f = b.dataset.i === 'fond', x = f ? r?.fond ?? zik : sons[b.dataset.i];
    jouer(b, async () => { if (b.dataset.quoi === 'vrai') return lire(faits['v' + b.dataset.i] ??= url(x.extrait, 'audio/wav')); if (f) { const u = faits.fond ??= await wavDe(x.recette).then(w => { const u = URL.createObjectURL(new Blob([w], { type: 'audio/wav' })); liens.push(u); return u; }); if (sonne === b && vivant) await lire(u, 0.6); return; } jouerEffet(x.joue, 1); setTimeout(() => { if (sonne === b) taire(); }, 300 + (infos(x.joue).recette?.duree ?? infos(x.joue).duree ?? 1) * 1000); }).catch(rate); };

  /// La copie n'est pas encore assez proche : on dit quoi, et l'IA reprend son dessin face à la vidéo
  const ameliorer = () => { const d = dialogue(`<div class="pile large"><h2>Améliorer la copie</h2><textarea rows="4" maxlength="600" aria-label="Ce qui ne va pas" placeholder="Dis ce qui ne va pas. Ex. : les mains sont trop petites, la caméra bouge plus dans l'original"></textarea><p class="doux">L'aigle compare encore avec la vidéo et redessine. Tu gardes la version d'avant si tu arrêtes.</p><button class="gros">${icone('magie')}Redessiner</button></div>`); q('button.gros', d).onclick = async () => { const remarque = q('textarea', d).value.trim(); d.close(); taire(); couperSons(); film?.toile.pause?.(); try { const c = await G.copier.surMesure({ url: copie.film, releve: r, variante: s, mesures: copie.mesures, aime: '', vu: '', reprise: { libre: s.libre, temoin: r.temoin }, remarque }); const vers = vivant ? passer : aller; if (!c) { if (!vivant) aller('details', s, copie); return; } const s2 = { ...c.style, id: s.id }; vers('details', s2, { ...copie, releve: preparer(r, { vus: c.vus, temoin: c.temoin, manque: c.manque, note: c.note }, s2), manque: c.manque }); } catch (e) { rate(e); if (!vivant) aller('details', s, copie); } }; }; // partie ailleurs pendant ce temps, la personne retrouve sa copie, même si rien n'a changé
  const pied = q('.pied', n), b = (t, i, f, c = 'calme') => { const x = el(t ? `<button class="gros ${c}">${icone(i)}${t}</button>` : `<button class="rond" aria-label="${i[1]}" title="${i[1]}">${icone(i[0])}</button>`); x.onclick = () => Promise.resolve(f()).catch(rate); pied.append(x); return x; }; if (voir) return pied.remove();
  if (copie) { b('', ['corbeille', 'Jeter'], quitter); b('Modifier', 'crayon', () => passer(G.ajuster, s, { neuf: true, ...copie })); if (r?.temoin && copie.film && G.copier?.ameliorer?.(s)) b(`Améliorer ${nouveau('ameliorer')}`, 'magie', () => { if (enDessin.la) return avis("L'aigle dessine déjà un style. Attends qu'il finisse."); decouvrir('ameliorer'); ameliorer(); }); b('Garder', 'ok', async () => { await garderCopie(s, copie); avis(`« ${s.nom} » est gardé et choisi pour tes prochaines vidéos.`); aller(G.page); }, ''); }
  else { b(s.perso ? 'Modifier' : 'Faire ma version', 'crayon', () => aller(G.ajuster, s)); b('Choisir', 'ok', async () => { await G.choisir(s); avis(`Tes prochaines vidéos : « ${s.nom} ».`); aller(de); }, ''); }
};
/// Sur la carte d'un style : ouvrir sa fiche
export const versDetails = (c, s, o, premier) => { const b = el(`<button class="vers-details" aria-label="Détails de ${ech(s.nom)}">${icone('liste')}Détails${premier ? nouveau('details') : ''}</button>`), t = q('.toile', c); b.onclick = () => aller('details', s, null, o); t.after(b); t.onclick = e => { if (!e.target.closest('button')) b.click(); }; };
