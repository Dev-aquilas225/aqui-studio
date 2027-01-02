// Les pages du menu : styles, ajouter un style, sons, mon Claude, montages, réglages.
import { q, E, avis, rate, enClair, regler, neuf, decouvrir, ecran, auDepart, pages, aller, dialogue, demander, voile, boutons, surChoix, options, depot, verifierClaude, verifierChatGPT, verifierIA, lireCompteur, dessinerMenu, choixIA, etatIA, IAS, logoIA, prete, choisie, prendreIA, conseil, fermee, majPrete, recharger, auSolde, retour, nouvelId, enregistrer } from './base.js'; import { aImporter, nomsImport, proposerImport } from './importer.js';
import { icone, aigle, ech, el, pluriel } from './outils.js';
import { FIXES, TEXTES, POLICES, MOMENTS, COUPES, POSITIONS, PARLE, PAR_DEFAUT, nettoyerStyle, trouverStyle } from './styles.js';
import { infos } from './effets.js'; import { NEUF, new_, lireSons, relireSons, garderSons, listeEffets, menuEffets, wavDe, fondCopie } from './sons.js'; import { BANQUE, nombre } from './banque.js'; import { rayonnage } from './rayonnage.js'; import { apercu, vitrine, petitFilm, jouerEffet, couperSons } from './apercu.js'; import { lireStyle } from './montage.js'; import { etudier } from './etude.js'; import * as V from './medias.js'; import { boutonGoogle, lireCompte } from './compte.js'; import { GENRES, genre, preparer, garderCopie, passer, finCopie, versDetails } from './details.js'; import { nettoyerVariante } from './motion/variante.js';
const PASSAGE = "Ta clé sert jusqu'à la fermeture : ce Linux n'a pas de trousseau pour la garder.";

const titre = t => `<h1>${t}</h1>`;

// ---------------------------------------------------------------- styles : les miens, et ceux de la communauté
export const onglets = (k, l, f) => { const n = el(`<div class="choix haut" role="group">${l.map(([x, t, nb]) => `<button data-k="${x}" aria-pressed="${x === k}">${t}<small class="nb">${nb}</small></button>`).join('')}</div>`); surChoix(n, x => x !== k && f(x)); n.compter = (x, nb) => { q(`[data-k=${x}] .nb`, n).textContent = nb; }; return n; };
const ongletsStyles = k => onglets(k, [['styles', 'Mes styles', FIXES.length + E.perso.length], ['communaute', 'Communauté', FIXES.length + E.nbPublics]], aller); export const lirePublics = async () => { const r = await studio.communaute(), l = r.styles ?? []; r.anims = l.filter(x => x.style?.motion === true); r.styles = l.filter(x => x.style?.motion !== true); E.nbPublics = r.styles.length; E.nbAnims = r.anims.length; E.motionPublic = r.motion === true; return r; }; // motion design et montage, chacun chez soi
export const recent = s => s.perso && Date.now() - parseInt(s.id.slice(6), 36) < NEUF; // l'identifiant d'un style dit quand il est né
export const ETATS = { attente: ['temps', 'En attente'], public: ['monde', 'Public'], refuse: ['croix', 'Refusé'] };
function carte(s, v, rang, neuf) { const c = el(`<div class="style" data-id="${ech(s.id)}"><span class="toile"></span>${neuf ? new_ : ''}<b>${ech(s.nom)}</b>${s.auteur ? `<small class="par">par ${ech(s.auteur)}</small>` : ''}<small>${ech(s.phrase)}</small><div class="rang">${rang}</div></div>`); q('.toile', c).append(v.toile); return c; }
const ecouter = (s, v) => () => v.mt && !v.mt.sons.length ? avis('Ce style ne met pas de sons.') : v.ecouter();
const choisir = async s => { await regler({ style: s.id }); avis(`Tes prochaines vidéos : « ${s.nom} ».`); };
pages.styles = async () => {
  [E.films, E.partages] = [new Set(await studio.films()), await studio.partages(false)];
  const n = el('<div class="page"><div class="styles"><button class="style neuf"><span class="toile">' + icone('plus') + '</span><b>Ajouter un style</b><small>Un lien, une vidéo, ou tes mots</small></button></div></div>'); const tete = ongletsStyles('styles');
  aImporter().then(({ l }) => { if (!l.length || !n.isConnected) return; const b = el(`<button class="style neuf reprendre"><span class="toile">${aigle()}</span><b>Importer mes styles ${neuf('importIA')}</b><small>${ech(nomsImport(l))}</small></button>`); b.onclick = () => aller('importer'); q('.neuf', n).after(b); }, () => {});  ecran([titre('Styles'), tete], n, 'styles'); let vivant = true; auDepart(() => { vivant = false; couperSons(); }); lirePublics().then(() => tete.compter('communaute', FIXES.length + E.nbPublics), () => {});
  q('.neuf', n).onclick = () => aller('ajouter'); const choisi = () => E.reg.style ?? PAR_DEFAUT;
  const marquer = () => { for (const c of n.querySelectorAll('[data-id]')) { const on = c.dataset.id === choisi(); c.classList.toggle('choisi', on); q('.prendre', c).innerHTML = on ? `${icone('ok')}Mon style` : 'Choisir'; } };
  for (const s of [...FIXES, ...[...E.perso].reverse()]) {
    const v = vitrine(s), c = carte(s, v, `<button class="gros petit prendre"></button><button class="rond" data-a="son" aria-label="Écouter ${ech(s.nom)}">${icone('son')}</button><button class="rond" data-a="regler" aria-label="${s.perso ? 'Modifier' : 'Personnaliser'} ${ech(s.nom)}">${icone('crayon')}</button>`, recent(s));
    q('.prendre', c).onclick = () => choisir(s).then(marquer, rate); q('[data-a=son]', c).onclick = ecouter(s, v); q('[data-a=regler]', c).onclick = () => aller('ajuster', s);
    versDetails(c, s, {}, s === FIXES[0]); if (s.perso) [...n.querySelectorAll('.neuf')].at(-1).after(c); else q('.styles', n).append(c);
  }
  marquer(); await suivrePartages(n, E.perso, () => vivant);
};
/// Où en sont les styles que j'ai partagés : un badge sur chacun, et un mot quand Aquilas vient de répondre
export async function suivrePartages(n, miens, vivant) {
  const badges = () => { for (const c of n.querySelectorAll('[data-id]')) { q('.badge', c)?.remove(); const p = E.partages[c.dataset.id], s = p && miens.find(s => s.id === c.dataset.id); if (!s) continue; const [i, t] = ETATS[p.etat] ?? ETATS.attente, b = el(`<button class="badge en-${p.etat}">${icone(i)}${t}</button>`); b.onclick = e => { e.stopPropagation(); etatPartage(s); }; q('.toile', c).append(b); } };
  badges(); if (!Object.keys(E.partages).length) return; const avant = E.partages; E.partages = await studio.partages().catch(() => avant); if (!vivant()) return; badges();
  for (const [id, p] of Object.entries(E.partages)) if (avant[id]?.etat === 'attente' && p.etat !== 'attente') { const s = miens.find(s => s.id === id); if (s) avis(p.etat === 'public' ? `« ${s.nom} » est validé : tout le monde peut l'utiliser.` : `« ${s.nom} » n'a pas été accepté.`, 7); }
}
/// Où en est un style que j'ai voulu rendre public
export async function etatPartage(s) {
  const G = genre(s), p = E.partages[s.id], T = { attente: ['En attente', 'Aqui Studio le regarde avant de le montrer.'], public: ['Public', "Tout le monde peut l'utiliser."], refuse: ['Pas accepté', p.motif || 'Tu peux le modifier et le renvoyer.'] }[p.etat], refuse = p.etat === 'refuse';
  const d = dialogue(`<div class="pile"><h2>${T[0]}</h2><p>${ech(T[1])}</p><div class="droite"><button class="gros calme" id="r">${refuse ? 'Garder pour moi' : 'Retirer'}</button><button class="gros" id="f">${refuse ? 'Modifier' : 'Fermer'}</button></div></div>`);
  q('#f', d).onclick = () => { d.close(); if (refuse) aller(G.ajuster, s); }; q('#r', d).onclick = async () => { try { await studio.retirer(s.id); d.close(); avis(refuse ? 'Il reste à toi seul.' : `« ${s.nom} » n'est plus public.`); aller(G.page); } catch (e) { rate(e); } };
}

