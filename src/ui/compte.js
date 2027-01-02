// Le compte Google : pas besoin pour monter ses vidéos, obligatoire pour partager avec les autres.
import { E, avis, rate, regler, lireCompteur } from './base.js'; import { el } from './outils.js';
const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'; // le logo de Google, sans y toucher : c'est leur règle
export const logoGoogle = G;
export const lireCompte = async relire => { E.compte = await studio.compte(relire); return E.compte; };

/// Le bouton qui ouvre le navigateur ; un deuxième clic renonce
export function boutonGoogle(apres) {
  const n = el(`<div class="google"><button>${G}<span>Continuer avec Google</span></button><small hidden>Termine dans ton navigateur. <button class="lien">Annuler</button></small></div>`), [b, non] = n.querySelectorAll('button'), attente = n.querySelector('small');
  non.onclick = () => studio.annulerEntree();
  b.onclick = async () => {
    b.disabled = true; attente.hidden = false;
    try { const r = await studio.entrer(); if (!r) return; const { garde, ...c } = r; E.compte = c; lireCompteur(); if (!E.reg.auteur) await regler({ auteur: c.nom.slice(0, 24) }); avis(c.bloque ? 'Ce compte ne peut plus partager.' : garde === false ? `Connecté jusqu'à la fermeture : ce Linux n'a pas de trousseau.` : `Connecté avec ${c.email}`); if (n.isConnected) await apres?.(c); } catch (e) { rate(e); } finally { b.disabled = false; attente.hidden = true; }
  }; return n;
}
