// La porte d'entrée : démarre la version la plus récente, celle de l'installateur ou une mise à jour reçue depuis.
// Ce fichier reste celui de l'installateur : une mise à jour ne peut pas le remplacer, et rien ne démarre sans la signature d'Aquilas Dev.
import { app } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { ADRESSE, CLE_MAJ } from './ouverture.js';
const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dev = k => !app.isPackaged && process.env[k], lire = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const VERIF = process.argv.some(a => a.startsWith('--verifier')), ESSAI = VERIF ? fs.mkdtempSync(path.join(app.getPath('temp'), 'aqui-verif-')) : dev('AQUI_ESSAI');
app.setPath('userData', ESSAI ? path.join(ESSAI, 'reglages') : path.join(app.getPath('appData'), 'aqui-studio-libre'));
const MAJ = path.join(app.getPath('userData'), 'maj'), ETAT = path.join(MAJ, 'etat.json'), cle = dev('AQUI_CLE_MAJ') || CLE_MAJ, socle = lire(path.join(BASE, 'src', 'socle.json'))?.socle ?? '';
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,5}$/, CHEMIN = /^(package\.json|src(\/[\w-]+)*\/[\w-]+(\.[\w-]+)+)$/, sha = b => crypto.createHash('sha256').update(b).digest('hex');
const neuf = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

/// Le contenu d'un manifeste, seulement s'il est signé et bien formé
function lireManifeste(s) {
  try { if (!cle || !crypto.verify(null, Buffer.from(s.manifeste), crypto.createPublicKey({ key: Buffer.from(cle, 'base64'), format: 'der', type: 'spki' }), Buffer.from(s.signature, 'base64'))) return null; const m = JSON.parse(s.manifeste); return VERSION.test(m.version) && Object.entries(m.fichiers).every(([f, x]) => CHEMIN.test(f) && /^[0-9a-f]{64}$/.test(x.sha) && x.taille > 0 && x.taille < 6e7) ? m : null; } catch { return null; }
}
const intacte = v => { const d = path.join(MAJ, v), m = lireManifeste(lire(path.join(d, 'signe.json'))); if (!m || m.version !== v || m.socle !== socle) return null; try { for (const [f, x] of Object.entries(m.fichiers)) if (sha(fs.readFileSync(path.join(d, f))) !== x.sha) return null; return m; } catch { return null; } };
const essais = lire(ETAT) ?? {}, noter = () => { try { fs.mkdirSync(MAJ, { recursive: true }); fs.writeFileSync(ETAT + '.tmp', JSON.stringify(essais)); fs.renameSync(ETAT + '.tmp', ETAT); } catch {} }, livree = lire(path.join(BASE, 'package.json')).version;
const recues = VERIF ? [] : (() => { try { return fs.readdirSync(MAJ).filter(v => VERSION.test(v) && neuf(v, livree) && !(essais[v] >= 2)).sort((a, b) => neuf(a, b) ? -1 : 1); } catch { return []; } })(); // deux départs ratés : on n'y revient plus
let version = livree, dossier = BASE, notes = []; for (const v of recues) { const m = intacte(v); if (m) { version = v; dossier = path.join(MAJ, v); notes = m.notes ?? []; essais[v] = (essais[v] ?? 0) + 1; noter(); break; } }

globalThis.depart = { version, notes, dossier, base: BASE, socle, maj: MAJ, VERIF, ESSAI, adresse: dev('AQUI_SERVEUR') || (ESSAI ? '' : ADRESSE), lireManifeste, neuf, intacte: v => !!intacte(v), ratee: v => essais[v] >= 2,
  /// La page est affichée : cette version marche, les plus anciennes peuvent partir
  pret() { if (dossier !== BASE) { essais[version] = 0; noter(); } try { for (const v of fs.readdirSync(MAJ)) if (v !== 'etat.json' && v !== version && !(VERSION.test(v) && neuf(v, version))) fs.rmSync(path.join(MAJ, v), { recursive: true, force: true }); } catch {} } };
try { await import(pathToFileURL(path.join(dossier, 'src', 'main.js')).href); }
catch (e) { if (dossier === BASE) throw e; console.error('mise à jour', version, 'abandonnée :', e.message); essais[version] = 2; noter(); if (!ESSAI) app.relaunch(); app.exit(3); }