pages.communaute = async () => {
  E.films = new Set(await studio.films());
  const n = el(`<div class="page"><div class="styles"><button class="style neuf"><span class="toile">${icone('plus')}</span><b>Partage le tien</b><small>Crée un style, rends-le public</small></button></div></div>`), z = q('.styles', n), dernier = q('.neuf', n); dernier.onclick = () => aller('ajouter');
  const tete = ongletsStyles('communaute'); ecran([titre('Styles'), tete], n, 'styles'); let vivant = true; auDepart(() => { vivant = false; couperSons(); }); z.voir = []; const tous = () => { for (const f of z.voir) f(); };
  // les six d'Aquilas Dev sont toujours là, même sans Internet ; « Choisir » prend le style de l'app, sans en faire une copie
  for (const s of FIXES) {
    const v = vitrine(s), c = carte(s, v, `<button class="gros petit prendre"></button><button class="rond" data-a="son" aria-label="Écouter ${ech(s.nom)}">${icone('son')}</button>`), prendre = q('.prendre', c), voir = () => { const on = (E.reg.style ?? PAR_DEFAUT) === s.id; c.classList.toggle('choisi', on); prendre.innerHTML = on ? `${icone('ok')}Mon style` : 'Choisir'; };
    voir(); z.voir.push(voir); prendre.onclick = () => choisir(s).then(tous, rate); q('[data-a=son]', c).onclick = ecouter(s, v); versDetails(c, s, { de: 'communaute' }); dernier.before(c);
  }
  let r; try { r = await lirePublics(); } catch (e) { if (vivant) { const b = el(`<div class="bandeau">${icone('monde')}<b>${ech(enClair(e))}</b><button class="gros petit">Réessayer</button></div>`); q('button', b).onclick = () => aller('communaute'); n.append(b); } return; } if (!vivant || !r.ouvert) return; tete.compter('communaute', FIXES.length + E.nbPublics);
  const premier = z.firstElementChild; // les nouveaux passent devant
  for (const x of r.styles) {
    const s = nettoyerStyle({ ...x.style, auteur: x.auteur }, x.id), c = carte(s, { toile: el(`<span class="charge">${aigle()}</span>`) }, `<button class="gros petit prendre"></button><button class="rond" data-a="son" aria-label="Écouter ${ech(s.nom)}">${icone('son')}</button>`, x.neuf), prendre = q('.prendre', c), mien = () => E.perso.find(p => p.modele === x.id); let v;
    const voir = () => { const m = mien(), on = m && m.id === E.reg.style; prendre.innerHTML = on ? `${icone('ok')}Mon style` : m ? 'Choisir' : `${icone('plus')}Prendre`; c.classList.toggle('choisi', !!on); }; voir();
    prendre.onclick = async () => { try { let m = mien(); if (!m) { m = nettoyerStyle({ ...s, modele: x.id }, nouvelId()); await enregistrer(m); tete.compter('styles', FIXES.length + E.perso.length); } await choisir(m); tous(); } catch (e) { rate(e); } }; z.voir.push(voir); versDetails(c, s, { de: 'communaute', voir: true }); (x.neuf ? premier : dernier).before(c);
    studio.filmPublic(x.id, x.film).then(nom => { if (!vivant) return; v = petitFilm(`/films/${nom}.mp4`); q('.toile', c).replaceChildren(v.toile); q('[data-a=son]', c).onclick = v.ecouter; }, () => {});
  }
};

