// Ce que tous les écrans partagent : les messages, le menu, l'état de l'IA, les petits composants.
import { icone, aigle, ech, el, pluriel, plume } from './outils.js';
import { nettoyerStyle, trouverStyle, PAR_DEFAUT, FIXES } from './styles.js';

export const q = (s, d = document) => d.querySelector(s);
export const E = { sys: null, reg: {}, perso: [], anims: [], claude: null, chatgpt: null, compteur: null, musiques: [], sons: [], nbPublics: 0, nbAnims: 0, films: new Set(), partages: {}, maj: null, compte: null }; // état de l'app
const page = q('#page'), haut = q('#haut'), menu = q('#menu'); let ranger = () => {};
export const POIDS = 300e6; // le modèle d'écoute
export const auDepart = f => { ranger = f; }; // f() range l'écran qu'on quitte

/// Le message en bas : toujours le même élément, même si la fenêtre où il s'affichait a été refermée ou remplacée
const boite = q('#avis'); document.addEventListener('close', e => { if (e.target.contains(boite) && !e.target.open) document.body.append(boite); }, true);
export const avis = (t, s = 4) => { const a = boite; if (q('dialog[open]') && a.parentElement !== q('dialog[open]')) q('dialog[open]').append(a); else if (!q('dialog[open]')) document.body.append(a); a.textContent = t; a.classList.add('la'); clearTimeout(avis.m); avis.m = setTimeout(() => a.classList.remove('la'), s * 1000); };
export const enClair = e => String(e?.message ?? e).replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
export const rate = e => { console.error(e); avis(enClair(e), 8); };
export const regler = x => { Object.assign(E.reg, x); return studio.regler(x); };
/// Ce que l'IA sait de la personne : son nom, ses sujets, son activité
/// Une nouveauté porte « New » jusqu'à ce qu'on s'en serve, une seule fois
export const neuf = k => E.reg.decouvert?.[k] ? '' : '<span class="new">New</span>', decouvrir = k => E.reg.decouvert?.[k] ? null : regler({ decouvert: { ...E.reg.decouvert, [k]: true } });
export const quiSuisJe = () => [E.reg.auteur && `Je m'appelle ${E.reg.auteur}.`, E.reg.sujets?.length && `Je parle de : ${E.reg.sujets.join(', ')}.`, E.reg.profil].filter(Boolean).join(' ');
export const leStyle = p => p?.styleLocal ? nettoyerStyle(p.styleLocal, 'local') : trouverStyle(p?.style ?? E.reg.style ?? PAR_DEFAUT, E.perso);

/// h : le haut de l'écran ; nom : la page du menu, ou rien pour un écran entier (tourner, monter) ; nu : sans le compteur ni le profil
export function ecran(h, corps, nom, nu) {
  const r = ranger; ranger = () => {}; surSolde = () => {}; r(); document.body.classList.toggle('plein', !nom); haut.replaceChildren(...[h].flat().map(x => typeof x === 'string' ? el(x) : x)); page.replaceChildren(corps); page.scrollTop = 0; dessinerMenu(nom);
  if (E.reprendre && nom === 'claude') { const b = el(`<button class="gros petit retour">${icone('retour')}Ma vidéo</button>`); b.onclick = () => aller('monter', E.reprendre); haut.append(el('<div class="libre"></div>'), b); } else if (nom) E.reprendre = null;
  if (!nu) { if (!q('.libre', haut)) haut.append(el('<div class="libre"></div>')); haut.append(solde, ...nom ? [moi] : []); if (nom === 'profil') moi.setAttribute('aria-current', 'page'); else moi.removeAttribute('aria-current'); }
}
export const pages = {}; // rempli par app.js et pages.js
export const aller = (nom, ...a) => Promise.resolve(pages[nom](...a)).catch(rate);

