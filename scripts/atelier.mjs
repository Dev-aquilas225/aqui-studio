// npm start : ouvre l'app depuis le code, dans son propre dossier (« aqui-studio-atelier »).
// Tes vrais réglages et tes vraies vidéos ne bougent pas, et une mise à jour reçue ne remplace jamais ton code.
import { app } from 'electron'; import crypto from 'node:crypto'; import path from 'node:path';
// AQUI_ATELIER=essai npm start : un deuxième atelier à côté du premier, avec ses propres vidéos.
const N = (process.env.AQUI_ATELIER ?? '').replace(/[^a-z0-9-]/gi, ''), D = path.join(app.getPath('appData'), 'aqui-studio-atelier' + (N ? '-' + N : '')); app.setPath('appData', D); app.setPath('videos', path.join(D, 'videos'));
process.env.AQUI_CLE_MAJ ??= crypto.generateKeyPairSync('ed25519').publicKey.export({ format: 'der', type: 'spki' }).toString('base64'); // une clé jetable : aucune mise à jour ne lui correspond
console.log(`Atelier : ${D}`); await import('../src/depart.js');