// ---- modifier un style, ou en faire sa version
pages.ajuster = async (origine, { neuf, manque, trouves = [], essai, releve, film } = {}) => {
  await lireSons(); const SONS = listeEffets(); for (const x of trouves) if (x.type === 'effet') SONS[x.id] = { nom: x.nom + ' · New' };
  let s = nettoyerStyle(origine.perso ? origine : { ...origine, auteur: '', nom: `Mon ${origine.nom}`.slice(0, 24) }, origine.perso ? origine.id : nouvelId()); if (essai) s = nettoyerStyle({ ...s, sons: { ...s.sons, ...essai } }, s.id); for (const k of Object.values(s.sons)) if (typeof k === 'string' && !SONS[k] && !BANQUE[k]) SONS[k] = { nom: infos(k)?.nom ?? 'Son' }; const v = apercu(s), partage = E.partages?.[s.id], aMoi = !s.modele; let qui = 'moi', touche = false;
  const n = el(`<div class="reglage"><div class="scene"></div><div class="colonne"><div class="volet"></div><div class="droite pied"></div></div></div>`); q('.scene', n).append(v.toile);
  ecran([retour(() => neuf ? quitter() : aller('styles')), titre(neuf ? 'Ton nouveau style' : origine.perso ? 'Modifier' : 'Ma version')], n); const z = q('.volet', n), pied = q('.pied', n);
  const quitter = async () => { if (await demander('Jeter ce style ?', "Il n'est pas encore gardé.", 'Jeter', 'Revenir')) aller('styles'); };
  const maj = x => { touche = true; s = nettoyerStyle({ ...s, ...x, couleurs: { ...s.couleurs, ...x.couleurs }, sons: { ...s.sons, ...x.sons }, image: { ...s.image, ...x.image } }, s.id); v.changer(s); };
  const interrupteur = (id, t, on) => `<div class="ligne"><label for="${id}">${t}</label><input class="inter" type="checkbox" id="${id}" ${on ? 'checked' : ''}></div>`, curseur = (id, t, a, b, p, x) => `<div class="ligne"><label for="${id}">${t}</label><input type="range" id="${id}" min="${a}" max="${b}" step="${p}" value="${x}"></div>`, liste = (id, t, o, x) => `<div class="ligne"><label for="${id}">${t}</label><select class="saisie" id="${id}">${o === SONS ? menuEffets(o, x) : options(o, x)}</select></div>`;
  function peindre() {
    const h = z.scrollTop; z.innerHTML = `${manque ? `<div class="bloc note"><b>Ce qui ne passe pas</b><p>${ech(manque)}</p></div>` : ''}<input class="saisie nom" id="nom" maxlength="24" aria-label="Nom du style" value="${ech(s.nom)}">
      ${partage ? `<div class="ligne"><label>${ETATS[partage.etat][1]}</label><button class="gros petit calme" id="etat">Voir</button></div>` : aMoi ? `<div class="choix qui" role="group" aria-label="Qui peut l'utiliser"><button data-k="moi" aria-pressed="${qui === 'moi'}">${icone('cadenas')}Moi seul</button><button data-k="tous" aria-pressed="${qui === 'tous'}" ${E.sys.enLigne ? '' : 'disabled'}>${icone('monde')}Tout le monde${E.sys.enLigne ? '' : ' : bientôt'}</button></div>` : ''}
      ${trouves.length && !releve ? `<div class="bloc trouves"><b>${pluriel(trouves.length, 'son')} recréé${trouves.length > 1 ? 's' : ''}</b><div>${trouves.map((x, i) => `<button class="gros petit calme" data-trouve="${i}">${icone(x.type === 'fond' ? 'note' : 'son')}${ech(x.nom)}</button>`).join('')}</div><small>Garde ce style, et ils rejoignent aussi la communauté. Ta vidéo, elle, ne part pas.</small></div>` : ''}
      <h2>Textes</h2>${liste('textes', 'Forme', TEXTES, s.textes)}${s.textes === 'aucun' ? '' : `${liste('police', 'Écriture', POLICES, s.police)}<div class="ligne"><label>Couleurs</label><div class="teintes"><input type="color" data-c="texte" aria-label="Texte" value="${s.couleurs.texte}"><input type="color" data-c="accent" aria-label="Mots forts" value="${s.couleurs.accent}"><input type="color" data-c="fond" aria-label="Carte et contour" value="${s.couleurs.fond}"></div></div>${curseur('taille', 'Taille', 0.7, 1.4, 0.01, s.taille)}${interrupteur('majuscules', 'Majuscules', s.majuscules)}`}
      ${['cartes', 'titres', 'editorial'].includes(s.textes) ? liste('position', 'Place', { haut: 'Au-dessus de la tête', bas: POSITIONS.bas }, s.position === 'haut' ? 'haut' : 'bas') : ''}${s.textes === 'karaoke' ? `${liste('position', 'Place', POSITIONS, s.position)}${interrupteur('contour', 'Contour', s.contour)}${interrupteur('boite', 'Mot dans une boîte', s.surligne === 'boite')}` : ''}
      <h2>Image</h2>${liste('coupes', 'Aux coupes', COUPES, s.coupes)}${curseur('alterne', 'Plans serrés', 1, 1.35, 0.01, s.alterne)}${s.alterne > 1 ? curseur('rythme', 'Plans longs', 1.2, 12, 0.1, s.rythme) : ''}${curseur('saturation', 'Couleurs', 0, 1.6, 0.01, s.image.saturation)}${interrupteur('titre', 'Grand titre au début', s.titre)}${PARLE.includes(s.textes) && s.textes !== 'karaoke' ? Object.entries(MOMENTS).map(([k, t]) => interrupteur('m-' + k, t, s.moments.includes(k))).join('') : ''}
      <h2>Sons</h2>${liste('s-texte', 'Sur les textes', SONS, s.sons.texte)}${liste('s-coupe', 'Sur les coupes', SONS, s.sons.coupe)}${s.moments.length ? liste('s-moment', 'Sur les passages', SONS, s.sons.moment) : ''}${s.titre ? liste('s-titre', 'Sur le grand titre', SONS, s.sons.titre) : ''}${curseur('volume', 'Volume', 0, 1, 0.01, s.sons.volume)}${PARLE.includes(s.textes) ? interrupteur('partout', 'À chaque groupe de mots', s.sons.partout) : ''}
      <div class="ligne fond-style"><label>Musique</label>${s.musique ? `<button class="rond" data-fond="ecouter" aria-label="Écouter ${ech(s.musique.nom)}">${icone('lecture')}</button><b>${ech(s.musique.nom)}</b><button class="gros petit calme" data-fond="vraie">${s.musique.fichier ? 'Changer' : 'Mettre la vraie'}</button><button class="rond" data-fond="oter" aria-label="Sans musique">${icone('croix')}</button>` : `<button class="gros petit calme" data-fond="vraie">${icone('plus')}Ajouter</button>`}</div>
      <h2>Conseils pour l'IA</h2><textarea id="consigne" rows="3" maxlength="600" aria-label="Conseils pour l'IA" placeholder="Ex. : mets en valeur les chiffres">${ech(s.consigne)}</textarea>`; z.scrollTop = h;
  }
  peindre(); z.addEventListener('click', e => { const b = e.target.closest('.qui [data-k]'); if (b) { qui = b.dataset.k; for (const x of z.querySelectorAll('.qui button')) x.setAttribute('aria-pressed', x === b); garder.textContent = qui === 'tous' ? 'Continuer' : 'Garder'; } else if (e.target.closest('#etat')) etatPartage(s); const t = trouves[e.target.closest('[data-trouve]')?.dataset.trouve]; if (t) { couperSons(); if (t.type === 'fond') fond.basculer(t); else { fond.taire(); jouerEffet(t.id, 1); } } const g = e.target.closest('[data-fond]')?.dataset.fond; if (g) musiqueDuStyle(g, e.target.closest('button')).catch(rate); }); const fond = lecteurFond(), vraie = new Audio(); vraie.volume = 0.6; auDepart(() => vraie.pause());
  async function musiqueDuStyle(g, b) { couperSons(); const joue = !vraie.paused || fond.joue; vraie.pause(); fond.taire(); if (g === 'ecouter') { b.innerHTML = icone(joue ? 'lecture' : 'pause'); if (joue) return; if (s.musique.fichier) { vraie.src = V.url('_musiques', s.musique.fichier); return vraie.play(); } return fond.basculer({ id: 'style', recette: s.musique.recette }); } if (g === 'oter') maj({ musique: null }); else { const x = await studio.ajouterMusique(); if (!x) return; maj({ musique: { ...s.musique, nom: x.titre, fichier: x.nom } }); avis(`« ${x.titre} » suivra ce style. Elle reste sur ton ordinateur.`); } peindre(); } auDepart(() => { couperSons(); fond.taire(); if (releve) finCopie(); });
  z.addEventListener('input', e => {
    const t = e.target, id = t.id, x = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.c) maj({ couleurs: { [t.dataset.c]: x } }); else if (id === 'nom') { touche = true; s.nom = x.trim().slice(0, 24) || s.nom; } else if (id === 'saturation') maj({ image: { saturation: +x } }); else if (id === 'volume') maj({ sons: { volume: +x } }); else if (id === 'partout') maj({ sons: { partout: x } }); else if (id === 'boite') maj({ surligne: x ? 'boite' : 'couleur' });
    else if (id.startsWith('m-')) { maj({ moments: x ? [...s.moments, id.slice(2)] : s.moments.filter(m => m !== id.slice(2)) }); peindre(); } else if (id.startsWith('s-')) { maj({ sons: { [id.slice(2)]: x } }); couperSons(); jouerEffet(x, s.sons.volume); } else if (['taille', 'alterne', 'rythme'].includes(id)) { const av = s.alterne > 1; maj({ [id]: +x }); if (av !== s.alterne > 1) { peindre(); q('#' + id, z).focus(); } } else { maj({ [id]: x }); if (['textes', 'titre'].includes(id)) { peindre(); q('#' + id, z).focus(); } }
  });
  const b = (t, i, f, c = 'calme') => { const x = el(`<button class="${t ? `gros ${c}` : 'rond'}" ${t ? '' : `aria-label="${i[1]}"`}>${icone(t ? i : i[0])}${t}</button>`); x.onclick = () => Promise.resolve(f()).catch(rate); pied.append(x); return x; };
  b('', ['son', 'Écouter'], ecouter(s, v));
  if (origine.perso && !neuf) { b('', ['dehors', 'Partager ce style dans un fichier'], async () => { if (await studio.sortirStyle(s)) avis('Style enregistré. Envoie le fichier à qui tu veux.'); }); b('', ['corbeille', 'Supprimer ce style'], async () => { if (!await demander('Supprimer ce style ?', `« ${s.nom} ». Tes vidéos déjà faites ne changent pas.${partage && partage.etat !== 'refuse' ? ' Il sera aussi retiré de la communauté.' : ''}`, 'Supprimer')) return; if (partage) await studio.retirer(s.id); await studio.jeterStyle(s.id); E.perso = E.perso.filter(x => x.id !== s.id); if (E.reg.style === s.id) await regler({ style: PAR_DEFAUT }); aller('styles'); }); }
  if (neuf) b('', ['corbeille', 'Jeter'], quitter); if (neuf ? releve : origine.perso) b('', ['liste', 'Détails'], () => neuf ? passer('details', s, { releve, film, manque, trouves }) : aller('details', s));
  const garder = b('Garder', 'ok', async () => {
    if (neuf || !origine.perso) await garderCopie(s, { trouves, releve }); else await enregistrer(s); if (qui === 'tous' || (partage && partage.etat !== 'attente' && touche && await demander('Envoyer cette version ?', partage.etat === 'public' ? "L'ancienne reste visible jusqu'à la validation." : 'Elle sera regardée à nouveau.', 'Envoyer', 'Pas maintenant'))) return aller('partager', s);
    avis(`« ${s.nom} » est gardé${neuf || !origine.perso ? ' et choisi pour tes prochaines vidéos' : ''}.`); aller('styles');
  }, '');
};

