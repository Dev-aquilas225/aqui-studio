// La banque de sons : 320 effets tout prêts, rangés dans un seul fichier (sons/kit.bin). Chacun est décodé la première fois qu'on en a besoin.
import { SR, EFFETS, garnir, poser, pret } from './effets.js'; import { KIT, RAYONS } from './kit.js';
export { RAYONS }; export const ARRIVES = Date.parse('2027-01-01'); // jusqu'à quand ils portent « New » se compte d'ici

/// Les effets de base sont des mélanges : chaque fois qu'ils sonnent, c'est un autre son de la même famille
const FAMILLES = Object.fromEntries(Object.entries({
  pop: 'pop-medium-in pop-large-bubble pop-large-in pop-medium-bubble pop-large-out pop-medium-out', tic: 'click-tap-firm data-tick click-hover-firm click-tap-medium click-snap-soft', ding: 'tone-ding-mid tone-ding-high notification-success-bubble tone-ding-low', declic: 'mechanical-shutter-light click-mouse-firm foley-card-slide click-button-firm',
  souffle: 'whoosh-fast-medium swish-medium whoosh-medium-medium swish-hard whoosh-fast-hard', boum: 'boom-hit-strong impact-heavy-firm boom-hit-medium impact-deep-firm', basse: 'bass-808-short bass-sub-drop-short bass-808-medium boom-drop-medium', impact: 'cinematic-slam-big cinematic-drum-big cinematic-metal-big cinematic-thunder-big',
}).map(([k, l]) => [k, l.split(' ').map(x => 'k-' + x)]));
export const variantes = k => Object.hasOwn(FAMILLES, k) ? FAMILLES[k].length : 1;
export const variante = (k, n) => Object.hasOwn(FAMILLES, k) ? FAMILLES[k][n % FAMILLES[k].length] : k;
const secours = Object.fromEntries(Object.entries(FAMILLES).flatMap(([k, l]) => l.map(x => [x, k])));
export const BANQUE = Object.fromEntries(Object.entries(KIT).map(([k, { nom, rayon, avance, duree, onde }]) => ['k-' + k, { nom, rayon, avance, duree, onde, secours: secours['k-' + k] }])); garnir(BANQUE);
/// Une cloche, une basse accordée ou un logo joué plus haut sonne faux : ceux-là gardent leur hauteur
export const souple = k => !BANQUE[k] || ['pops', 'whoosh', 'clics', 'impacts', 'telephone', 'ecriture', 'objets'].includes(BANQUE[k].rayon);

let fichier; const encours = {}, lire = () => fichier ??= fetch('sons/kit.bin').then(r => { if (!r.ok) throw new Error('sons introuvables'); return r.arrayBuffer(); }).catch(e => { fichier = null; throw e; });
const decoder = async k => { const { de, a } = KIT[k.slice(2)], b = await new OfflineAudioContext(1, SR, SR).decodeAudioData((await lire()).slice(de, a)); poser(k, b.getChannelData(0).slice(0, Math.ceil(BANQUE[k].duree * SR))); };
/// Prépare ces sons. S'il en manque un, l'effet calculé de sa famille prend sa place : une vidéo ne s'arrête jamais pour un son
export const charger = noms => Promise.all([...new Set(noms)].filter(k => BANQUE[k] && !pret(k)).map(k => encours[k] ??= decoder(k).catch(e => console.warn('son :', k, e.message)).finally(() => delete encours[k])));
export const nombre = Object.keys(EFFETS).length + Object.keys(BANQUE).length;
