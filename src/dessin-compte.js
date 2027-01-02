// Dessiner un style avec son compte Aqui Studio : chaque étape est longue, et c'est le serveur qui la tient.
// L'app la lance, puis vient voir où elle en est. Si Internet coupe, le dessin continue sans nous : on se reconnecte, et on le retrouve.
const PATIENCE = 40 * 60e3, attendre = (ms, arret) => new Promise(ok => { const t = setTimeout(ok, ms); arret?.addEventListener('abort', () => { clearTimeout(t); ok(); }, { once: true }); });

/// dessin : l'identifiant choisi par l'app, le même du début à la fin. rang : le numéro de l'étape. Redemander la même étape ne se paie jamais deux fois
export async function dessiner({ dessin, rang, video, tache, donnees, images }, { appeler, suivre = () => {}, arret, dodo = attendre, heure = Date.now }) {
  const corps = { dessin, rang, video, tache, donnees, images }, stop = () => { if (arret?.aborted) throw new Error('Arrêté.'); }; let lancer = true, coupe = 0, rates = 0;
  for (;;) {
    stop(); let r;
    try { r = lancer ? await appeler('/v1/dessins', { attente: 300000, corps, arret }) : await appeler(`/v1/dessins/${dessin}/${rang}`, { arret }); }
    catch (e) {
      stop(); if (e.clair && e.statut !== 429 && e.statut < 500 || e.clair && e.statut === 503 && rang === 0 && lancer && !coupe) throw e; // un vrai refus, avec sa raison
      coupe ||= heure(); if (heure() - coupe > PATIENCE) throw new Error("Internet est coupé depuis trop longtemps. Ton dessin t'attend deux jours : redonne la même vidéo."); suivre({ coupe: true }); await dodo(6000, arret); continue;
    }
    coupe = 0; suivre({ signes: r.signes, reste: r.reste }); if (r.etat === 'prete') return { texte: r.texte, reste: r.reste, plein: r.plein };
    if (lancer = r.etat !== 'cours') { if (r.etat === 'rate' && ++rates >= 3) throw new Error("L'IA n'a pas réussi à dessiner. Réessaie plus tard."); } await dodo(lancer ? 1500 : 4000, arret);
  }
}
/// Dire au serveur comment ça finit. Trois essais : s'il n'entend rien, il rendra lui-même un dessin jamais livré
export async function finir(id, fin, { appeler, dodo = attendre }) { for (let i = 0; ; i++) try { return await appeler(`/v1/dessins/${id}/fin`, { corps: fin }); } catch (e) { if (e.clair || i >= 2) { console.error('dessin :', e.message); return null; } await dodo(3000); } }
