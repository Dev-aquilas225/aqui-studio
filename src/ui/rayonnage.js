// Le rayonnage des effets sonores : on cherche, on écoute, on prend. Le même dans la page « Sons » et dans une vidéo.
import { q, E, dialogue } from './base.js'; import { icone, el, ech } from './outils.js'; import { EFFETS } from './effets.js'; import { BANQUE, RAYONS, ARRIVES } from './banque.js'; import { dessin, new_, NEUF } from './sons.js'; import { jouerEffet, couperSons } from './apercu.js';
const lisse = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), MAX = 60; let rayon = 'essentiel';
// ce qu'on tape, et le rayon où ça se trouve
const AUTRES = { argent: 'argent prix cash franc billet monnaie vente', fete: 'joie bravo anniversaire', bugs: 'ordinateur pirate panne', telephone: 'appel message sms', magie: 'etoile brille', temps: 'heure attente', alertes: 'notification gagne perdu faux juste', clics: 'souris bouton appuyer', whoosh: 'vent passage transition', montees: 'suspense tension', impacts: 'choc explosion coup', basses: 'grave boom', pops: 'bulle apparait', ecriture: 'ecrire dessin', logos: 'intro fin jingle', chiffres: 'nombre compteur' };

/// prendre(id) : ce que fait le bouton « + ». verbe : comment il s'appelle
export function rayonnage(prendre, verbe) {
  const n = el(`<div class="rayonnage"><label class="champ chercher">${icone('loupe')}<input type="search" placeholder="Caisse, pop, tonnerre…" aria-label="Chercher un effet"></label><div class="rayons" role="group" aria-label="Rayons"></div><div class="effets"></div></div>`), g = q('.effets', n), r = q('.rayons', n), champ = q('input', n), neufs = Date.now() - ARRIVES < NEUF;
  const carte = (k, nom, neuf) => `<div class="effet"><button data-e="${k}" aria-label="Écouter ${ech(nom)}">${dessin(k)}<b>${ech(nom)}</b></button>${neuf ? new_ : ''}<button class="rond" data-u="${k}" aria-label="${ech(verbe)} : ${ech(nom)}">${icone('plus')}</button></div>`;
  const voir = () => {
    const l = E.sons.filter(x => x.type === 'effet'), mots = lisse(champ.value.trim()).split(/\s+/).filter(Boolean), tous = Object.entries(BANQUE);
    r.innerHTML = [['essentiel', "L'essentiel"], ...Object.entries(RAYONS)].map(([k, t]) => `<button data-r="${k}" aria-pressed="${!mots.length && k === rayon}">${t}</button>`).join('');
    const essentiel = [...l.filter(x => x.neuf).map(x => [x.id, x.nom, true]), ...Object.entries(EFFETS).map(([k, e]) => [k, e.nom]), ...l.filter(x => !x.neuf).map(x => [x.id, x.nom])];
    const colle = (nom, rayon) => { const t = lisse(`${nom} ${rayon ? `${RAYONS[rayon]} ${AUTRES[rayon] ?? ''}` : ''}`); return mots.every(m => t.includes(m)); }, dansNom = nom => mots.every(m => lisse(nom).includes(m));
    const vus = mots.length ? [...essentiel.filter(x => colle(x[1])), ...tous.filter(([, x]) => colle(x.nom, x.rayon)).sort(([, a], [, b]) => dansNom(b.nom) - dansNom(a.nom)).map(([k, x]) => [k, x.nom, neufs])].slice(0, MAX) : rayon === 'essentiel' ? essentiel : tous.filter(([, x]) => x.rayon === rayon).map(([k, x]) => [k, x.nom, neufs]);
    g.innerHTML = vus.map(x => carte(...x)).join('') || `<p class="doux">Aucun son ne s'appelle comme ça.</p>`;
  };
  champ.oninput = voir; r.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; rayon = b.dataset.r; champ.value = ''; voir(); q(`[data-r=${rayon}]`, r).scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  g.onclick = e => { const b = e.target.closest('[data-e]'), u = e.target.closest('[data-u]'); if (b) { couperSons(); jouerEffet(b.dataset.e); b.classList.remove('sonne'); void b.offsetWidth; b.classList.add('sonne'); } if (u) prendre(u.dataset.u); };
  voir(); return { n, voir };
}

/// Choisir un effet dans une fenêtre. Rend son nom, ou rien si on ferme
export const choisirEffet = titre => new Promise(ok => { const d = dialogue(`<div class="pile"><div class="ligne"><h2>${ech(titre)}</h2><button class="rond" aria-label="Fermer">${icone('croix')}</button></div></div>`), fin = k => { couperSons(); d.classList.remove('large'); d.close(); ok(k); }, { n } = rayonnage(fin, 'Prendre'); d.classList.add('large'); d.firstChild.append(n); q('.rond', d).onclick = () => fin(null); d.oncancel = () => { d.classList.remove('large'); couperSons(); ok(null); }; });