// ---- le rendre public : on choisit l'extrait qui le montre, dans une de ses vidéos
pages.partager = async s => {
  if (!E.compte || E.compte.bloque) { const c = E.compte, v = el(`<div class="attente rien">${aigle()}<b>${c ? 'Ce compte ne peut plus partager' : 'Connecte-toi pour partager'}</b><p class="doux">${c ? 'Ton style reste sur cet ordinateur.' : 'Ton style est gardé. Les autres ne verront que le nom que tu choisis, jamais ton adresse.'}</p></div>`); if (!c) v.append(boutonGoogle(() => aller('partager', s))); return ecran([retour(() => aller('styles')), titre(`Rendre « ${ech(s.nom)} » public`)], v); }
  const LONG = 8, prises = [.../^(claude|chatgpt|gemini):/.test(s.source) && (await studio.films()).includes(s.id) ? [{ id: s.id, titre: 'Ta vidéo', finie: `/films/${s.id}.mp4`, fichiers: [] }] : [], ...(await studio.lister()).filter(p => !p.brut && p.camera && p.visage !== false && p.mots?.length)]; // d'abord la vidéo venue avec le style
   let choix = prises[0], de = 0, rendu, n0 = 0;
  if (!choix) { const v = el(`<div class="attente rien">${aigle()}<b>Il faut une vidéo à toi</b><p class="doux">Monte une vidéo avec ce style : c'est elle qui le montrera aux autres.</p><button class="gros">Mes vidéos</button></div>`); q('button', v).onclick = () => aller('accueil'); return ecran([retour(() => aller('styles')), titre(`Rendre « ${ech(s.nom)} » public`)], v); }
  const n = el(`<div class="reglage"><div class="scene"></div><div class="colonne"><div class="volet"><h2>Montre-le avec</h2><div class="extraits"></div><div class="ligne" id="ou" hidden><label for="de">Début</label><input type="range" id="de" min="0" value="0" step="0.5"></div>
    <h2>Signé</h2><input class="saisie" data-tape id="par" maxlength="24" aria-label="Ton nom" placeholder="Ton nom ou ton @" value="${ech(E.reg.auteur ?? E.reg.marque ?? '')}"><label class="accord"><input type="checkbox" id="oui"><span>On me voit dans cet extrait et je suis d'accord pour le montrer à tout le monde. S'il y a quelqu'un d'autre, il est d'accord aussi.</span></label></div>
    <div class="pile pied-partage"><p class="doux">Aqui Studio le regarde avant de le montrer. Tu peux le retirer quand tu veux.</p><button class="gros large" id="envoyer" disabled>${icone('monde')}Envoyer</button></div></div></div>`), scene = q('.scene', n), z = q('.extraits', n), env = q('#envoyer', n);
  let vivant = true; ecran([retour(() => aller('styles')), titre(`Rendre « ${ech(s.nom)} » public`)], n); auDepart(() => { vivant = false; couperSons(); if (rendu) URL.revokeObjectURL(rendu.url); });
  const pret = () => { env.disabled = !rendu || !q('#par', n).value.trim() || !q('#oui', n).checked; }; q('#par', n).oninput = pret; q('#oui', n).onchange = pret;
  const ouvertes = {}, ouvrir = p => ouvertes[p.id] ??= (async () => { const x = { ...p, format: 'v', disposition: 'visage', ecran: null, musique: null, images: [], animations: (p.animations ?? []).filter(a => a.type !== 'image') }; return { projet: x, ...await V.preparer(p.id, x) }; })(); // le visage seulement : ni son écran, ni sa musique
  const poser = octets => { rendu = { octets, url: URL.createObjectURL(new Blob([octets], { type: 'video/mp4' })) }; const v = petitFilm(rendu.url), b = el(`<button class="rond entendre" aria-label="Écouter">${icone('son')}</button>`); b.onclick = v.ecouter; scene.replaceChildren(v.toile, b); pret(); };
  async function rendre() {
    const ici = ++n0; if (rendu) URL.revokeObjectURL(rendu.url); rendu = null; pret(); couperSons(); scene.replaceChildren(el(`<div class="attente">${aigle()}</div>`));
    try {
      if (choix.finie) { q('#ou', n).hidden = true; const { coupes } = await etudier(choix.finie), { coupe, texte, volume: vol } = s.sons, sons = [...coupes.map(t => ({ t, nom: coupe, vol })), ...coupes.length < 2 ? [{ t: 0.6, nom: coupe, vol }, { t: 2, nom: texte, vol }, { t: 3.4, nom: texte, vol }] : []].filter(x => infos(x.nom)); const octets = await V.extraire(choix.finie, { de: 0, long: LONG, sons }); if (ici !== n0 || !vivant) return; return poser(octets); } // ni sa voix ni sa musique : la musique est peut-être à quelqu'un d'autre
      const o = await ouvrir(choix), max = V.monter(o.projet, s).duree; if (ici !== n0) return; q('#de', n).max = Math.max(0, Math.floor((max - 4) * 2) / 2); q('#ou', n).hidden = max < 6; const x = await V.exporter({ id: choix.id, projet: o.projet, style: s, son: o.son, act: o.act, extrait: { de, long: LONG } }); if (ici !== n0 || !vivant) return;
      poser(x.octets);
    } catch (e) { if (ici === n0) { scene.replaceChildren(); rate(e); } }
  }
  for (const p of prises) {
    const b = el(`<button aria-pressed="${p === choix}">${p.fichiers.includes('miniature.jpg') ? `<img alt="" src="${V.url(p.id, 'miniature.jpg')}">` : `<span>${icone('film')}</span>`}<small>${ech(p.titre)}</small></button>`);
    b.onclick = () => { choix = p; de = 0; q('#de', n).value = 0; q('#oui', n).checked = false; for (const x of z.children) x.setAttribute('aria-pressed', x === b); rendre(); }; z.append(b);
  }
  q('#de', n).onchange = e => { de = +e.target.value; rendre(); };
  env.onclick = async () => { const auteur = q('#par', n).value.trim(), w = voile("L'aigle emporte ton style"); try { await regler({ auteur }); const nu = !!choix.finie; await studio.garderFilm(nu ? s.id + '-public' : s.id, rendu.octets); await studio.partager(s, auteur, nu); avis('Envoyé. Il apparaîtra dans la communauté après validation.', 7); aller('styles'); } catch (e) { rate(e); if (!await lireCompte()) aller('partager', s); } finally { w.fin(); } };
  rendre();
};


