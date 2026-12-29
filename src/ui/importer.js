// Reprendre les styles de montage qu'on a déjà dans son Claude. C'est son Claude qui les lit et les traduit ; ses vidéos finies servent à les montrer.
import { q, E, avis, rate, enClair, regler, ecran, auDepart, pages, aller, dialogue, verifierClaude, choixIA, retour, nouvelId, enregistrer } from './base.js'; import { icone, aigle, ech, el, pluriel } from './outils.js';
import { nettoyerStyle } from './styles.js'; import { lireStyle } from './montage.js'; import { etudier } from './etude.js'; import { extraire, bandeDe, planchesDe } from './medias.js'; import { petitFilm, apercu, couperSons } from './apercu.js'; import { garderSons } from './sons.js';
const LONG = 8, dela = s => s.source.startsWith('claude:') ? s.source.slice(7) : '';

/// Ce que son Claude sait et qu'on n'a pas encore ici. Ne lit que des noms, sur l'ordinateur.
export const aImporter = async ({ tout, encore } = {}) => { const { l, reste } = await studio.stylesClaude(tout), deja = new Set([...E.perso.map(dela), ...encore ? [] : E.reg.importes ?? []]), neufs = l.filter(c => !deja.has(c.cle)); return { l: neufs, deja: l.length > neufs.length, reste }; };
const retenir = cles => regler({ importes: [...new Set([...E.reg.importes ?? [], ...cles])].slice(-300) }); // déjà lu : on ne le propose plus
export const moyenImport = () => E.claude?.connecte ? 'claude' : E.reg.ia === 'cle' && E.reg.aUneCle ? 'cle' : null;

const VOIT = "Il va relire tes règles de montage et regarder de petites images de tes vidéos finies. Rien ne va ailleurs.";

/// Juste après avoir branché son Claude, une seule fois : « on reprend tes styles ? »
export async function proposerImport() {
  if (E.reg.importPropose || !moyenImport()) return; const { l } = await aImporter().catch(() => ({ l: [] })); if (!l.length || q('dialog[open]')) return; await regler({ importPropose: true });
  const d = dialogue(`<div class="pile propose">${aigle()}<h2>On reprend tes styles ?</h2><p>Ton Claude connaît déjà ta façon de monter. ${VOIT}</p><div class="droite"><button class="gros calme" id="non">Plus tard</button><button class="gros" id="oui">${icone('magie')}Importer mes styles</button></div></div>`);
  q('#non', d).onclick = () => { d.close(); avis('Tu les retrouveras dans « Styles ».'); }; q('#oui', d).onclick = async () => { d.close(); await regler({ importOk: true }); aller('importer'); };
}

/// Les huit secondes les plus parlantes : celles où ça coupe le plus, au début si ça se vaut
const meilleur = (coupes, duree) => { let de = 0, note = -1; for (let d = 0; d <= Math.max(0, Math.min(52, duree - LONG)); d++) { const n = Math.min(6, coupes.filter(t => t > d && t < d + LONG).length) + (d === 0 ? 1.5 : 0); if (n > note) { note = n; de = d; } } return de; };
const film = async (adresse, coupes, duree) => extraire(adresse, { de: meilleur(coupes, duree), long: LONG });

