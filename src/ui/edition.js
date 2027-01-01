// « Éditer » : tout ce qui s'affiche dans la vidéo se prend à la main, sur l'image ou sur la piste. On déplace, on agrandit, on coupe, on supprime.
// manier.js tient l'image, ligne.js tient la piste, places.js fait les calculs. Ici, on relie : ce qui est choisi, et ce que chaque geste change dans le projet.
import * as S from './silences.js'; import { TAILLE, clef, mise, miseDe } from './scene.js'; import { manier } from './manier.js'; import { ligne } from './ligne.js'; import { RIEN, couper, morceaux, bordDe, rogner, glisser, bouger, bougerCadre } from './places.js';
import { recaler } from './mots.js'; import { infos } from './effets.js'; import { url } from './medias.js'; import { avis, leStyle } from './base.js'; import { icone, el, ech, duree } from './outils.js';

const net = x => +x.toFixed(3), LIEU = { phrase: 'phrases', titre: 'titre', marque: 'marque' }, aPlace = g => ['texte', 'image', 'phrase', 'titre', 'marque'].includes(g), aCadre = g => g === 'visage' || g === 'ecran';
const texteDe = a => a.etapes ? a.etapes.map(e => e.texte).join(', ') : a.texte ?? `${a.valeur ?? ''} ${a.suffixe ?? ''}`.trim();