// ---- ajouter un style, de montage ou de motion design : la même page, seul ce qu'on demande à l'IA change
GENRES.montage.copier = { tache: 'style', exemple: 'Ex. : de gros textes jaunes en bas, un pop à chaque mot, des coupes rapides', moyen: () => etatIA().ok ? E.reg.ia : null, lire: lireStyle, nettoyer: (d, { neufs, joue }, plus) => nettoyerStyle({ ...d, ...plus, sons: { ...d.sons, ...joue }, ...fondCopie(neufs) }, nouvelId()), // ce qu'on a mesuré passe avant ce que l'IA devine
  autre: d => d.anime === true && { vers: 'motion', titre: 'Cette vidéo est animée', texte: "Personne n'est filmé dedans. J'en fais un style de Motion design ?", oui: 'Motion design', non: 'Non, un montage' } };
pages.ajouter = async (depart = 'lien', sorte = 'montage') => {
  let mode = depart, chemin = null, G = GENRES[sorte]; const n = el(`<div class="page etroite"><div class="choix" role="group">${[['lien', 'lien', 'Un lien'], ['fichier', 'film', 'Une vidéo'], ['mots', 'texte', 'Mes mots'], ['claude', 'prise', 'Mon IA']].map(([k, i, t]) => `<button data-k="${k}" aria-pressed="${k === mode}">${icone(i)}${t}</button>`).join('')}</div><div id="quoi"></div><textarea class="saisie" id="aime" rows="3" maxlength="600"></textarea><input class="saisie" id="nomme" maxlength="24" aria-label="Nom du style" placeholder="Son nom (facultatif)"><div id="porte"></div><button class="gros large" id="faire">${icone('magie')}Créer le style</button><button class="lien" id="entrer">J'ai déjà un fichier de style</button></div>`);
  ecran([retour(() => aller(G.page)), titre('Ajouter un style')], n); auDepart(finCopie); const z = q('#quoi', n);
  const voir = () => {
    q('#aime', n).placeholder = mode === 'mots' ? G.copier.exemple : 'Ce que tu aimes dedans (facultatif)'; q('#aime', n).setAttribute('aria-label', q('#aime', n).placeholder);
    if (mode === 'lien') z.innerHTML = `<div class="champ">${icone('lien')}<input id="url" type="url" aria-label="Lien de la vidéo" placeholder="Colle le lien d'une vidéo que tu aimes"></div>`;
    else if (mode === 'fichier') { z.innerHTML = `<button class="depose">${icone('importer')}<b>${chemin ? ech(chemin.split(/[\\/]/).pop()) : 'Dépose ta vidéo ici'}</b></button>`; q('button', z).onclick = async () => { try { const r = await studio.etudier({}); if (r) { chemin = r.titre; pret = r; voir(); } } catch (e) { rate(e); } }; depot(q('button', z), async f => { try { pret = await studio.etudier({ chemin: f }); chemin = pret.titre; voir(); } catch (e) { rate(e); } }); }
    else z.innerHTML = '';
  }; let pret; voir(); surChoix(q('.choix', n), k => { if (k === 'claude') return aller('importer', { de: G.page }); mode = k; voir(); });
  await G.copier.avant?.(); if (!n.isConnected) return; const porte = () => { const ok = !!G.copier.moyen(), p = q('#porte', n); q('#faire', n).disabled = !ok; p.replaceChildren(); if (!ok) { const x = choixIA(porte); if (G.copier.sansCompte) q('[data-ia=compte]', x)?.remove(); p.append(el('<p class="doux">Il faut une IA pour étudier un style.</p>'), x); } }; porte(); if (G.copier.moyen() === 'compte') q('#faire', n).insertAdjacentHTML('beforeend', ' <small>1 plume</small>');
  q('#entrer', n).onclick = async () => { try { const s = await studio.entrerStyle(); if (s) aller(genre(s).ajuster, s.motion === true ? nettoyerVariante(s, nouvelId()) : nettoyerStyle(s, nouvelId()), { neuf: true }); } catch (e) { rate(e); } };
  q('#faire', n).onclick = async () => {
    const aime = q('#aime', n).value.trim(), nom = q('#nomme', n).value.trim(), lien = q('#url', n)?.value.trim(); if (mode === 'lien' && !lien) return avis("Colle d'abord un lien."); if (mode === 'fichier' && !pret) return avis("Choisis d'abord une vidéo."); if (mode === 'mots' && aime.length < 8) return avis('Décris le style en une phrase.');
    let w = voile(mode === 'lien' ? "L'aigle va chercher la vidéo" : "L'aigle regarde"); let tic;
    try {
      let f = pret, e = { images: [], mesures: '' }; if (mode === 'lien') { w.avance(0.05); f = await studio.etudier({ lien }); }
      if (mode !== 'mots') { w.dire("L'aigle regarde"); e = await etudier(`/etude/${f.nom}`, x => w.avance(0.15 + x * 0.35)); }
      const dessiner = async () => {
      w.dire('Il dessine ton style'); let x = 0.5; clearInterval(tic); tic = setInterval(() => w.avance(x += (0.96 - x) * 0.04), 1000);
      const r = await studio.decider({ moyen: G.copier.moyen(), tache: G.copier.tache, images: e.images, donnees: { mesures: e.mesures, aime, nom, details: !!e.releve } }); if (r.reste != null) { E.compteur = { ...E.compteur, montages: r.reste }; dessinerMenu(); }
      const d = G.copier.lire(r.texte, e.releve?.etudie); if (!d) throw new Error("La réponse de l'IA est illisible. Réessaie."); return d; };
      let d = await dessiner(); if (!n.isConnected) return; const autre = e.releve && G.copier.autre(d); if (autre && GENRES[autre.vers].copier.moyen()) { clearInterval(tic); w.fin(); if (await demander(autre.titre, autre.texte, autre.oui, autre.non)) { G = GENRES[autre.vers]; w = voile('Il dessine ton style'); d = await dessiner(); } }
      const { neufs = [], joue = {} } = e.sons ?? {}, s = G.copier.nettoyer(d, { neufs, joue, releve: e.releve }, { nom: nom || d.nom, source: f?.source ?? '' });
      if (!n.isConnected) return; if (e.releve) passer('details', s, { releve: preparer(e.releve, d, s), film: `/etude/${f.nom}`, manque: d.manque, trouves: neufs }); else aller(G.ajuster, s, { neuf: true, manque: d.manque, trouves: neufs });
    } catch (e) { if (/sans-outil/.test(enClair(e))) sansOutil(); else rate(e); } finally { clearInterval(tic); w.fin(); }
  };
  const sansOutil = () => { const d = dialogue(`<div class="pile"><h2>Dépose plutôt la vidéo</h2><p>Pour lire un lien, il faut yt-dlp, un outil libre qui n'est pas sur cet ordinateur. Le plus simple : enregistre la vidéo depuis ton téléphone, puis dépose-la ici.</p><div class="droite"><button class="gros calme" id="v">Voir yt-dlp</button><button class="gros" id="f">Déposer une vidéo</button></div></div>`); q('#v', d).onclick = () => studio.site('magnetoscope'); q('#f', d).onclick = () => { d.close(); mode = 'fichier'; for (const x of n.querySelectorAll('.choix button')) x.setAttribute('aria-pressed', x.dataset.k === mode); voir(); }; };
};