pages.importer = async ({ tout, encore } = {}) => {
  let vivant = true; const n = el('<div class="page importer"></div>'); ecran([retour(() => aller('styles')), '<h1>Mes styles Claude</h1>'], n, undefined, true); auDepart(() => { vivant = false; couperSons(); studio.arreterImport(); });
  const vide = (t, x, ...b) => { const v = el(`<div class="attente rien">${aigle('repos')}<b>${t}</b><p class="doux">${x}</p></div>`); v.append(...b); n.replaceChildren(v); }, bouton = (t, f, c = '') => { const b = el(`<button class="gros ${c}">${t}</button>`); b.onclick = () => Promise.resolve(f()).catch(rate); return b; };
  if (!moyenImport()) { await verifierClaude(); if (!vivant) return; if (!moyenImport()) return vide('Connecte ton Claude', "C'est lui qui connaît tes styles.", bouton('Connecter', () => aller('claude'))); }
  if (!E.reg.importOk) return vide('On reprend tes styles ?', `Ton Claude connaît déjà ta façon de monter. ${VOIT}`, bouton(`${icone('magie')}C'est parti`, async () => { await regler({ importOk: true }); await aller('importer', { tout, encore }); })); // on regarde ses vidéos seulement après son accord
  const tete = el(`<div class="tete-import">${aigle()}<div><b>L'aigle ouvre ton Claude</b><small>Une à deux minutes. Si tu pars, ce qui est fini est gardé.</small><div class="jauge"><i></i></div></div></div>`), grille = el('<div class="styles"></div>'); n.append(tete, grille);
  let fait = 0; const dire = t => { q('b', tete).textContent = t; }, avance = x => { fait = Math.max(fait, x); q('.jauge i', tete).style.width = fait * 100 + '%'; }; let tic = setInterval(() => avance(fait + (0.2 - fait) * 0.05), 1000);
  const { l, deja, reste } = await aImporter({ tout, encore }), plusLoin = () => bouton(`${icone('dossier')}Chercher aussi dans mes dossiers`, () => aller('importer', { tout: true }), 'calme'); // Documents, Bureau : l'ordinateur demandera la permission
  if (!vivant) return clearInterval(tic); if (!l.length) { clearInterval(tic); return vide(deja ? 'Tout est déjà là' : 'Pas encore de style dans ton Claude', deja ? 'Tes styles Claude sont dans « Styles ».' : "Crée le premier avec une vidéo que tu aimes.", ...reste && !tout ? [plusLoin()] : [], ...deja && !encore ? [bouton('Tout relire', () => aller('importer', { tout, encore: true }), 'calme')] : [], bouton(deja ? 'Voir mes styles' : 'Ajouter un style', () => aller(deja ? 'styles' : 'ajouter'))); }

  let tri; try { // d'abord ses vidéos finies, que l'aigle avale une par une ; puis son Claude les regarde pour reconnaître chaque style
    dire('Il regarde tes vidéos'); const cles = l.map(c => c.cle), finies = await studio.videosFinies(cles), bandes = {}, defile = el('<div class="defile" aria-hidden="true"></div>'), file = [...finies]; n.append(defile); clearInterval(tic); let vues = 0;
    await Promise.all([0, 1, 2].map(async () => { while (file.length && vivant) { const k = file.shift(), b = await bandeDe(`/trouvees/${k}`).catch(() => null); avance(0.12 * ++vues / finies.length); if (!b || !vivant) continue; bandes[k] = b; const c = el('<canvas></canvas>'), w = b.width / 4; c.width = w; c.height = b.height; c.getContext('2d').drawImage(b, w, 0, w, b.height, 0, 0, w, b.height); defile.append(c); } })); if (!vivant) return;
    dire('Il reconnaît tes styles'); tic = setInterval(() => avance(fait + (0.2 - fait) * 0.03), 1000); const la = finies.filter(k => bandes[k]); tri = await studio.trierStyles({ cles, vues: la, images: await planchesDe(la.map(k => bandes[k])), moyen: moyenImport() }); defile.remove(); } catch (e) { clearInterval(tic); if (vivant) { rate(e); vide('Ton Claude ne répond pas', ech(enClair(e)), bouton('Réessayer', () => aller('importer', { tout, encore }))); } return; }
  clearInterval(tic); if (!vivant) return; await retenir(l.map(c => c.cle).filter(k => !tri.some(t => t.cle === k))); if (!tri.length) return vide('Aucun style de montage trouvé', "Ton Claude sait faire autre chose. Ajoute un style avec une vidéo que tu aimes.", ...reste && !tout ? [plusLoin()] : [], bouton('Ajouter un style', () => aller('ajouter')));
  avance(0.2); dire(tri.length > 1 ? `${tri.length} styles trouvés. Il les recopie` : 'Un style trouvé. Il le recopie'); let finis = 0, bons = 0; const parts = tri.map(() => 0), noter = (i, x) => { parts[i] = Math.max(parts[i], x); avance(0.2 + 0.8 * parts.reduce((a, b) => a + b, 0) / tri.length); };

  const file = tri.map((t, i) => [t, i]), cartes = tri.map(t => { const c = el(`<div class="style attend"><span class="toile"><span class="charge">${aigle()}</span></span><b>${ech(t.nom)}</b><small>${ech(t.quoi)}</small><div class="rang"></div></div>`); grille.append(c); return c; });
  async function traduire(t, i) {
    const c = cartes[i]; c.classList.add('ici'); c.classList.remove('rate'); let e = { images: [], mesures: '', coupes: [], sons: {} }, adresse = null;
    for (const cle of [t.video, ...t.autres].filter(Boolean)) try { e = await etudier(`/trouvees/${cle}`, x => noter(i, x * 0.35)); adresse = `/trouvees/${cle}`; break; } catch (x) { console.warn('vidéo laissée :', enClair(x)); } // illisible ici : on prend la suivante
    if (!vivant) return; noter(i, 0.35); let x = 0.35; const tic = setInterval(() => noter(i, x += (0.85 - x) * 0.05), 1000), petite = adresse && film(adresse, e.coupes, e.duree).catch(x => { console.warn('extrait :', enClair(x)); return null; });
    try {
      const d = lireStyle(await studio.traduireStyle({ cle: t.cle, nom: t.nom, quoi: t.quoi, mesures: e.mesures, images: e.images, moyen: moyenImport() })); if (!d) throw new Error("La réponse de l'IA est illisible."); if (!vivant) return;
      if (d.colle === false) { adresse = null; e.sons = {}; } // cette vidéo montre un autre style : on ne garde que les règles
      const { neufs = [], joue = {} } = e.sons ?? {}, s = nettoyerStyle({ ...d, nom: t.nom, source: `claude:${t.cle}`, sons: { ...d.sons, ...joue } }, nouvelId()), octets = adresse && await petite, effets = neufs.filter(x => x.type === 'effet');
      await enregistrer(s); if (!file.some(([x]) => x.cle === t.cle)) await retenir([t.cle]); if (octets) { await studio.garderFilm(s.id, octets); E.films.add(s.id); } if (effets.length) await garderSons(effets, true).catch(x => console.warn('sons :', enClair(x))); bons++; if (vivant) montrer(c, s, d.manque);
    } catch (x) { if (!vivant) return; console.warn('style :', enClair(x)); c.classList.add('rate'); q('.toile', c).replaceChildren(el(`<span class="charge">${aigle('repos')}</span>`)); q('small', c).textContent = 'Il ne passe pas cette fois.'; const b = el('<button class="gros petit prendre">Réessayer</button>'); b.onclick = () => { b.remove(); q('.toile', c).replaceChildren(el(`<span class="charge">${aigle()}</span>`)); traduire(t, i).then(bilan); }; q('.rang', c).replaceChildren(b); }
    finally { clearInterval(tic); noter(i, 1); c.classList.remove('ici', 'attend'); }
  }
  function montrer(c, s, manque) {
    const dessiner = () => { const v = E.films.has(s.id) ? petitFilm(`/films/${s.id}.mp4?${Date.now()}`) : apercu(s, 216), son = el(`<button class="rond entendre" aria-label="Écouter ${ech(s.nom)}">${icone('son')}</button>`); son.onclick = v.ecouter; q('.toile', c).replaceChildren(v.toile, son); }; dessiner();
    c.dataset.id = s.id; c.classList.add('arrive'); q('b', c).textContent = s.nom; q('small', c).textContent = s.phrase;
    const r = el(`<div class="rang"><button class="gros petit prendre"></button><button class="rond" data-a="film" aria-label="Changer la vidéo de ${ech(s.nom)}" title="Changer la vidéo">${icone('film')}</button><button class="rond" data-a="regler" aria-label="Modifier ${ech(s.nom)}" title="Modifier">${icone('crayon')}</button></div>`), un = q('.prendre', r), film_ = q('[data-a=film]', r); q('.rang', c).replaceWith(r);
    const poser = () => { const a = E.films.has(s.id); film_.hidden = !a; un.innerHTML = !a ? `${icone('film')}Ma vidéo` : E.sys.enLigne ? `${icone('monde')}Partager` : 'Choisir'; }; poser(); // sans vidéo à soi, on commence par en donner une
    un.onclick = () => !E.films.has(s.id) ? film_.onclick() : E.sys.enLigne ? partir('partager', s) : regler({ style: s.id }).then(() => avis(`Tes prochaines vidéos : « ${s.nom} ».`), rate); q('[data-a=regler]', r).onclick = () => partir('ajuster', s, { manque });
    film_.onclick = async () => { un.disabled = film_.disabled = true; try { const f = await studio.videoPourStyle(); if (!f) return; q('.toile', c).replaceChildren(el(`<span class="charge">${aigle()}</span>`)); const a = `/trouvees/${f.cle}`, e = await etudier(a); await studio.garderFilm(s.id, await film(a, e.coupes, e.duree)); E.films.add(s.id); } catch (e) { rate(e); } finally { un.disabled = film_.disabled = false; if (vivant) { dessiner(); poser(); } } };
  }
  const partir = (...a) => finis < tri.length ? avis("L'aigle n'a pas fini. Encore un instant.") : aller(...a);
  const bilan = () => { if (!vivant) return; const rates = grille.querySelectorAll('.rate').length; tete.classList.add('fini'); dire(bons ? `${pluriel(bons, 'style')} ${bons > 1 ? 'sont' : 'est'} à toi` : "Rien n'est passé cette fois"); q('small', tete).textContent = rates && bons ? `${pluriel(rates, 'style')} à réessayer.` : bons ? `${bons > 1 ? 'Ils sont gardés' : 'Il est gardé'} dans « Styles ».` : 'Réessaie dans un moment.'; if (bons && !q('.gros', tete)) { tete.append(bouton('Voir mes styles', () => aller('styles'))); if (reste && !tout) n.append(plusLoin()); } };
  await Promise.all([0, 1].map(async () => { while (file.length && vivant) { await traduire(...file.shift()); finis++; } })); // deux à la fois : plus vite, sans essouffler l'ordinateur
  if (!vivant) return; bilan(); if (bons) studio.prevenir({ titre: 'Tes styles sont là', texte: `${pluriel(bons, 'style')} de ton Claude` }).catch(() => {});
};