// ---- à droite, en haut de tous les écrans : ce qu'il reste sur son compte, de quoi recharger, et soi
const solde = el(`<div class="solde" hidden><button class="combien"><i class="tas" aria-hidden="true"></i><b></b><span></span></button><button class="recharger">${icone('plus')}<span>Recharger</span></button></div>`), moi = el('<button class="monprofil" aria-label="Mon profil" title="Mon profil"></button>');
q('.combien', solde).onclick = () => aller('claude', 'compte'); moi.onclick = () => aller('profil');
export const initiales = () => (E.reg.auteur ?? '').replace(/^@/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(m => m[0].toUpperCase()).join('');
function dessinerHaut() {
  const k = E.compteur?.montages, plein = document.body.classList.contains('plein'), b = q('.combien b', solde); solde.hidden = k == null || plein && E.reg.ia !== 'compte'; moi.innerHTML = ech(initiales()) || icone('personne'); if (k == null) { b.textContent = ''; return; }
  const avant = b.textContent === '' ? null : +b.textContent, tas = q('.tas', solde), n = Math.min(5, k); solde.classList.toggle('vide', k === 0); solde.classList.toggle('bas', k > 0 && k <= 2); b.textContent = k; q('.combien span', solde).textContent = k > 1 ? 'plumes' : 'plume'; q('.combien', solde).setAttribute('aria-label', `Il te reste ${pluriel(k, 'plume')}. Voir mon compte`);
  while (tas.children.length > n) tas.lastChild.remove(); while (tas.children.length < n) { const c = el(plume('pose')); c.style.animationDelay = tas.children.length * 70 + 'ms'; c.onanimationend = () => c.classList.remove('pose'); tas.append(c); }
  if (avant != null && avant !== k) { b.classList.remove('plus', 'moins'); void b.offsetWidth; b.classList.add(k > avant ? 'plus' : 'moins'); }
}
/// Le paiement se passe sur le site. Au retour, il peut mettre un moment à se confirmer : on regarde encore quelques fois
let parti = 0, essais = 0, encore, vuA = 0, tour = 0, surSolde = () => {};
export const recharger = () => { parti = Date.now(); essais = 0; return Promise.resolve(studio.site('compte')).catch(rate); };
q('.recharger', solde).onclick = recharger;
export const auSolde = f => { surSolde = f; }; // f(avant) : le nombre de plumes a changé, l'écran se met à jour
export async function deRetour() {
  const attend = Date.now() - parti < 15 * 60e3; if (!attend && !['claude'].includes(ici) && Date.now() - vuA < 5000) return; if (!E.compte && E.reg.ia !== 'compte' && ici !== 'claude') return;
  clearTimeout(encore); vuA = Date.now(); const avant = E.compteur?.montages ?? 0; await lireCompteur(); if (E.compteur?.montages > avant) parti = 0; else if (attend && essais++ < 6) encore = setTimeout(deRetour, 5000);
}

const MENU = [['accueil', 'maison', 'Mes vidéos'], ['motion', 'formes', 'Motion design'], ['styles', 'palette', 'Styles'], ['sons', 'note', 'Sons'], ['claude', 'magie', 'Mon IA'], ['profil', 'personne', 'Mon profil'], ['reglages', 'reglages', 'Réglages'], ['aide', 'livre', "Mode d'emploi"]];
let ici;
export function dessinerMenu(nom = ici) {
  ici = nom; dessinerHaut(); const e = etatIA(); menu.replaceChildren(el(`<div class="marque">${aigle()}<b>Aqui Studio</b></div>`));
  for (const [k, i, t] of MENU) { const b = el(`<button ${k === nom ? 'aria-current="page"' : ''}>${icone(i)}<span>${t}</span>${['aide', 'motion'].includes(k) ? neuf(k) : ''}</button>`); b.onclick = () => { if (k === 'aide' && neuf('aide')) decouvrir('aide'); aller(k); }; menu.append(b); }
  const s = el(`<button class="etat ${e.ok ? 'ok' : 'vide'}">${e.ok && e.ia ? logoIA(e.ia) : '<i></i>'}<span><b>${ech(e.titre)}</b><small>${ech(e.sous)}</small></span></button>`); s.onclick = () => aller(e.page); menu.append(el('<div class="libre"></div>'), ...majPrete() ? [boutonMaj()] : [], s);
}
export const majPrete = () => ['prete', 'complet'].includes(E.maj?.etat);
/// La mise à jour est déjà là : un clic, et l'app revient toute neuve
export function boutonMaj() { const b = el(`<button class="maj">${icone('neuf')}<span><b>Mettre à jour</b><small>Version ${ech(E.maj.version)}</small></span></button>`); b.onclick = () => { b.disabled = true; b.classList.add('part'); q('b', b).textContent = 'Un instant'; studio.installerMaj().catch(rate).finally(() => { if (E.maj.etat === 'complet') dessinerMenu(); }); }; return b; }
// ---- les IA qu'on peut brancher, toutes à la fois ; une seule monte, celle qu'on choisit
/// Celle de l'app d'abord : rien à installer, rien à créer
export const IAS = { compte: { nom: 'Aqui Studio', dit: 'Notre IA intégrée monte la vidéo pour toi' }, claude: { nom: 'Claude', dit: 'Avec ton compte Claude' }, chatgpt: { nom: 'ChatGPT', dit: 'Avec ton compte, même gratuit' }, gemini: { nom: 'Gemini', dit: 'Gratuit, avec ton compte Google' } };
/// Ce que l'aigle annonce : conseillé, ou pas encore ouvert
export const fermee = () => !!E.compteur && !E.compteur.ouvert && E.compteur.montages == null && !E.compteur.erreur, conseil = () => `<span class="conseil ${fermee() ? 'attend' : ''}">${fermee() ? 'Bientôt' : 'Recommandé'}</span>`;
export const logoIA = k => k === 'compte' ? aigle('logo-ia') : `<img class="logo-ia" src="logos/${k}.png" alt="">`;
export const prete = k => k === 'claude' ? !!E.claude?.connecte || !!E.reg.aUneCle : k === 'chatgpt' ? !!E.chatgpt?.connecte : k === 'gemini' ? !!E.reg.aGemini : E.compteur?.montages > 0;
export const choisie = () => E.reg.ia === 'cle' ? 'claude' : E.reg.ia; // sa clé Anthropic, c'est encore Claude
/// Une IA prête devient celle qui monte. Les autres restent branchées
export const prendreIA = async k => { await regler({ ia: k === 'claude' && E.reg.aUneCle && (E.reg.ia === 'cle' || !E.claude?.connecte) ? 'cle' : k }); dessinerMenu(); avis(`C'est bon, ${k === 'compte' ? "l'aigle" : IAS[k].nom} va monter tes vidéos.`); };
/// Deux IA prêtes ou plus : on passe de l'une à l'autre en un clic. Sinon, rien ne s'affiche
export function rangIA(apres) {
  const n = el('<div class="rang-ia" role="group" aria-label="Qui monte ta vidéo"></div>'), peindre = () => { const l = Object.keys(IAS).filter(prete); n.hidden = l.length < 2; n.innerHTML = l.map(k => `<button data-ia="${k}" aria-pressed="${k === choisie()}">${logoIA(k)}<span>${IAS[k].nom}</span></button>`).join(''); };
  n.onclick = e => { const k = e.target.closest('[data-ia]')?.dataset.ia; if (k && k !== choisie()) prendreIA(k).then(() => { peindre(); apres?.(); }).catch(rate); }; peindre(); if (!E.claude || !E.chatgpt) verifierIA().then(peindre); return n;
}
export function etatIA() {
  const { reg, claude: c, compteur: r } = E;
  if (reg.ia === 'claude') return c && !c.connecte ? { ok: false, titre: 'Claude déconnecté', sous: 'Reconnecter', page: 'claude' } : { ok: true, ia: 'claude', titre: 'Mon Claude', sous: 'Prêt à monter', page: 'claude' };
  if (reg.ia === 'chatgpt') return E.chatgpt && !E.chatgpt.connecte ? { ok: false, titre: 'Mon ChatGPT', sous: 'À reconnecter', page: 'claude' } : { ok: true, ia: 'chatgpt', titre: 'Mon ChatGPT', sous: 'Prêt à monter', page: 'claude' };
  if (reg.ia === 'cle' && reg.aUneCle) return { ok: true, ia: 'claude', titre: 'Ma clé API', sous: 'Prête à monter', page: 'claude' };
  if (reg.ia === 'gemini' && reg.aGemini) return { ok: true, ia: 'gemini', titre: 'Mon Gemini', sous: 'Prêt à monter', page: 'claude' };
  if (reg.ia === 'compte') { const n = r?.montages; return { ok: n > 0, ia: 'compte', titre: 'Aqui Studio', sous: n > 0 ? 'Prêt à monter' : r?.erreur ? 'Pas de réponse' : n === 0 ? 'Plus de plumes' : r ? 'Se connecter' : 'Je regarde…', page: 'claude' }; }
  return { ok: false, titre: "Pas encore d'IA", sous: 'Connecter', page: 'claude' };
}
const verifier = k => async () => { E[k] = await studio[k]().catch(() => ({ installe: false, connecte: false })); if (ici) dessinerMenu(); return E[k]; }; let enVue;
export const verifierClaude = verifier('claude'), verifierChatGPT = verifier('chatgpt'), verifierIA = () => enVue ??= Promise.all([verifierClaude(), verifierChatGPT()]).finally(() => { enVue = null; });
/// Au démarrage, on ne regarde que ce qui sert : l'IA choisie, ou les deux s'il n'y a pas encore de choix
export const verifierLaMienne = () => { const k = E.reg.ia; return !k ? (!E.claude || !E.chatgpt) && verifierIA() : k === 'claude' ? !E.claude && verifierClaude() : k === 'chatgpt' && !E.chatgpt && verifierChatGPT(); };
export const lireCompteur = async () => {
  const moi = ++tour, r = await studio.compteur().catch(e => ({ ouvert: false, erreur: enClair(e) })), avant = E.compteur?.montages; if (moi !== tour) return E.compteur; // une lecture plus récente est partie
  E.compteur = r.erreur && avant != null ? { ...E.compteur, erreur: r.erreur } : r; if (r.ouvert && r.montages == null) E.compte = null; const k = E.compteur.montages; if (ici) dessinerMenu();
  if (k !== avant) { surSolde(avant); if (avant != null && k > avant) avis(`${pluriel(k - avant, 'plume')} de plus !`, 6); } return E.compteur;
};
/// Les portes, partout où il faut une IA. Une IA déjà branchée se prend tout de suite, puis apres() ; une autre ouvre sa page
export function choixIA(apres) {
  const n = el(`<div class="portes">${Object.entries(IAS).map(([k, x]) => `<button class="porte ${k === 'compte' ? 'une' : ''}" data-ia="${k}">${k === 'compte' ? conseil() : ''}${logoIA(k)}<span><b>${x.nom} ${['chatgpt', 'gemini'].includes(k) ? neuf(k) : ''}</b><small>${prete(k) && k !== 'compte' ? 'Déjà connecté' : x.dit}</small></span></button>`).join('')}</div>`);
  n.onclick = e => { const k = e.target.closest('[data-ia]')?.dataset.ia; if (!k) return; if (apres && prete(k)) prendreIA(k).then(() => apres(k)).catch(rate); else aller('claude', k); }; if (!E.compteur) lireCompteur().then(() => q('.conseil', n)?.replaceWith(el(conseil()))); return n;
}

export const retour = f => { const b = el(`<button class="rond" aria-label="Retour">${icone('retour')}</button>`); b.onclick = f; return b; };
let ne = 0; export const nouvelId = () => 'style-' + (ne = Math.max(Date.now(), ne + 1)).toString(36); // deux styles nés ensemble gardent chacun le leur
export const enregistrerAnim = async s => { await studio.garderStyle(s); E.anims = [...E.anims.filter(x => x.id !== s.id), s]; }; // un style de motion design : même tiroir, autre liste
export const enregistrer = async s => { const f = FIXES.find(x => x.phrase === s.phrase); if (f) s = { ...s, phrase: `Ta version de ${f.nom}.` }; await studio.garderStyle(s); E.perso = [...E.perso.filter(x => x.id !== s.id), s]; };
export const voile = t => { const v = el(`<div class="voile"><div class="attente">${aigle()}<b>${ech(t)}</b><div class="jauge"><i></i></div></div></div>`); document.body.append(v); return { v, avance: x => { q('.jauge i', v).style.width = Math.min(100, x * 100) + '%'; }, dire: t => { q('b', v).textContent = t; }, fin: () => v.remove() }; };
export const dialogue = html => { const d = q('#dialogue'); d.onclose = null; if (d.open) d.close(); d.returnValue = ''; if (d.contains(boite)) document.body.append(boite); d.innerHTML = html; d.showModal(); return d; };
export const demander = (titre, texte, oui, non = 'Annuler') => new Promise(r => { const d = dialogue(`<form method="dialog"><h2>${ech(titre)}</h2><p>${ech(texte)}</p><div class="droite"><button class="gros calme" value="non">${ech(non)}</button><button class="gros" value="oui">${ech(oui)}</button></div></form>`); d.onclose = () => { if (d.open) return; /* la fermeture de la fenêtre d'avant peut arriver en retard */ r(d.returnValue === 'oui'); d.returnValue = ''; }; });
export const boutons = (l, noms, dessins, choisi) => `<div class="choix" role="group">${l.map(k => `<button data-k="${k}" aria-pressed="${k === choisi}">${dessins ? `<svg class="m" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2">${dessins[k]}</svg>` : ''}${noms[k]}</button>`).join('')}</div>`;
export const surChoix = (n, f) => n.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; for (const x of n.querySelectorAll('button[data-k]')) x.setAttribute('aria-pressed', x === b); f(b.dataset.k); });
export const options = (o, choisi) => Object.entries(o).map(([k, v]) => `<option value="${ech(k)}" ${k === choisi ? 'selected' : ''}>${ech(v.nom ?? v)}</option>`).join('');
/// Déposer un fichier dans l'app
export function depot(n, f) {
  n.addEventListener('dragover', e => { e.preventDefault(); n.classList.add('survol'); }); n.addEventListener('dragleave', e => { if (!n.contains(e.relatedTarget)) n.classList.remove('survol'); });
  n.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); n.classList.remove('survol'); const x = e.dataTransfer.files[0]; if (x) f(studio.chemin(x)); });
}