// ---------------------------------------------------------------- sons
/// Écouter un fond : on le compose la première fois, puis on le garde le temps de la page
function lecteurFond(surFin = () => {}) { const a = new Audio(), faits = {}; a.volume = 0.6; a.loop = true; let joue = null, n = 0; const taire = () => { n++; a.pause(); joue = null; surFin(); }; return { taire, get joue() { return joue; }, async basculer(x) { if (joue === x.id) return taire(); const ici = ++n; a.pause(); joue = x.id; surFin(); const u = faits[x.id] ??= URL.createObjectURL(new Blob([await wavDe(x.recette)], { type: 'audio/wav' })); if (ici !== n) return; a.src = u; await a.play(); } }; }
pages.sons = async (quoi = E.reg.rayon ?? 'effets') => {
  [E.musiques] = [await studio.musiques(), await lireSons()]; const n = el('<div class="page"></div>'), effets = () => E.sons.filter(x => x.type === 'effet'), fonds = () => E.sons.filter(x => x.type === 'fond' && !E.musiques.some(m => m.de === x.id)), nombres = () => [nombre + effets().length, E.musiques.length + fonds().length];
  const plus = el(`<button class="gros petit">${icone('plus')}Ajouter</button>`), tete = onglets(quoi, [['effets', 'Effets sonores', nombres()[0]], ['sons', 'Sons', nombres()[1]]], k => { regler({ rayon: k }); aller('sons', k); }); ecran([titre('Sons'), tete, '<span class="libre"></span>', ...quoi === 'sons' ? [plus] : []], n, 'sons');
  if (!E.compte && E.sons.some(x => x.mien && !x.partage && !x.prive)) { const z = el('<div class="bloc a-partager"><b>Fais écouter tes sons aux autres</b></div>'); z.append(boutonGoogle(() => aller('sons', quoi))); n.append(z); }
  let vivant = true, joue; const a = new Audio(), fond = lecteurFond(() => voir?.()); let voir; a.volume = 0.6; auDepart(() => { vivant = false; a.pause(); a.removeAttribute('src'); fond.taire(); couperSons(); }); const recompter = () => { tete.compter('effets', nombres()[0]); tete.compter('sons', nombres()[1]); };
  if (quoi === 'effets') {
    const r = rayonnage(poserEffet, 'Mettre dans mon style'); voir = r.voir; n.append(r.n);
  } else {
    const z = el('<div class="pistes"></div>'); n.append(z); voir = () => {
      z.replaceChildren(...(E.musiques.length || fonds().length ? [] : [el(`<button class="depose">${icone('note')}<b>Dépose ta musique ici</b><small>MP3, M4A ou WAV</small></button>`)]));
      for (const x of fonds()) { const on = fond.joue === x.id, r = el(`<div class="ligne piste-son"><button class="rond" aria-label="${on ? 'Arrêter' : 'Écouter'} ${ech(x.nom)}">${icone(on ? 'pause' : 'lecture')}</button><b>${ech(x.nom)}</b>${x.neuf ? new_ : ''}<button class="gros petit calme">${icone('plus')}Prendre</button></div>`), [ec, pr] = r.querySelectorAll('button'); ec.onclick = () => { a.pause(); joue = null; fond.basculer(x).catch(rate); }; pr.onclick = async () => { pr.disabled = true; try { await studio.garderFond(await wavDe(x.recette), x.nom, x.id); fond.taire(); E.musiques = await studio.musiques(); voir(); recompter(); avis(`« ${x.nom} » est dans ta musique.`); } catch (e) { pr.disabled = false; rate(e); } }; z.append(r); }
      for (const m of E.musiques) {
        const on = E.reg.musique === m.nom, x = el(`<div class="ligne piste-son"><button class="rond" aria-label="Écouter">${icone(joue === m.nom ? 'pause' : 'lecture')}</button><b>${ech(m.titre)}</b><button class="gros petit ${on ? '' : 'calme'}">${on ? `${icone('ok')}Par défaut` : 'Par défaut'}</button><button class="rond" aria-label="Supprimer ${ech(m.titre)}">${icone('corbeille')}</button></div>`), [ec, de, je] = x.querySelectorAll('button');
        ec.onclick = () => { const moi = joue === m.nom; a.pause(); joue = null; fond.taire(); if (!moi) { a.src = V.url('_musiques', m.nom); a.play().catch(rate); joue = m.nom; } voir(); }; de.onclick = async () => { await regler({ musique: on ? null : m.nom }); voir(); };
        je.onclick = async () => { if (!await demander('Mettre à la corbeille ?', `« ${m.titre} ». Les vidéos en cours qui l'utilisent n'auront plus de musique.`, 'Corbeille', 'Garder')) return; a.pause(); joue = null; await studio.jeterMusique(m.nom).catch(rate); if (on) await regler({ musique: null }); E.musiques = await studio.musiques(); voir(); recompter(); }; z.append(x);
      }
      if (q('.depose', z)) q('.depose', z).onclick = () => ajouter();
    };
    const ajouter = async f => { try { if (await studio.ajouterMusique(f)) { E.musiques = await studio.musiques(); voir(); recompter(); } } catch (e) { rate(e); } }; plus.onclick = () => ajouter(); depot(n, ajouter); a.onended = () => { joue = null; voir(); };
  }
  voir(); const avant = JSON.stringify(E.sons.map(x => [x.id, x.nom])); await relireSons().catch(() => {}); if (vivant && JSON.stringify(E.sons.map(x => [x.id, x.nom])) !== avant) { voir(); recompter(); }
};
/// Mettre un effet dans son style : on dit seulement où, puis on l'entend dans le style avant de le garder
function poserEffet(k) {
  const s = trouverStyle(E.reg.style ?? PAR_DEFAUT, E.perso), d = dialogue(`<div class="pile"><h2>${ech(infos(k).nom)}</h2><p>Dans ton style « ${ech(s.nom)} », il sonne :</p><div class="droite"><button class="gros calme" data-ou="coupe">Sur les coupes</button><button class="gros" data-ou="texte">Sur les textes</button></div></div>`); d.onclick = e => { const b = e.target.closest('[data-ou]'); if (b) { d.close(); aller('ajuster', s, { essai: { [b.dataset.ou]: k } }); } else if (e.target === d) d.close(); };
}

