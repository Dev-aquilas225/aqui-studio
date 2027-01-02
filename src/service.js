// Parler au serveur d'Aqui Studio : le compte, la communauté et les mises à jour. Monter avec son propre Claude n'en a pas besoin.
export const adresse = () => globalThis.depart.adresse; // vide tant que rien n'est ouvert : voir ouverture.js

export async function appeler(chemin, { corps, code, attente = 20000, arret } = {}) {
  const base = adresse(); if (!base) throw new Error("Ce n'est pas encore ouvert.");
  let r; try { r = await fetch(new URL(chemin, base), { method: corps ? 'POST' : 'GET', headers: { ...corps ? { 'content-type': 'application/json' } : {}, ...code ? { authorization: 'Bearer ' + code } : {} }, body: corps ? JSON.stringify(corps) : undefined, signal: arret ? AbortSignal.any([arret, AbortSignal.timeout(attente)]) : AbortSignal.timeout(attente) }); }
  catch (e) { throw new Error(e.name === 'TimeoutError' ? 'Le serveur met trop de temps à répondre. Réessaie.' : 'Pas de réponse du serveur. Vérifie ta connexion internet.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.erreur || `Le serveur a répondu ${r.status}.`), { statut: r.status, clair: !!d.erreur }); return d; // clair : c'est bien le serveur qui refuse, pas une panne sur la route
}
export async function telecharger(chemin, max, attente = 60000) {
  let r; try { r = await fetch(new URL(chemin, adresse()), { signal: AbortSignal.timeout(attente) }); } catch { throw new Error('Pas de réponse du serveur. Vérifie ta connexion internet.'); } if (!r.ok) throw new Error(`Le serveur a répondu ${r.status}.`); const l = []; let n = 0; for await (const m of r.body) { n += m.length; if (n > max) throw new Error('Fichier trop lourd.'); l.push(m); } return Buffer.concat(l);
}
