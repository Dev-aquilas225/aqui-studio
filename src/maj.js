// Les mises à jour : ne prendre que les fichiers qui ont changé, en silence, puis attendre le clic.
import fsp from 'node:fs/promises'; import path from 'node:path'; import crypto from 'node:crypto'; import * as service from './service.js';
const D = globalThis.depart, sha = b => crypto.createHash('sha256').update(b).digest('hex'), RIEN = { etat: 'ajour' }; let etat = RIEN, encours;
export const ou = () => etat;
export const chercher = () => encours ??= (async () => {
  if (!D.adresse) return RIEN; const s = JSON.parse(await service.telecharger('/maj/derniere.json', 2e6, 20000)); if (!s.manifeste) return RIEN; const m = D.lireManifeste(s); if (!m) throw new Error("Cette mise à jour n'est pas signée par Aquilas Dev.");
  if (!D.neuf(m.version, D.version) || D.ratee(m.version)) return RIEN; if (m.socle !== D.socle) return { etat: 'complet', version: m.version, notes: m.notes }; // le moteur a changé : il faut l'installateur
  const cible = path.join(D.maj, m.version), prete = { etat: 'prete', version: m.version, notes: m.notes }; if (D.intacte(m.version)) return prete; // déjà là, entière
  const tmp = path.join(D.maj, '.' + m.version); await fsp.rm(tmp, { recursive: true, force: true }); const file = Object.entries(m.fichiers); let recus = 0, octets = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { for (let x; x = file.pop();) { const [f, { sha: h, taille }] = x; let b = await fsp.readFile(path.join(D.dossier, f)).catch(() => null); if (!b || sha(b) !== h) { b = await service.telecharger('/maj/f/' + h, taille); if (sha(b) !== h) throw new Error('Un fichier de la mise à jour est abîmé.'); recus++; octets += b.length; } const c = path.join(tmp, f); await fsp.mkdir(path.dirname(c), { recursive: true }); await fsp.writeFile(c, b); } }));
  await fsp.writeFile(path.join(tmp, 'signe.json'), JSON.stringify({ manifeste: s.manifeste, signature: s.signature })); await fsp.rm(cible, { recursive: true, force: true }); await fsp.rename(tmp, cible); return { ...prete, recus, octets };
})().then(x => etat = x).finally(() => { encours = null; });