// ---------------------------------------------------------------- mon IA : les trois grandes, ou son compte Aqui Studio. Toutes peuvent rester branchées, une seule monte
pages.claude = async ou => {
  const n = el(`<div class="page pile large mon-ia"><h2>Qui monte tes vidéos ?</h2><div class="cartes-ia">${Object.keys(IAS).map(k => `<button class="ia" data-ia="${k}">${k === 'compte' ? conseil() : ''}<span>${logoIA(k)}<i>${icone('ok')}</i></span><b>${IAS[k].nom}</b><small></small></button>`).join('')}</div>
    <section class="bloc grand" id="claude"><h2>Claude</h2><ol class="etapes"></ol><div class="fin"></div><details ${E.reg.ia === 'cle' ? 'open' : ''}><summary>J'ai une clé API</summary><div class="pile"><p>Environ 50 F par vidéo, payés à Anthropic.</p><input class="saisie" type="password" id="cle" autocomplete="off" aria-label="Clé API Anthropic" placeholder="${E.reg.aUneCle ? 'Clé gardée. Colle-en une autre pour la changer' : 'sk-ant-…'}"><div class="droite"><button class="gros petit calme" id="creer">Créer une clé${icone('dehors')}</button><button class="gros petit" id="poser">Utiliser ma clé</button></div></div></details></section>
    <section class="bloc grand" id="chatgpt"><h2>ChatGPT${neuf('chatgpt')}</h2><ol class="etapes"></ol><div class="fin"></div><p class="note">OpenAI limite les montages d'un compte gratuit. Selon les réglages de ton compte, il peut aussi apprendre du texte et des petites images que l'app lui envoie. Jamais ta vidéo ni ton son.</p></section>
    <section class="bloc grand" id="gemini"><h2>Gemini${neuf('gemini')}</h2><div class="pile"></div></section><section class="bloc grand peche" id="moncompte"><h2>Notre IA intégrée</h2><div></div></section></div>`);
  ecran([titre('Mon IA')], n, 'claude'); let vivant = true, tic, vu = Object.hasOwn(IAS, ou ?? '') ? ou : choisie() ?? (fermee() ? 'claude' : 'compte'), entre = false; auDepart(() => { vivant = false; clearTimeout(tic); if (entre) studio.annulerChatGPT(); });
  const volets = { claude: q('#claude', n), chatgpt: q('#chatgpt', n), gemini: q('#gemini', n), compte: q('#moncompte', n) }, moi = volets.compte, gem = volets.gemini;
  // en haut : qui est branché, qui monte. Toucher une IA prête la choisit, toucher une autre montre comment la brancher
  const cartes = () => { for (const b of n.querySelectorAll('.ia')) { const k = b.dataset.ia, c = k === choisie() && prete(k), m = E.compteur?.montages; b.setAttribute('aria-pressed', c); b.classList.toggle('ouverte', k === vu); b.classList.toggle('prete', prete(k)); q('small', b).textContent = c ? 'Monte tes vidéos' : k === 'compte' ? m > 0 ? pluriel(m, 'plume') : m === 0 ? 'Plus de plumes' : fermee() ? 'Pas encore ouverte' : 'Monte pour toi' : prete(k) ? 'Connecté' : E.reg.ia === k ? 'Déconnecté' : 'À connecter'; } };
  const ouvrir = (k, fort) => { vu = k; for (const [x, v] of Object.entries(volets)) { v.hidden = x !== k; v.classList.remove('regarde'); } if (fort) { void volets[k].offsetWidth; volets[k].classList.add('regarde'); } if (neuf(k) && ['chatgpt', 'gemini'].includes(k)) decouvrir(k); cartes(); }; // vue une fois, elle n'est plus nouvelle
  const prendre = async k => { await prendreIA(k); if (vivant) tout(); return proposerImport(k); }, tout = () => { compte(); google(); peindre(); cartes(); };
  q('.cartes-ia', n).onclick = e => { const k = e.target.closest('[data-ia]')?.dataset.ia; if (!k) return; ouvrir(k, k !== vu); if (prete(k) && k !== choisie()) prendre(k).catch(rate); else if (!prete(k)) suivre(); };
  // avec son compte : l'app dit combien il reste, recharger se passe sur le site
  auSolde(avant => { const k = E.compteur?.montages; if (avant === 0 && k > 0 && !etatIA().ok) prendre('compte').catch(rate); else { compte(k > (avant ?? 1e9)); cartes(); } });
  const compte = gagne => {
    const r = E.compteur, z = q('div', moi), b = (t, f, c = 'sombre') => { const x = el(`<button class="gros ${c}">${t}</button>`); x.onclick = () => Promise.resolve(f()).catch(rate); z.append(x); }; z.replaceChildren();
    if (!r?.ouvert && r?.montages == null) return z.append(el(`<p>${!r ? 'Je regarde…' : ech(r.erreur ?? "Elle montera la vidéo pour toi. Rien à installer.")}</p>`), ...r && !r.erreur ? [el('<span class="bientot">Bientôt</span>')] : []);
    if (r.montages == null) return z.append(el("<p>Elle monte la vidéo pour toi. Rien à installer.</p>"), boutonGoogle(async () => { await lireCompteur(); if (!vivant) return; if (E.compteur.montages > 0 && !etatIA().ok) await prendre('compte'); else { compte(); cartes(); } }));
    const k = r.montages; z.append(el(`<div class="reste ${gagne ? 'gagne' : ''}"><b>${k}</b><span>${k > 1 ? 'plumes restantes' : 'plume restante'}</span></div>`), el(`<p>1 plume : une vidéo filmée${r.motion ? `, ${pluriel(r.motion, 'plume')} : un motion design` : ''}.</p>`));
    if (k && E.reg.ia === 'compte') z.append(el(`<div class="reussi">${aigle()}<b>Prêt à monter</b></div>`)); else if (k) b('Monter avec mon compte', () => prendre('compte')); b(`${icone('plus')}Recharger`, recharger, k && E.reg.ia !== 'compte' ? 'clair' : 'sombre');
  };
  // avec une clé de Google : gratuite, mais Google lit ce qu'on lui envoie, et on le dit avant
  const google = changer => {
    const z = q('div', gem), sert = E.reg.ia === 'gemini' && E.reg.aGemini, lien = (t, f) => { const b = el(`<button class="lien">${t}</button>`); b.onclick = () => Promise.resolve(f()).catch(rate); return b; }; z.replaceChildren();
    if (E.reg.aGemini && !changer) {
      if (sert) z.append(el(`<div class="reussi">${aigle()}<b>Prêt à monter</b></div>`)); else { const b = el('<button class="gros">Monter avec Gemini</button>'); b.onclick = () => prendre('gemini').catch(rate); z.append(b); }
      const r = el('<div class="rang"></div>'); r.append(lien('Changer ma clé', () => google(true)), lien('Enlever ma clé', async () => { await studio.gemini(null); E.reg.aGemini = false; if (sert) await regler({ ia: null }); dessinerMenu(); if (vivant) tout(); avis('Ta clé est effacée de cet ordinateur.'); })); z.append(r); return;
    }
    const f = el(`<form class="pile"><p>Gratuit avec ton compte Google. Il limite le nombre de montages par jour.</p><button type="button" class="gros petit calme" id="g-creer">Créer ma clé${icone('dehors')}</button><input class="saisie" type="password" id="g-cle" autocomplete="off" aria-label="Clé Gemini" placeholder="Colle ta clé ici"><button class="gros petit" id="g-poser">Utiliser Gemini</button><p class="note">Avec une clé gratuite, Google peut lire et garder le texte et les petites images que l'app lui envoie. Jamais ta vidéo ni ton son. Réservé aux 18 ans et plus.</p></form>`); q('#g-creer', f).onclick = () => studio.site('gemini');
    f.onsubmit = async e => { e.preventDefault(); const b = q('#g-poser', f), k = q('#g-cle', f).value.trim(); if (!k) return avis('Colle ta clé Gemini.'); b.disabled = true; b.textContent = 'Je demande à Google…'; try { const garde = await studio.gemini(k); E.reg.aGemini = true; await prendre('gemini'); if (garde === false) avis(PASSAGE); } catch (x) { rate(x); b.disabled = false; b.textContent = 'Utiliser Gemini'; } }; z.append(f);
  };
  // Claude et ChatGPT se branchent pareil : on installe, on se connecte chez eux, on monte
  const entrerChatGPT = async () => { entre = true; peindre(); try { if (await studio.entrerChatGPT()) { await verifierChatGPT(); avis('ChatGPT est connecté.'); if (!etatIA().ok) await prendre('chatgpt'); } } finally { entre = false; if (vivant) tout(); } };
  const MARCHES = {
    claude: c => [[c?.installe, 'Installer Claude Code', 'Sur la page officielle, puis reviens ici', 'Ouvrir la page', () => studio.site('claude'), 'Claude Code installé'], [c?.connecte, 'Se connecter', 'Claude Code te le demande. Ton mot de passe reste chez lui.', 'Ouvrir Claude Code', () => studio.ouvrirClaude(), 'Connecté'], [c?.connecte && E.reg.ia === 'claude', 'Monter avec', 'Gratuit ici : seul ton compte Claude compte', 'Utiliser mon Claude', () => prendre('claude'), 'Ton Claude monte tes vidéos']],
    chatgpt: c => [[c?.installe, E.sys.mac ? "Installer l'app ChatGPT" : 'Installer Codex', E.sys.mac ? 'La dernière version pour Mac, puis reviens ici' : "L'outil officiel d'OpenAI, puis reviens ici", 'Ouvrir la page', () => studio.site('chatgpt'), 'ChatGPT installé'], [c?.connecte, 'Se connecter', entre ? "J'attends ton navigateur…" : "Sur la page d'OpenAI. Ton mot de passe reste chez eux.", entre ? 'Annuler' : 'Me connecter', () => entre ? studio.annulerChatGPT() : entrerChatGPT(), 'Connecté'], [c?.connecte && E.reg.ia === 'chatgpt', 'Monter avec', 'Gratuit ici : seul ton compte ChatGPT compte', 'Utiliser mon ChatGPT', () => prendre('chatgpt'), 'Ton ChatGPT monte tes vidéos']],
  };
  const peindre = () => { for (const qui in MARCHES) {
    const c = E[qui], pas = MARCHES[qui](c), la = pas.findIndex(p => !p[0]), z = q('.fin', volets[qui]); if (!c) { z.innerHTML = '<p class="doux">Je regarde…</p>'; continue; }
    q('.etapes', volets[qui]).replaceChildren(...pas.map(([ok, t, x, b, f, fait], i) => { const li = el(`<li class="${ok ? 'fait' : i === la ? 'ici' : ''}"><i>${ok ? icone('ok') : i + 1}</i><div><b>${ok ? fait : t}</b>${i === la ? `<small>${x}</small><button class="gros petit">${b}</button>` : ''}</div></li>`); if (i === la) q('button', li).onclick = () => Promise.resolve(f()).catch(rate); return li; }));
    z.innerHTML = la < 0 ? `<div class="reussi">${aigle()}<b>Prêt à monter</b></div>` : '';
  } };
  // tant que l'IA ouverte n'est pas branchée, on regarde si elle l'est devenue pendant qu'on était ailleurs
  const suivre = async debut => {
    clearTimeout(tic); const k = vu, avant = E[k]?.connecte; if (debut) await verifierIA(); else if (k === 'claude') await verifierClaude(); else if (k === 'chatgpt' && !entre) await verifierChatGPT(); if (!vivant) return;
    const la = ['claude', 'chatgpt'].filter(x => E[x]?.connecte); if (debut && !ou && !E.reg.ia && la.length === 1) { await regler({ ia: la[0] }); if (!vivant) return; ouvrir(la[0]); } // une seule est là, rien d'autre n'est choisi : c'est elle
    if (!debut && !entre && avant === false && E[k]?.connecte) { avis(`${IAS[k].nom} est connecté.`); if (!E.reg.ia) await regler({ ia: k }); } if (!vivant) return; if (E[k]?.connecte && E.reg.ia === k) proposerImport(k); tout(); dessinerMenu('claude'); clearTimeout(tic); if (E[vu] && !E[vu].connecte) tic = setTimeout(suivre, 4000);
  };
  ouvrir(vu, !!ou); tout(); suivre(true).catch(rate); lireCompteur().then(() => vivant && (compte(), cartes(), q('.conseil', n).replaceWith(el(conseil()))));
  q('#creer', n).onclick = () => studio.site('cles'); q('#poser', n).onclick = async () => { let mot = 'Ta clé est protégée sur cet ordinateur.'; try { const k = q('#cle', n).value.trim(); if (k) { if (!/^sk-ant-/.test(k)) return avis("Une clé Anthropic commence par « sk-ant- »."); if (await studio.cle(k) === false) mot = PASSAGE; E.reg.aUneCle = true; } if (!E.reg.aUneCle) return avis('Colle ta clé API.'); await regler({ ia: 'cle' }); q('#cle', n).value = ''; avis(mot); tout(); dessinerMenu(); } catch (e) { rate(e); } };
};