/// o : ce que l'écran de montage prête (id, p, mt, volet, temps, aller, lecture, change…)
export function edition(o) {
  const { p } = o, f = () => p.format, taille = () => TAILLE[p.format], prise = m => S.versPrise(m, o.mt().g), ici = () => S.versMontage(o.t(), o.mt().g);
  let c = null, dep = null, actif = false, allume = false; // c : la clé de ce qui est choisi ; dep : comment c'était au début du geste
  const clips = () => morceaux(o.mt().g, p.scissions);

  // ---- une clé pour chaque chose, et la chose derrière la clé
  const cle = (genre, x) => genre === 'texte' || genre === 'image' ? `${genre} ${(p.animations ?? []).indexOf(x)}` : genre === 'plan' ? `plan ${(p.plans ?? []).indexOf(x)}` : genre === 'son' ? `son ${(p.bruits ?? []).indexOf(x)}` : genre === 'phrase' ? `phrase ${x.mots[0].i}` : genre;
  const quoi = (k = c) => {
    if (!k) return null; const [genre, n] = k.split(' '), i = +n, mt = o.mt(), r = x => x && { genre, i, ...x };
    if (genre === 'texte' || genre === 'image') { const x = p.animations?.[i]; return r(x && { o: x, vu: mt.anims.find(a => a.de === x) }); } if (genre === 'plan') { const x = p.plans?.[i]; return r(x && { o: x, vu: mt.plans.find(a => a.de === x) }); }
    if (genre === 'son') return r(p.bruits?.[i] && { o: p.bruits[i], vu: mt.sons.find(s => s.de === p.bruits[i]) }); if (genre === 'auto') return r({ vu: mt.sons.find(s => !s.pose && s.t === i) }); if (genre === 'moment') return r(mt.moments[i] && { vu: mt.moments[i], o: mt.moments[i].de });
    if (genre === 'phrase') { const x = mt.blocs.find(b => b.mots[0].i === i); return r(x && { vu: x }); } if (genre === 'clip') { const x = clips()[i]; return r(x && { vu: { ...x, debut: x.m0, fin: x.m1 } }); } if (genre === 'titre') return r(mt.titre && { vu: mt.titre, o: p.carteTitre });
    if (genre === 'musique') return r(p.musique && { o: p.musique }); if (genre === 'marque') return r(p.marque && {}); return r({});
  };
  /// Les textes que le style pose tout seul deviennent les tiens : on peut les prendre un par un, et un texte enlevé ne revient pas
  const adopter = () => { const l = o.mt().auto; if (!l.length) return false; p.animations = [...p.animations ?? [], ...l].sort((a, b) => a.debut - b.debut); p.sansAuto = true; o.refaire(); return true; };
  const mesMoments = () => { if (p.mesMoments) return; const l = o.mt().moments, t = leStyle(p).moments; p.moments = [...(p.moments ?? []).filter(x => !t.includes(x.type)), ...l.map(x => x.de ?? { type: x.type, t: net(prise(x.debut)), fin: net(prise(x.fin)) })].sort((a, b) => a.t - b.t); p.mesMoments = true; o.refaire(); };

  // ---- la place à l'image
  const lirePlace = x => x.genre in LIEU ? p.places?.[f()]?.[LIEU[x.genre]] : x.o?.place?.[f()];
  const mettrePlace = (x, v) => { // v : rien pour remettre à sa place
    const poser = (d, k) => { const r = { ...d }; if (v) r[k] = v; else delete r[k]; return Object.keys(r).length ? r : undefined; };
    if (x.genre in LIEU) { const d = poser(p.places?.[f()], LIEU[x.genre]); p.places = { ...p.places, [f()]: d }; if (!d) delete p.places[f()]; } else { const d = poser(x.o.place, f()); if (d) x.o.place = d; else delete x.o.place; }
  };
  const abs = () => o.mt().abs, planIci = () => { const t = o.t(); return (p.plans ?? []).find(x => x.actif !== false && x.nom && (p.ecran || x.cadres) && t >= x.debut && t <= x.fin) ?? null; }, dispo = x => clef(x?.nom ?? o.mt().defaut, abs());
  const cadreDe = genre => { const x = planIci(), m = x ? miseDe(f(), x, abs(), p.cadres?.[f()]) : mise(f(), o.mt().defaut, abs(), p.cadres?.[f()]); return m[genre]; }, cadreNaturel = genre => mise(f(), planIci()?.nom ?? o.mt().defaut, abs())[genre];
  const mettreCadre = (genre, r, x = planIci()) => { const ote = d => { const n = { ...d, [genre]: r }; if (r === undefined) delete n[genre]; return n; }; if (x) { x.cadres = { ...x.cadres, [f()]: ote(x.cadres?.[f()]) }; } else { const k = dispo(null); p.cadres = { ...p.cadres, [f()]: { ...p.cadres?.[f()], [k]: ote(p.cadres?.[f()]?.[k]) } }; } };
  const visible = genre => { const x = planIci(), m = x ? miseDe(f(), x, abs(), p.cadres?.[f()]) : mise(f(), o.mt().defaut, abs(), p.cadres?.[f()]); return genre === 'visage' ? p.visage && m.vo > 0.5 : !!p.ecran && m.eo > 0.5; };

  // ---- choisir
  const choisir = (k, voir = true, m = null) => {
    if (k === c && m == null) { if (!k || !voir) return; } c = k; const x = quoi(); if (k && !x) c = null; table.voir(); if (x && voir) { const v = x.vu, t = ici(); if (m != null) o.aller(prise(m)); else if (v && v.debut != null && (t < v.debut + 0.05 || t > v.fin - 0.05)) { o.jouer(false); o.aller(prise(Math.min(v.debut + (x.genre === 'titre' ? 1.4 : 0.6), (v.debut + v.fin) / 2 + 0.2))); } else if (v?.t != null) o.aller(prise(v.t)); }
    o.ouvrir();
  };
  const fin = () => { o.change(); o.ouvrir(); }, garderChoix = (genre, x) => { c = cle(genre, x); };

  // ---- supprimer, couper
  const ranger = () => { p.animations?.sort((a, b) => a.debut - b.debut); p.plans?.sort((a, b) => a.debut - b.debut); p.bruits?.sort((a, b) => a.t - b.t); };
  function supprimer(k = c) {
    const x = quoi(k); if (!x || !o.libre()) return; o.pas(); const g = x.genre;
    if (g === 'texte' || g === 'image') p.animations = p.animations.filter(a => a !== x.o); else if (g === 'plan') p.plans = p.plans.filter(a => a !== x.o); else if (g === 'titre') p.sansTitre = true; else if (g === 'marque') p.marque = ''; else if (g === 'musique') { delete p.musique; o.chargerZik(); }
    else if (g === 'son') { p.bruits = p.bruits.filter(b => b !== x.o); if (!p.bruits.length) delete p.bruits; } else if (g === 'auto') { if (x.vu?.de) x.vu.de.muet = true; else p.tus = [...p.tus ?? [], net(prise(x.i))]; }
    else if (g === 'moment') { mesMoments(); const y = quoi(k)?.o; p.moments = p.moments.filter(a => a !== y); } else if (g === 'phrase') { const { i } = x.vu.mots[0], { j } = x.vu.mots.at(-1); p.mots = p.mots.map((m, n) => n >= i && n <= j ? { ...m, cache: true } : m); }
    else if (g === 'clip') { const l = clips(); if (l.length < 2) return avis("C'est le dernier morceau de ta vidéo."); couper(p, x.vu.a, x.vu.b); p.scissions = p.scissions?.filter(t => t < x.vu.a || t > x.vu.b); }
    else if (aCadre(g)) { if (!visible(g === 'visage' ? 'ecran' : 'visage')) return avis("C'est ta vidéo. Pour enlever un passage, choisis un morceau sur la piste.", 6); mettreCadre(g, false); }
    const m = x.vu?.m0; c = null; o.change(); if (g === 'clip') { const mt = o.mt(); o.aller(S.versPrise(Math.min(m, mt.duree - 0.1), mt.g)); } o.ouvrir();
  }
  function scinder() {
    if (!o.libre()) return; o.pas(); const t = o.t(), l = clips(), i = l.findIndex(x => t > x.a + 0.1 && t < x.b - 0.1); if (i < 0) return avis("Place d'abord la lecture au milieu d'un morceau."); p.scissions = [...p.scissions ?? [], net(t)].sort((a, b) => a - b); o.change(); choisir(`clip ${i + 1}`, false);
  }

  // ---- sur l'image
  const main = manier(o.scene, o.toile, {
    taille, libre: () => actif && o.libre(), choisie: () => c, cle: b => b.genre === 'phrase' ? cle('phrase', b.o) : cle(b.genre, b.o), choisir: b => { o.jouer(false); choisir(b ? b.genre === 'phrase' ? cle('phrase', b.o) : cle(b.genre, b.o) : null, false); },
    debut() { o.pas(); const x = quoi(); dep = { x, place: lirePlace(x) ?? RIEN, cadre: aCadre(x.genre) ? cadreDe(x.genre) : null, plan: planIci() }; },
    bouger(d) { if (!dep) return; if (dep.cadre) { mettreCadre(dep.x.genre, bougerCadre(dep.cadre, d, taille()), dep.plan); if (dep.plan) o.refaire(); } else { mettrePlace(dep.x, bouger(dep.place, d, taille())); if (!(dep.x.genre in LIEU)) o.refaire(); } },
    fini() { dep = null; fin(); }, enlever: () => supprimer(), double: () => editerTexte(),
  });
  const editerTexte = () => { const i = o.volet.querySelector('input.saisie,textarea'); i?.focus(); i?.select?.(); };

  // ---- sur la piste
  const PLAN = x => x.cadres && !['visage', 'entier'].includes(x.nom) ? ['epingle', 'Juste ici'] : x.nom === 'visage' ? ['personne', p.ecran ? 'Visage' : 'Juste ici'] : x.nom ? ['ecran', 'Écran'] : ['loupe', 'Zoom'], MOMENT = { noir_blanc: 'Noir et blanc', papier: 'Papier' };
  const visibles = () => o.mt().blocs.filter(b => { const mt = o.mt(); return mt.style.textes === 'karaoke' || mt.ou(b.debut + 0.01) === 'visage' || mt.ou(b.fin - 0.01) === 'visage'; });
  function lignes() {
    const mt = o.mt(), L = [], ajouter = (genre, i, nom, l, seul) => { if (l.length || seul) L.push({ genre, icone: i, nom, l }); }, seg = (genre, a, x) => ({ genre, cle: cle(genre, a.de), d: a.debut, f: a.fin, glisse: true, bords: 'gd', ...x });
    ajouter('texte', 'texte', 'Textes', [...mt.titre ? [{ genre: 'titre', cle: 'titre', d: mt.titre.debut, f: mt.titre.fin, nom: mt.titre.lignes.join(' '), titre: 'Grand titre', glisse: true, bords: 'd' }] : [], ...mt.anims.filter(a => a.type !== 'image').map(a => seg('texte', a, { nom: texteDe(a) }))]);
    ajouter('phrase', 'commentaire', 'Phrases', visibles().map(b => ({ genre: 'phrase', cle: cle('phrase', b), d: b.debut, f: Math.min(mt.duree, b.fin), nom: b.mots.map(m => m.mot).join(' ') })));
    ajouter('image', 'image', 'Images', mt.anims.filter(a => a.type === 'image').map(a => seg('image', a, { nom: a.titre ?? 'Image' })));
    ajouter('plan', 'loupe', 'Plans', mt.plans.filter(x => !x.nom || p.ecran || x.cadres).map(x => { const [i, nom] = PLAN(x); return seg('plan', x, { icone: i, nom }); }));
    ajouter('moment', 'magie', 'Effets', mt.moments.map((x, i) => ({ genre: 'moment', cle: `moment ${i}`, d: x.debut, f: x.fin, nom: MOMENT[x.type], glisse: true, bords: 'gd' })));
    ajouter('clip', 'film', 'Ta vidéo', clips().map((x, i) => ({ genre: 'clip', cle: `clip ${i}`, d: x.m0, f: x.m1, nom: '', titre: `Morceau de ${duree(x.m1 - x.m0)}`, bords: 'gd' })), true);
    ajouter('son', 'son', 'Sons', mt.sons.map(s => { const nom = infos(s.de?.nom ?? s.nom)?.nom ?? 'Son', long = infos(s.nom)?.duree ?? 0.5; return s.pose ? { genre: 'son', icone: 'son', cle: cle('son', s.de), d: s.t, f: s.t + Math.max(0.35, Math.min(2, long)), nom, glisse: true } : { genre: 'son', icone: 'son', cle: `auto ${s.t}`, d: s.t, f: s.t + 0.35, nom, titre: `${nom}, posé par le style`, faible: true }; }));
    if (p.musique) ajouter('musique', 'note', 'Musique', [{ genre: 'musique', cle: 'musique', d: 0, f: mt.duree, nom: p.musique.titre ?? 'Musique' }]); return L;
  }
  const table = ligne({
    duree: () => o.mt().duree, lignes, clips, db: o.db, choisie: () => c, choisir, libre: () => o.libre(), jouer: o.jouer, joue: o.joue, temps: ici, aller: m => o.aller(prise(m)), scinder, supprimer: () => supprimer(), double: () => editerTexte(),
    debut(it) { // on garde l'état de départ : chaque mouvement repart de lui, et « Annuler » revient juste avant le geste
      o.pas(); if (it.genre === 'moment') mesMoments(); if (it.genre === 'titre') p.carteTitre ??= { lignes: [...o.mt().titre.lignes], sous: o.mt().titre.sous }; const x = quoi(it.cle), mt = o.mt(), l = it.genre === 'clip' ? clips() : [];
      const voisins = it.genre === 'plan' ? mt.plans.filter(y => y.de !== x.o && (!y.nom || p.ecran || y.cadres)) : []; dep = { x, o: structuredClone(x.o ?? {}), g: mt.g, duree: mt.duree, l, avant: Math.max(0, ...voisins.filter(y => y.fin <= it.d + 0.05).map(y => y.fin)), apres: Math.min(mt.duree, ...voisins.filter(y => y.debut >= it.f - 0.05).map(y => y.debut)) };
    },
    bouger(it, cote, dm) {
      if (!dep) return; if (it.genre === 'clip') { const t = bordDe(dep.l, it.i ?? +it.cle.split(' ')[1], cote, dm, p.duree); dep.vers = t; const y = dep.l[+it.cle.split(' ')[1]]; o.aller(t); return cote === 'g' ? { d: it.d + t - y.a, f: it.f } : { d: it.d, f: it.f + t - y.b }; }
      Object.assign(dep.x.genre === 'titre' ? p.carteTitre : dep.x.o, glisser(it.genre, dep.o, [it.d, it.f], cote, dm, dep.g, dep.duree, dep)); o.refaire();
    },
    fini(it, cote) {
      const d = dep; dep = null; if (!d) return; if (it.genre === 'clip') { const i = +it.cle.split(' ')[1], y = d.l[i]; if (d.vers != null) { rogner(p, d.l, i, cote, d.vers); o.change(); const l = clips(), a = cote === 'g' ? d.vers : y.a, k = l.findIndex(z => a >= z.a - 0.05 && a < z.b); c = k < 0 ? null : `clip ${k}`; o.aller(cote === 'g' ? d.vers : Math.max(y.a, d.vers - 0.05)); o.ouvrir(); } return; }
      const x = d.x.o; ranger(); if (['texte', 'image', 'plan', 'son'].includes(it.genre)) garderChoix(it.genre, x); o.change(); if (it.genre === 'moment') { const i = o.mt().moments.findIndex(m => m.de === x); c = i < 0 ? null : `moment ${i}`; } const v = quoi()?.vu, t = ici(); if (v?.debut != null && (t < v.debut || t > v.fin)) o.aller(prise(v.debut + Math.min(0.6, (v.fin - v.debut) / 2))); o.ouvrir();
    },
  });
  o.n.append(table.v);

  // ---- ajouter
  const poserTexte = () => { const mt = o.mt(), t = net(o.t()), m = ici(), parle = visibles().length > 0 || mt.anims.some(x => x.type !== 'image' && x.debut < m + 2.5 && x.fin > m), a = { type: 'mot_cle', debut: t, fin: net(Math.min(p.duree, t + 2.5)), texte: 'Ton texte', libre: true, ...parle ? { place: { [f()]: { x: 0, y: f() === 'v' ? -0.5 : -0.3, e: 1 } } } : {} }; p.animations = [...p.animations ?? [], a]; ranger(); garderChoix('texte', a); o.change(); o.jouer(false); o.aller(Math.min(p.duree - 0.1, t + 0.5)); o.ouvrir(); editerTexte(); };
  const poserPlan = x => { const t = net(o.t()), a = { debut: t, fin: net(Math.min(p.duree, t + 3)), ...x }; o.poserPlan(a); garderChoix('plan', a); o.change(); o.aller(Math.min(p.duree - 0.1, t + 0.6)); o.ouvrir(); return a; };
  const poserSon = async () => { const b = await o.choisirSon(); if (!b) return; garderChoix('son', b); table.voir(); o.ouvrir(); };

  // ---- le volet : ce qu'on peut faire de ce qui est choisi
  const glissiere = (nom, v, [a, b, s], f2, apres = fin) => { const id = 'g' + nom.normalize('NFD').replace(/\W/g, ''), z = el(`<div class="ligne"><label for="${id}">${nom}</label><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"></div>`), i = z.querySelector('input'); i.oninput = () => f2(+i.value); i.onchange = () => apres(); return z; };
  const champ = (nom, v, n, f2) => { const i = el(`<input class="saisie" maxlength="${n}" aria-label="${nom}" placeholder="${nom}" value="${ech(v ?? '')}">`); i.oninput = () => { f2(i.value); o.change(); }; i.onfocus = () => o.jouer(false); return i; };
  const outils = (...l) => { const r = el('<div class="rang"></div>'); r.append(...l.filter(Boolean)); return r; }, oter = (t = 'Supprimer') => o.bouton(t, 'corbeille', () => supprimer()), tete = (i, t, s = '') => el(`<div class="tete-choix"><i>${icone(i)}</i><span><b>${ech(t)}</b>${s ? `<small>${ech(s)}</small>` : ''}</span></div>`);
  const quand = v => v ? `${duree(v.debut)} à ${duree(v.fin)}` : 'Dans un passage coupé';
  const laTaille = x => { const l = lirePlace(x) ?? RIEN; return glissiere('Taille', l.e, [0.3, 2.5, 0.01], e => { mettrePlace(x, { ...(lirePlace(x) ?? RIEN), e }); if (!(x.genre in LIEU)) o.refaire(); }); }, aSaPlace = x => lirePlace(x) ? o.bouton('Remettre à sa place', 'annuler', () => { mettrePlace(x); fin(); }) : null;
  const remettre = () => { // tout ce qui a été enlevé peut revenir
    const l = [], r = (t, f2) => l.push(o.bouton(t, 'annuler', () => { f2(); fin(); })), mt = o.mt(), k = dispo(null), g = p.cadres?.[f()]?.[k]; if (g?.visage === false) r(k === 'bulle' ? 'La bulle' : 'Le visage', () => mettreCadre('visage', undefined, null)); if (g?.ecran === false) r("L'écran", () => mettreCadre('ecran', undefined, null));
    if (p.mots?.some(m => m.cache)) r('Les phrases cachées', () => { p.mots = p.mots.map(({ cache, ...m }) => m); }); if (p.sansPhrases) r('Les phrases', () => { delete p.sansPhrases; }); if (p.sansTitre && mt.style.titre) r('Le grand titre', () => { delete p.sansTitre; }); if (p.tus?.length) r('Les sons du style', () => { delete p.tus; }); return l;
  };
  const volets = {
    rien() {
      const z = el('<div class="ajouts"></div>'), b = (t, i, f2) => { const x = el(`<button>${icone(i)}<span>${t}</span></button>`); x.onclick = () => Promise.resolve(f2()).catch(o.rate); z.append(x); }; b('Texte', 'texte', poserTexte); b('Image', 'image', async () => { const a = await o.ajouterImage(); if (a) { garderChoix('image', a); table.voir(); o.ouvrir(); } }); b('Son', 'son', poserSon); b('Zoom', 'loupe', () => poserPlan({ zoom: 1.3, libre: true })); if (p.ecran && p.visage) { b('Visage', 'personne', () => poserPlan({ nom: 'visage' })); b('Écran', 'ecran', () => poserPlan({ nom: 'entier' })); } b('Musique', 'note', () => o.montrer('son'));
      const r = remettre(); return [el(`<p class="doux mode">${icone('main')}Touche ce que tu veux changer, sur ta vidéo ou sur la piste.</p>`), el('<h2>Ajouter ici</h2>'), z, ...r.length ? [el('<h2>Faire revenir</h2>'), outils(...r)] : []];
    },
    texte(x) { const a = x.o, l = a.etapes ? a.etapes.map((e, i) => champ(`Étape ${i + 1}`, e.texte, 30, v => { a.etapes[i].texte = v; })) : a.texte != null ? [champ('Ton texte', a.texte, 80, v => { a.texte = v; })] : [champ('Le chiffre', a.valeur, 12, v => { const n = parseFloat(v.replace(/\s/g, '').replace(',', '.')); if (Number.isFinite(n)) a.valeur = n; }), champ('Après le chiffre', a.suffixe, 18, v => { a.suffixe = v; })]; if (a.sous_texte) l.push(champ('Petit texte', a.sous_texte, 40, v => { a.sous_texte = v; })); return [tete('texte', 'Ton texte', quand(x.vu)), ...l, laTaille(x), outils(aSaPlace(x), oter())]; },
    image(x) { const a = x.o; return [tete('image', a.titre ?? 'Ton image', quand(x.vu)), el(`<img class="vue-image" alt="" src="${url(o.id, a.nom)}">`), laTaille(x), outils(o.bouton(a.cadre === 'plein' ? 'Dans un cadre' : 'Plein écran', a.cadre === 'plein' ? 'image' : 'ecran', () => { a.cadre = a.cadre === 'plein' ? 'carte' : 'plein'; mettrePlace(x); fin(); }), aSaPlace(x), oter())]; },
    phrase(x) {
      const m = x.vu.mots, { i } = m[0], { j } = m.at(-1), a = el(`<textarea rows="2" aria-label="Ce qui est écrit">${ech(p.mots.slice(i, j + 1).map(w => w.mot).join(' '))}</textarea>`); let avant = a.value; a.onfocus = () => o.jouer(false); a.onblur = () => { const t = a.value.trim(); if (!t || t === avant) return; avant = t; p.mots = [...p.mots.slice(0, i), ...recaler(p.mots.slice(i, j + 1), t), ...p.mots.slice(j + 1)]; fin(); }; a.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); a.blur(); } };
      return [tete('commentaire', 'Ta phrase', quand(x.vu)), a, laTaille(x), el('<p class="doux">La taille et la place valent pour toutes tes phrases.</p>'), outils(aSaPlace(x), oter('Cacher celle-ci'), o.bouton('Cacher toutes', 'croix', () => { p.sansPhrases = true; c = null; fin(); }))];
    },
    titre(x) { const t = p.carteTitre ??= { lignes: [...x.vu.lignes, ''].slice(0, 2), sous: x.vu.sous ?? '' }; return [tete('texte', 'Grand titre', quand(x.vu)), champ('Ligne 1', t.lignes[0], 18, v => { p.carteTitre = { ...p.carteTitre, lignes: [v, p.carteTitre.lignes[1] ?? ''] }; }), champ('Ligne 2', t.lignes[1], 18, v => { p.carteTitre = { ...p.carteTitre, lignes: [p.carteTitre.lignes[0] ?? '', v] }; }), champ('Petit texte', t.sous, 34, v => { p.carteTitre = { ...p.carteTitre, sous: v }; }), laTaille(x), outils(aSaPlace(x), oter())]; },
    marque(x) { return [tete('personne', 'Ta signature', 'Toute la vidéo'), champ('@toi', p.marque, 28, v => { p.marque = v; }), laTaille(x), outils(aSaPlace(x), oter())]; },
    cadre(x) {
      const g = x.genre, y = planIci(), k = dispo(y), bulle = g === 'visage' && (k === 'bulle' || k === 'entier'), n = cadreNaturel(g), r = cadreDe(g), change = (y ? y.cadres?.[f()] : p.cadres?.[f()]?.[k])?.[g] !== undefined, mien = y && y.cadres && !['visage', 'entier'].includes(y.nom) || (y && !p.ecran);
      const l = [tete(g === 'visage' ? 'personne' : 'ecran', bulle ? 'Ta bulle' : g === 'visage' ? 'Ton visage' : 'Ton écran', y ? `Seulement de ${duree(S.versMontage(y.debut, o.mt().g))} à ${duree(S.versMontage(y.fin, o.mt().g))}` : 'Toute la vidéo'), glissiere('Taille', r[2] / n[2], [0.3, 3, 0.01], e => { const a = cadreDe(g); mettreCadre(g, bougerCadre(a, { k: e * n[2] / a[2] }, taille())); if (y) o.refaire(); })];
      if (g === 'visage') l.push(glissiere(bulle ? 'Zoom dans la bulle' : 'Zoom', p.zoomVisage ?? 1, [1, 2, 0.01], v => { p.zoomVisage = v; }));
      if (!y) l.push(o.bouton('Changer seulement ici', 'epingle', () => { const nom = dispo(null); poserPlan({ nom, cadres: { [f()]: {} } }); c = g; table.voir(); o.ouvrir(); }), el('<p class="doux">Sinon, ce que tu fais vaut pour toute la vidéo.</p>'));
      l.push(outils(change ? o.bouton('Remettre à sa place', 'annuler', () => { mettreCadre(g, undefined); fin(); }) : null, mien ? o.bouton('Comme le reste', 'croix', () => { p.plans = p.plans.filter(z => z !== y); fin(); }) : null, visible(g === 'visage' ? 'ecran' : 'visage') ? oter(bulle ? 'Enlever la bulle' : 'Enlever') : null)); return l;
    },
    plan(x) { const a = x.o, [i, nom] = PLAN(a); return [tete(i, nom === 'Zoom' ? 'Zoom' : nom === 'Juste ici' ? 'Place changée ici' : nom === 'Visage' ? 'Visage en grand' : 'Écran entier', quand(x.vu)), ...a.zoom ? [glissiere('Force du zoom', a.zoom, [1.05, 2, 0.01], v => { a.zoom = v; o.refaire(); })] : [], el('<p class="doux">Fais-le glisser sur la piste, ou tire ses bords.</p>'), outils(oter())]; },
    moment(x) { return [tete('magie', MOMENT[x.vu.type], quand(x.vu)), el('<p class="doux">Fais-le glisser sur la piste, ou tire ses bords.</p>'), outils(o.bouton(`En ${x.vu.type === 'papier' ? 'noir et blanc' : 'papier'}`, 'palette', () => { const t = x.vu.type === 'papier' ? 'noir_blanc' : 'papier'; if (!leStyle(p).moments.includes(t)) return avis("Ce style n'a pas cet effet."); mesMoments(); quoi().o.type = t; fin(); }), oter())]; },
    son(x) { const b = x.o, nom = infos(b.nom)?.nom ?? 'Ton son'; return [tete('son', nom, duree(x.vu?.t ?? 0)), outils(o.bouton('Écouter', 'lecture', () => o.ecouterIci(b.t)), o.bouton('Changer', 'refaire', async () => { const k = await o.choisirEffet(nom); if (!k) return; b.nom = k; b.mien = true; fin(); o.ecouterIci(b.t); }), oter())]; },
    auto(x) { if (!x.vu) return volets.rien(); return [tete('son', infos(x.vu.nom)?.nom ?? 'Un son', `Posé par le style, à ${duree(x.vu.t)}`), outils(o.bouton('Écouter', 'lecture', () => o.ecouterIci(prise(x.vu.t))), oter())]; },
    clip(x) { return [tete('film', 'Ce morceau', `${(x.vu.b - x.vu.a).toFixed(1).replace('.', ',')} s`), el('<p class="doux">Tire ses bords pour le raccourcir, ou pour reprendre ce qui a été coupé.</p>'), outils(o.bouton('Couper ici', 'ciseaux', scinder), oter())]; },
    musique() { const m = p.musique; return [tete('note', m.titre ?? 'Musique', 'Toute la vidéo'), glissiere('Volume', 36 - (m.sous ?? 17), [6, 30, 0.5], v => { m.sous = 36 - v; o.niveauZik(); }), outils(o.bouton('Changer', 'note', () => o.montrer('son')), oter())]; },
  };
  return {
    /// Ce que l'écran montre à droite
    volet() { const x = quoi(); if (c && !x) c = null; const k = c ? aCadre(x.genre) ? 'cadre' : x.genre : 'rien'; o.volet.append(...volets[k](x)); o.volet.dataset.choix = k; if (k !== 'rien') { const b = el(`<button class="lien">Ajouter autre chose</button>`); b.onclick = () => choisir(null); o.volet.append(b); } table.voir(); },
    allumer(x) { if (x === actif) return; actif = x; if (!x) { c = null; main.voir([]); return; } if (adopter()) o.figer(); table.voir(); if (!allume) { allume = true; setTimeout(() => o.vivant() && table.vignettes(url(o.id, p.visage ? p.camera : p.ecran), p.duree), 700); } },
    /// Le montage a été recalculé
    rafraichir() { if (!actif) return; if (o.mt().auto.length) return adopter(); if (!quoi()) c = null; table.voir(); },
    tic(m, boites) { if (!actif) return; table.tic(m); main.voir(boites ?? []); },
    jouer: x => table.jouer(x), fermer: () => table.fermer(),
    touche(e, saisie) {
      if (!actif || saisie || !o.libre()) return false; const k = e.key;
      if ((k === 'Delete' || k === 'Backspace') && c) { supprimer(); return true; } if (k === 'Escape' && c) { choisir(null); return true; } if ((k.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey && !e.altKey) || (k.toLowerCase() === 'b' && (e.metaKey || e.ctrlKey))) { scinder(); return true; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return false;
      if (e.altKey) { const x = quoi(); if (!x || !(aPlace(x.genre) || aCadre(x.genre))) return false; const v = { dx: d[0] * 10, dy: d[1] * 10 }; if (aCadre(x.genre)) { mettreCadre(x.genre, bougerCadre(cadreDe(x.genre), v, taille())); if (planIci()) o.refaire(); } else { mettrePlace(x, bouger(lirePlace(x) ?? RIEN, v, taille())); if (!(x.genre in LIEU)) o.refaire(); } o.change(); return true; }
      if (d[0]) { o.jouer(false); o.aller(prise(Math.max(0, ici() + d[0] * (e.shiftKey ? 1 : 1 / 30) + (d[0] > 0 ? 0.001 : -0.001)))); return true; } return false;
    },
    choisir, choisie: () => c, supprimer, scinder, table, main, lignes,
  };
}
