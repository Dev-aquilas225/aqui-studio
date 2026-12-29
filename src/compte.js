// Entrer avec Google : tout se passe dans le vrai navigateur, l'app ne voit jamais de mot de passe.
// Le navigateur revient par une petite porte ouverte sur cet ordinateur seulement, le temps de la connexion ; un code qui passe par là ne sert qu'à l'app qui a fait la demande.
import http from 'node:http'; import crypto from 'node:crypto'; import * as service from './service.js';
const hasard = () => crypto.randomBytes(32).toString('base64url'), PATIENCE = 5 * 60e3; let arreter;
export const annuler = () => arreter?.();

/// Rend { jeton, compte }, ou null si on a renoncé
export async function entrer(ouvrir) {
  annuler(); const base = service.adresse(); if (!base) throw new Error("Ce n'est pas encore ouvert."); const verificateur = hasard(), etat = hasard(), porte = http.createServer(); let minuteur;
  try {
    const code = await new Promise((ok, non) => {
      arreter = () => ok(null); minuteur = setTimeout(() => non(new Error('La connexion a pris trop de temps. Réessaie.')), PATIENCE);
      porte.on('request', (req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1'), x = u.searchParams; if (req.method !== 'GET' || u.pathname !== '/' || x.get('etat') !== etat) { res.writeHead(404, { connection: 'close' }); return res.end(); }
        const c = x.get('code'); res.writeHead(302, { location: new URL('/entrer/fini' + (c ? '' : '?non=1'), base).href, connection: 'close', 'referrer-policy': 'no-referrer' }); res.end(); c ? ok(c) : x.get('non') === 'refus' ? ok(null) : non(new Error("Google n'a pas répondu. Réessaie."));
      });
      porte.on('error', non); porte.listen(0, '127.0.0.1', () => Promise.resolve(ouvrir(`${base}/entrer?` + new URLSearchParams({ port: porte.address().port, defi: crypto.createHash('sha256').update(verificateur).digest('base64url'), etat }))).catch(non));
    });
    return code && await service.appeler('/v1/compte/session', { corps: { code, verificateur } });
  } finally { clearTimeout(minuteur); arreter = null; porte.close(); }
}