// ---------------------------------------------------------------- réglages
pages.reglages = async () => {
  const n = el(`<div class="page etroite pile"><div class="ligne"><span>Mes vidéos</span><button class="gros petit calme" id="do">${icone('dossier')}Ouvrir le dossier</button></div><div class="bloc note"><p>L'IA reçoit ton texte, ton profil et de petites images. Jamais ta vidéo ni ta voix. Pour importer tes styles, l'IA que tu coches lit aussi tes règles de montage.</p></div><div class="ligne"><span>Aqui Studio ${ech(E.sys.version)}</span>${E.sys.enLigne ? '<button class="gros petit calme" id="mj"></button>' : ''}</div></div>`);
  ecran([titre('Réglages')], n, 'reglages'); q('#do', n).onclick = () => studio.dossierVideos();
  const mj = q('#mj', n); if (!mj) return; const dire = () => { mj.disabled = false; mj.textContent = majPrete() ? 'Mettre à jour' : 'Chercher une mise à jour'; }; dire(); mj.onclick = async () => { mj.disabled = true; try { if (majPrete()) return await studio.installerMaj(); mj.textContent = 'Je regarde…'; E.maj = await studio.chercherMaj(); dessinerMenu(); if (!majPrete()) avis("Tu as déjà la dernière version."); } catch (e) { rate(e); } finally { dire(); } };
};
