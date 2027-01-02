// Aqui Studio, côté système : fenêtres, fichiers, choix de l'écran, souris, IA. Rien ici ne dépend de Windows ou du Mac.
import { app, BrowserWindow, desktopCapturer, dialog, globalShortcut, ipcMain, Menu, Notification, powerSaveBlocker, protocol, safeStorage, screen, session, shell, systemPreferences } from 'electron';
import fs from 'node:fs'; import fsp from 'node:fs/promises'; import path from 'node:path'; import { Readable } from 'node:stream'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import * as ia from './ia.js'; import * as codex from './codex.js'; import { coffre } from './coffre.js'; import * as service from './service.js'; import * as dessinCompte from './dessin-compte.js'; import * as maj from './maj.js'; import * as lecompte from './compte.js'; import * as trouver from './trouver.js'; import { CONSIGNES as MONTAGE } from './ui/montage.js'; import { CONSIGNES_DESSIN } from './ui/motion/dessin.js'; import { nettoyerRecette, empreinteDe } from './ui/effets.js'; import { nettoyerFond } from './ui/fond.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const CONSIGNES = { ...MONTAGE, ...CONSIGNES_DESSIN };
const MAC = process.platform === 'darwin', LINUX = process.platform === 'linux', { VERIF, ESSAI, version: VERSION, base: SOCLE } = globalThis.depart; // préparé par depart.js
const DOSSIER = ESSAI ? path.join(ESSAI, 'videos') : path.join(app.getPath('videos'), 'Aqui Studio');
const REGLAGES = path.join(app.getPath('userData'), 'reglages.json'), STYLES = path.join(app.getPath('userData'), 'styles.json'), ETUDE = path.join(app.getPath('userData'), 'etude'), DESSIN = path.join(app.getPath('userData'), 'dessin'), RELEVES = path.join(app.getPath('userData'), 'releves'), MUSIQUES = path.join(DOSSIER, '_musiques'), FILMS = path.join(app.getPath('userData'), 'films'), PARTAGES = path.join(app.getPath('userData'), 'partages.json'), SONS = path.join(app.getPath('userData'), 'sons.json'), SONS_PUBLICS = path.join(app.getPath('userData'), 'sons-publics.json');
let fen, barre, source, souris;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
if (!app.requestSingleInstanceLock() && !ESSAI) app.quit();
app.on('second-instance', () => { if (fen) { fen.isMinimized() && fen.restore(); fen.focus(); } });

// ---- fichiers servis à la page
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', ttf: 'font/ttf', woff2: 'font/woff2', json: 'application/json',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav' };
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: https://huggingface.co https://*.huggingface.co https://*.hf.co; object-src 'none'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
/// L'enclos où tourne un style écrit par l'IA : sans origine, sans Internet, sans fichiers. Il ne lit que le code du dossier motion
const ENCLOS = "sandbox allow-scripts; default-src 'none'; script-src app://studio/motion/ blob: 'unsafe-eval'; worker-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const trouvees = new Map(); // ses vidéos finies, par numéro : la page ne peut ouvrir que celles qu'on lui a données
const sous = (base, rel) => { const f = path.resolve(base, rel); return f.startsWith(path.resolve(base) + path.sep) ? f : null; };

function servir(req) {
  const p = decodeURIComponent(new URL(req.url).pathname).slice(1) || 'index.html';
  const f = p.startsWith('films/') ? sous(FILMS, p.slice(6)) : p.startsWith('etude/') ? sous(ETUDE, p.slice(6)) : p.startsWith('dessin/') ? sous(DESSIN, p.slice(7)) : p.startsWith('trouvees/') ? trouvees.get(p.slice(9)) : p.startsWith('videos/') ? sous(DOSSIER, p.slice(7)) : p.startsWith('vendor/') ? sous(path.join(SOCLE, 'src', 'vendor'), p.slice(7)) : sous(path.join(ICI, 'ui'), p);
  let st; try { st = f && fs.statSync(f); } catch {}
  if (!st?.isFile()) return new Response('introuvable', { status: 404 });
  const h = { 'content-type': TYPES[path.extname(f).slice(1).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store',
    'content-security-policy': p === 'motion/enclos.html' ? ENCLOS : CSP, ...(/^motion\/[\w-]+\.js$/.test(p) ? { 'access-control-allow-origin': '*' } : {}), 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'credentialless', 'cross-origin-resource-policy': 'same-origin' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
  let a = 0, b = st.size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]);
    if (a > b) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${st.size}` } });
    status = 206; h['content-range'] = `bytes ${a}-${b}/${st.size}`;
  }
  h['content-length'] = String(st.size ? b - a + 1 : 0);
  return new Response(req.method === 'HEAD' || !st.size ? null : Readable.toWeb(fs.createReadStream(f, { start: a, end: b })), { status, headers: h });
}

// ---- fenêtres
const PREF = { preload: path.join(ICI, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false };
function ouvrir() {
  fen = new BrowserWindow({ width: 1280, height: 840, minWidth: 940, minHeight: 660, backgroundColor: '#1c1b1a', show: !ESSAI, title: 'Aqui Studio', titleBarStyle: MAC ? 'hiddenInset' : 'default', trafficLightPosition: { x: 18, y: 22 }, webPreferences: PREF });
  fen.loadURL('app://studio/index.html');
  fen.on('close', e => { if (enDessin && !ESSAI && dialog.showMessageBoxSync(fen, { type: 'question', message: "L'aigle dessine encore ton style.", detail: enDessin === 'compte' ? "Si tu fermes maintenant, il t'attend deux jours : redonne la même vidéo, sans repayer." : 'Si tu fermes maintenant, son dessin est perdu.', buttons: ['Le laisser finir', 'Fermer'], defaultId: 0, cancelId: 0 }) === 0) e.preventDefault(); else enDessin = false; });
  fen.on('closed', () => { fen = null; barre?.destroy(); if (!MAC || ESSAI) app.quit(); });
}
/// Aucune fenêtre ne quitte l'app : un lien s'ouvre dans le vrai navigateur, jamais ici
app.on('web-contents-created', (_, w) => {
  w.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  for (const quoi of ['will-navigate', 'will-frame-navigate', 'will-redirect', 'will-attach-webview']) w.on(quoi, e => { if (quoi === 'will-frame-navigate' && !e.isMainFrame && e.url === 'app://studio/motion/enclos.html') return; e.preventDefault(); }); // une seule page a le droit de s'ouvrir dedans : l'enclos
});
const dire = (canal, x) => fen && !fen.isDestroyed() && fen.webContents.send(canal, x);

if (ESSAI && MAC) app.setActivationPolicy('accessory'); // un essai ne prend ni l'écran ni le clavier
app.whenReady().then(() => { viderEtude().catch(() => {}); viderDessin().catch(() => {}); // une vidéo étudiée ne survit pas à l'app
  fs.mkdirSync(DOSSIER, { recursive: true });
  protocol.handle('app', servir);
  const permis = ['media', 'display-capture', 'fullscreen', 'clipboard-sanitized-write'];
  session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(permis.includes(p) && wc.getURL().startsWith('app://studio/')));
  session.defaultSession.setPermissionCheckHandler((wc, p, origine) => permis.includes(p) && origine.startsWith('app://studio'));
  session.defaultSession.setDisplayMediaRequestHandler(async (req, cb) => {
    try { const s = (await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } })).find(x => x.id === source); s ? cb({ video: s }) : cb({}); } catch { cb({}); }
  });
  Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  ouvrir(); if (VERIF) fen.webContents.once('did-finish-load', () => setTimeout(() => import('./verifier.js').then(m => m.verifier(fen, app)), 500));
  app.on('activate', () => fen ?? ouvrir());
});
app.on('window-all-closed', () => { if (!MAC || ESSAI) app.quit(); });
app.on('will-quit', () => globalShortcut.unregisterAll());

// ---- ce que la page peut demander (et rien d'autre)
const rep = (nom, f) => ipcMain.handle(nom, (e, ...a) => { if (!e.senderFrame?.url.startsWith('app://studio/') || e.senderFrame.parent) throw new Error('refusé'); return f(...a); });
const idOk = id => { if (!/^[\w-]{1,80}$/.test(id)) throw new Error('nom refusé'); return id; };
const nomOk = n => { if (!/^[\w-]{1,60}\.(webm|mp4|mov|m4v|mkv|jpg|jpeg|png|webp|json|mp3|m4a|wav)$/i.test(n)) throw new Error('nom refusé'); return n; };
const dossier = id => path.join(DOSSIER, idOk(id));
const lireJson = async (f, d) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return d; } };
const ecrireJson = async (f, x) => { await fsp.writeFile(f + '.tmp', JSON.stringify(x, null, 1)); await fsp.rename(f + '.tmp', f); };
/// Changer un petit fichier : chacun son tour, sinon deux changements au même moment en perdent un
const files = new Map(), changer = (f, d, maj) => { const p = (files.get(f) ?? Promise.resolve()).catch(() => {}).then(async () => ecrireJson(f, await maj(await lireJson(f, d)))); files.set(f, p); return p; };

rep('systeme', () => ({ mac: MAC, windows: process.platform === 'win32', version: VERSION, notes: globalThis.depart.notes, dossier: DOSSIER, enLigne: !!service.adresse() }));

// ---- mises à jour : prises en silence, installées d'un clic
const majs = async () => { const x = await maj.chercher(); dire('maj', x); return x; };
rep('pret', () => { globalThis.depart.pret(); if (service.adresse() && !VERIF) { const f = () => majs().catch(e => console.error('mise à jour :', e.message)); f(); setInterval(f, 30 * 60000).unref(); } return maj.ou(); });
rep('chercherMaj', majs);
rep('installerMaj', async () => { const x = maj.ou(); if (x.etat === 'complet') return shell.openExternal(new URL('/telecharger/' + (MAC ? 'mac' : LINUX ? 'linux' : 'windows'), service.adresse()).href); if (x.etat !== 'prete') return; if (!ESSAI) app.relaunch(process.env.APPIMAGE ? { execPath: process.env.APPIMAGE } : undefined); app.quit(); });
rep('lister', async () => {
  const l = await Promise.all((await fsp.readdir(DOSSIER, { withFileTypes: true })).filter(d => d.isDirectory() && /^[\w-]+$/.test(d.name)).map(async d => {
    const p = await lireJson(path.join(DOSSIER, d.name, 'projet.json')); return p && { ...p, id: d.name, fichiers: await fsp.readdir(path.join(DOSSIER, d.name)) };
  }));
  return l.filter(Boolean).sort((a, b) => b.cree - a.cree);
});
rep('creer', async p => {
  const d = new Date(), z = n => String(n).padStart(2, '0'), base = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}m${z(d.getSeconds())}`;
  let id = base, i = 2; while (fs.existsSync(path.join(DOSSIER, id))) id = `${base}-${i++}`;
  await fsp.mkdir(dossier(id)); await ecrireJson(path.join(dossier(id), 'projet.json'), { ...p, cree: Date.now() }); return id;
});
rep('lire', async id => ({ ...(await lireJson(path.join(dossier(id), 'projet.json'), {})), id, fichiers: await fsp.readdir(dossier(id)) }));
const file = {}; // une écriture à la fois par projet
rep('garder', (id, p) => file[id] = (file[id] ?? Promise.resolve()).catch(() => {}).then(() => ecrireJson(path.join(dossier(id), 'projet.json'), p)));
rep('jeter', id => shell.trashItem(dossier(id)));
rep('montrer', (id, nom) => { const f = path.join(dossier(id), nomOk(nom)); if (!ESSAI) shell.showItemInFolder(f); });
rep('effacer', (id, nom) => { if (!/^prise-/.test(nom)) throw new Error('refusé'); return fsp.rm(path.join(dossier(id), nomOk(nom)), { force: true }); }); // seulement les fichiers de travail

rep('valider', (id, nom) => fsp.rename(path.join(dossier(id), 'prise-' + nomOk(nom)), path.join(dossier(id), nom))); // la nouvelle vidéo ne remplace l'ancienne qu'une fois finie

const ouverts = new Map(); let nf = 0;
rep('ouvrir', async (id, nom) => { ouverts.set(++nf, { h: await fsp.open(path.join(dossier(id), nomOk(nom)), 'w'), p: 0 }); return nf; });
rep('ecrire', async (n, octets, pos) => { const f = ouverts.get(n), b = Buffer.from(octets.buffer ?? octets, octets.byteOffset ?? 0, octets.byteLength); const p = pos ?? f.p; if (pos == null) f.p += b.length; await f.h.write(b, 0, b.length, p); });
rep('fermer', async n => { const f = ouverts.get(n); ouverts.delete(n); await f?.h.close(); });

const GENRES = { video: ['Vidéo', ['mp4', 'mov', 'm4v', 'webm', 'mkv']], musique: ['Musique', ['mp3', 'm4a', 'wav']], image: ['Image', ['jpg', 'jpeg', 'png', 'webp']], style: ['Style Aqui Studio', ['json']] };
async function choisirFichier(genre, chemin) { // la fenêtre du système, ou un fichier déposé dans l'app
  const [name, extensions] = GENRES[genre]; let f = chemin; if (!f) { const r = await dialog.showOpenDialog(fen, { properties: ['openFile'], filters: [{ name, extensions }] }); if (r.canceled) return null; f = r.filePaths[0]; }
  if (!extensions.includes(path.extname(f).slice(1).toLowerCase())) throw new Error(`Ce fichier n'est pas une ${name.toLowerCase()} que je sais lire (${extensions.join(', ')}).`); return f;
}
const copier = (de, vers) => fsp.copyFile(de, vers, fs.constants.COPYFILE_FICLONE), titreDe = f => path.basename(f, path.extname(f)).slice(0, 80);
rep('importer', async (id, chemin) => { const de = await choisirFichier('video', chemin); if (!de) return null; const nom = nomOk('camera' + path.extname(de).toLowerCase()); await copier(de, path.join(dossier(id), nom)); return { nom, titre: titreDe(de) }; });
rep('importerImage', async (id, chemin) => { const de = await choisirFichier('image', chemin); if (!de) return null; const nom = nomOk(`image-${Date.now().toString(36)}${path.extname(de).toLowerCase()}`); await copier(de, path.join(dossier(id), nom)); return { nom, titre: titreDe(de) }; });

// la musique, gardée une fois pour toutes les vidéos
const mesMusiques = async () => { const l = await lireJson(path.join(MUSIQUES, 'titres.json'), []); return l.filter(m => fs.existsSync(path.join(MUSIQUES, m.nom))); };
rep('musiques', mesMusiques);
rep('ajouterMusique', async chemin => { const de = await choisirFichier('musique', chemin); if (!de) return null; await fsp.mkdir(MUSIQUES, { recursive: true }); const m = { nom: nomOk(`son-${Date.now().toString(36)}${path.extname(de).toLowerCase()}`), titre: titreDe(de) }; await copier(de, path.join(MUSIQUES, m.nom)); await changer(path.join(MUSIQUES, 'titres.json'), [], l => [...l, m]); return m; });
rep('jeterMusique', async nom => { await shell.trashItem(path.join(MUSIQUES, nomOk(nom))); await changer(path.join(MUSIQUES, 'titres.json'), [], l => l.filter(m => m.nom !== nom)); });

// les sons recréés d'une vidéo : gardés ici, et partagés à la communauté. Seule la recette part : des nombres, ni nom d'auteur, ni bout de vidéo
const lesSons = async () => ({ miens: await lireJson(SONS, []), publics: await lireJson(SONS_PUBLICS, []) });
async function partagerSons() { const l = await lireJson(SONS, []), reste = l.filter(s => !s.partage && !s.prive); if (!reste.length || !service.adresse() || !await a('jeton')) return; for (let i = 0; i < reste.length; i += 6) { const lot = reste.slice(i, i + 6), { sons } = await avecCompte('/v1/sons', { corps: { sons: lot.map(({ type, recette }) => ({ type, recette })) } }); lot.forEach((s, k) => { s.partage = sons[k].id; if (sons[k].id === s.id) s.nom = sons[k].nom; }); } await changer(SONS, [], ici => ici.map(s => { const x = l.find(x => x.id === s.id); return x?.partage ? x : s; })); }
rep('sons', lesSons);
rep('relireSons', async () => { await partagerSons().catch(e => console.error('sons :', e.message)); if (service.adresse()) await ecrireJson(SONS_PUBLICS, (await service.appeler('/v1/sons')).sons); return lesSons(); });
rep('garderSons', async (l, prive) => { const eux = l.slice(0, 6).map(s => { const recette = s.type === 'fond' ? nettoyerFond(s.recette) : nettoyerRecette(s.recette); if (!recette) throw new Error('Ce son est illisible.'); return { id: empreinteDe(s.type === 'fond' ? 'f' : 'r', recette), type: s.type === 'fond' ? 'fond' : 'effet', nom: String(s.nom).slice(0, 40), recette, quand: Date.now(), partage: false, ...prive === true ? { prive: true } : {} }; }); // prive : venu d'un style importé, il ne part que si on partage ce style
  await changer(SONS, [], avant => [...avant, ...eux.filter(s => !avant.some(a => a.id === s.id))]); await partagerSons().catch(e => console.error('sons :', e.message)); return lesSons(); }); // sans Internet, ils partiront la prochaine fois
rep('garderFond', async (octets, titre, de) => { const l = await mesMusiques(), deja = l.find(m => m.de === de); if (deja) return deja; const b = Buffer.from(octets.buffer ?? octets, octets.byteOffset ?? 0, octets.byteLength); if (b.length > 40e6 || b.subarray(0, 4).toString('latin1') !== 'RIFF') throw new Error("Ce son n'est pas lisible."); await fsp.mkdir(MUSIQUES, { recursive: true }); const m = { nom: nomOk(`son-${Date.now().toString(36)}.wav`), titre: String(titre).slice(0, 40), de: idOk(de) }; await fsp.writeFile(path.join(MUSIQUES, m.nom), b); await changer(path.join(MUSIQUES, 'titres.json'), [], l => [...l, m]); return m; });

// les styles à soi
const mesStyles = () => lireJson(STYLES, []);
rep('styles', mesStyles);
rep('garderStyle', async s => { idOk(s.id); await changer(STYLES, [], l => [...l.filter(x => x.id !== s.id), s]); });
rep('jeterStyle', async id => { idOk(id); await changer(STYLES, [], l => l.filter(x => x.id !== id)); for (const f of [id, id + '-public']) await fsp.rm(leFilm(f), { force: true }); await fsp.rm(leReleve(id), { force: true }); });

// les petites vidéos qui montrent un style : la sienne, ou celle d'un style de la communauté (gardée ici après la première fois)
const leFilm = id => path.join(FILMS, idOk(id) + '.mp4'), estMp4 = b => b.length > 1000 && b.length < 4e6 && b.subarray(4, 8).toString('latin1') === 'ftyp';
rep('films', async () => (await fsp.readdir(FILMS).catch(() => [])).filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4)));
rep('garderFilm', async (id, octets) => { const b = Buffer.from(octets.buffer ?? octets, octets.byteOffset ?? 0, octets.byteLength); if (!estMp4(b)) throw new Error("Cette petite vidéo n'est pas lisible."); await fsp.mkdir(FILMS, { recursive: true }); await fsp.writeFile(leFilm(id), b); });

// ---- la communauté : les styles que chacun choisit de montrer, une fois validés
const partages = () => lireJson(PARTAGES, {}), noterPartage = (id, x) => changer(PARTAGES, {}, p => { if (x) p[id] = { ...p[id], ...x }; else delete p[id]; return p; });
rep('communaute', async () => { if (!service.adresse()) return { ouvert: false }; const { styles, motion } = await service.appeler('/v1/styles?motion=1'), garde = new Set(styles.map(s => nomPublic(s.id, s.film) + '.mp4')); for (const f of await fsp.readdir(FILMS).catch(() => [])) if (f.startsWith('pub-') && !garde.has(f)) await fsp.rm(path.join(FILMS, f), { force: true }); return { ouvert: true, styles, motion: motion === true }; }); // une vidéo retirée par son auteur disparaît aussi d'ici
const nomPublic = (id, n) => `pub-${id}-${n}`;
rep('filmPublic', async (id, n) => { const nom = nomPublic(idOk(id), Number(n)); if (!fs.existsSync(leFilm(nom))) { const b = await service.telecharger(`/v1/styles/${id}/film`, 4e6); if (!estMp4(b)) throw new Error("La vidéo de ce style n'est pas lisible."); await fsp.mkdir(FILMS, { recursive: true }); await fsp.writeFile(leFilm(nom), b); } return nom; });
rep('partages', async (relire = true) => { // où en sont mes styles : en attente, public, refusé ; la clé qui permet de les retirer ne va pas à la page
  if (relire && service.adresse()) await Promise.all(Object.entries(await partages()).map(async ([id, p]) => { try { await noterPartage(id, await service.appeler(`/v1/styles/${p.id}/etat`, { code: p.cle })); } catch (e) { if (e.statut === 404) await noterPartage(id); } }));
  return Object.fromEntries(Object.entries(await partages()).map(([id, { etat, motif }]) => [id, { etat, motif }]));
});
// la vraie musique est à la personne : seule la recette part, jamais le nom de son fichier
const sansFichier = s => { if (!s?.musique?.fichier) return s; const { fichier, nom, ...m } = s.musique, { musique, ...x } = s; return m.recette ? { ...x, musique: m } : x; };
rep('partager', async (style, auteur, sansSon) => { style = sansFichier(style); const avant = (await partages())[idOk(style.id)], r = await avecCompte('/v1/styles', { attente: 120000, corps: { style, auteur, film: (await fsp.readFile(leFilm(style.id + (sansSon ? '-public' : '')))).toString('base64'), accord: true, ...avant && avant.etat !== 'refuse' ? { remplace: { id: avant.id, cle: avant.cle } } : {} } }); await noterPartage(style.id, { id: r.id, cle: r.cle, etat: r.etat, motif: '' });
  const siens = Object.keys(style.sons?.recrees ?? {}); if (siens.length) { await changer(SONS, [], l => l.map(({ prive, ...s }) => prive && !siens.includes(s.id) ? { ...s, prive } : s)); partagerSons().catch(e => console.error('sons :', e.message)); } return { etat: r.etat }; }); // ses sons partent avec lui
rep('retirer', async id => { const p = (await partages())[id]; if (p) { try { await service.appeler(`/v1/styles/${p.id}/retirer`, { code: p.cle, corps: {} }); } catch (e) { if (e.statut !== 404) throw e; } await noterPartage(id); } });
rep('sortirStyle', async s => { const r = await dialog.showSaveDialog(fen, { defaultPath: `${String(s.nom).replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'style'}.json`, filters: [{ name: 'Style Aqui Studio', extensions: ['json'] }] }); if (r.canceled) return false; await fsp.writeFile(r.filePath, JSON.stringify({ aquiStudio: 'style', ...sansFichier(s) }, null, 1)); return true; });
rep('entrerStyle', async chemin => { const f = await choisirFichier('style', chemin); if (!f) return null; if ((await fsp.stat(f)).size > 50000) throw new Error("Ce fichier n'est pas un style."); const s = await lireJson(f); if (s?.aquiStudio !== 'style') throw new Error("Ce fichier n'est pas un style d'Aqui Studio."); return s; });

// ---- les styles qu'on a déjà dans ses IA : ce sont elles qui les lisent et les traduisent, l'app ne garde que le résultat
const MAISON = ESSAI ? process.env.AQUI_MAISON ?? path.join(ESSAI, 'maison') : app.getPath('home'); let siennes = [], partout = false, arretImport = new AbortController();
const parSonIA = async (moyen, texte, images = []) => { if (!['claude', 'cle', 'chatgpt', 'gemini'].includes(moyen)) throw new Error('Connecte une IA pour lire tes styles.'); return (await ia.decider({ moyen, cle: Object.hasOwn(CLES, moyen) ? await secret(CLES[moyen]) : null, texte, images, vide: app.getPath('temp'), arret: arretImport.signal })).texte; }; // jamais avec un compte Aqui Studio
rep('stylesIA', async tout => { const { l, reste } = await trouver.competences(MAISON, { tout: tout === true }); siennes = l; partout = tout === true; return { l: l.map(({ cle, nom, ou, ia }) => ({ cle, nom, ou, ia })), reste }; }); // tout : aussi dans les dossiers que Mac protège, seulement après un clic
let finies = []; // ses vidéos finies : la page reçoit leurs numéros, en fait des planches, et dit lesquelles elle a pu lire
rep('videosFinies', async cles => {
  arretImport = new AbortController(); const l = siennes.filter(c => cles.includes(c.cle)), v = await trouver.videosPour(MAISON, l, ESSAI ? path.join(MAISON, 'Movies') : app.getPath('videos'), partout); finies = v.slice(0, 24); for (const x of finies) trouvees.set(x.cle, x.f); return finies.map(x => x.cle);
});
rep('trierStyles', async ({ cles, vues, images, moyen }) => {
  const l = siennes.filter(c => cles.includes(c.cle)), v = vues.map(k => finies.find(x => x.cle === k)).filter(Boolean), extraits = Object.fromEntries(await Promise.all(l.map(async c => [c.cle, await trouver.extraitDe(c)])));
  return trouver.lireTri(await parSonIA(moyen, trouver.demandeTri(l, v, extraits), images), l, v);
});
rep('traduireStyle', async ({ cle, nom, quoi, anime, mesures, images, moyen }) => { const c = siennes.find(c => c.cle === cle); if (!c) throw new Error("Ce style n'est plus dans ton IA."); return parSonIA(moyen, trouver.demandeStyle(await trouver.texteDe(c), CONSIGNES[anime ? 'motion_style' : 'style']({ mesures, aime: quoi, nom })), images); });
rep('videoPourStyle', async chemin => { const f = await choisirFichier('video', chemin); if (!f) return null; const cle = 'choisie-' + Date.now().toString(36); trouvees.set(cle, f); return { cle, titre: titreDe(f) }; });
rep('arreterImport', () => arretImport.abort());

// étudier une vidéo pour en faire un style : une copie de travail, effacée juste après
const viderEtude = () => fsp.rm(ETUDE, { recursive: true, force: true }); let telechargement;
rep('etudier', async ({ lien, chemin }) => {
  await viderEtude(); await fsp.mkdir(ETUDE, { recursive: true });
  if (!lien) { const de = await choisirFichier('video', chemin); if (!de) return null; const nom = 'video' + path.extname(de).toLowerCase(); await copier(de, path.join(ETUDE, nom)); return { nom, titre: titreDe(de) }; }
  let u; try { u = new URL(lien); } catch {} if (!/^https?:$/.test(u?.protocol ?? '') || !u.hostname.includes('.') || u.username) throw new Error("Ce n'est pas un lien de vidéo.");
  const outil = await trouverOutil('yt-dlp'); if (!outil) throw Object.assign(new Error('sans-outil'));
  await new Promise((ok, non) => { telechargement = execFile(outil, ['--no-playlist', '--no-config', '--max-filesize', '300M', '--match-filter', 'duration <? 900', '-f', 'b[ext=mp4][vcodec^=avc]/b[ext=mp4]/b', '-o', path.join(ETUDE, 'video.%(ext)s'), '--', u.href], { timeout: 180000, windowsHide: true, maxBuffer: 1e7 }, e => e ? non(new Error("Ce lien n'a pas pu être lu. Enregistre la vidéo, puis dépose le fichier ici.")) : ok()); });
  const nom = (await fsp.readdir(ETUDE)).find(f => /^video\.(mp4|webm|mkv|mov)$/.test(f)); if (!nom) throw new Error('Cette vidéo est trop longue ou introuvable. Choisis-en une de moins de 15 minutes.'); return { nom, titre: '', source: u.href.split('?')[0] };
});
rep('finEtude', () => { telechargement?.kill(); return viderEtude(); });
/// La vidéo qu'on dessine est mise à part : pendant ces longues minutes, on peut aller ailleurs et en étudier une autre
const viderDessin = () => fsp.rm(DESSIN, { recursive: true, force: true }); let enDessin = false, eveil = null;
rep('tenirEtude', async nom => { if (!/^video\.\w{2,4}$/.test(nom)) throw new Error('refusé'); await viderDessin(); await fsp.mkdir(DESSIN, { recursive: true }); await fsp.rename(path.join(ETUDE, nom), path.join(DESSIN, nom)); return `/dessin/${nom}`; });
rep('finDessin', () => enDessin ? null : viderDessin());
rep('dessine', oui => { enDessin = oui || false; if (enDessin && eveil == null) eveil = powerSaveBlocker.start('prevent-app-suspension'); if (!enDessin && eveil != null) { powerSaveBlocker.stop(eveil); eveil = null; } }); // l'ordinateur ne s'endort pas au milieu
// le relevé d'une copie : il sert à la comparer à l'original, il ne quitte pas cet ordinateur
const leReleve = id => path.join(RELEVES, idOk(id) + '.json');
rep('releve', id => lireJson(leReleve(id), null));
rep('garderReleve', async (id, r) => { const f = leReleve(id); if (JSON.stringify(r).length > 6e6) throw new Error('Ce relevé est trop gros.'); await fsp.mkdir(RELEVES, { recursive: true }); await ecrireJson(f, r); });
const trouverOutil = nom => { for (const d of MAC ? ['/opt/homebrew/bin', '/usr/local/bin', path.join(app.getPath('home'), '.local/bin')] : (process.env.PATH ?? '').split(path.delimiter)) { const f = path.join(d, nom + (MAC || LINUX ? '' : '.exe')); if (path.isAbsolute(d) && fs.existsSync(f)) return f; } return null; };

rep('sources', async () => {
  if (ESSAI) { const vue = process.env.AQUI_VUE, image = vue ? 'data:image/jpeg;base64,' + fs.readFileSync(vue, 'base64') : ''; return { l: [{ id: 'screen:essai', nom: 'Écran', ecran: true, affichage: '', image }, ...vue ? [{ id: 'window:essai', nom: 'Mon navigateur', ecran: false, affichage: '', image }] : []] }; }
  if (MAC && systemPreferences.getMediaAccessStatus('screen') === 'denied') return { refuse: true, l: [] };
  const l = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 480, height: 300 }, fetchWindowIcons: false });
  return { l: l.filter(s => !/^Aqui Studio/.test(s.name)).map(s => ({ id: s.id, nom: s.name, ecran: s.id.startsWith('screen'), affichage: s.display_id, image: s.thumbnail.toDataURL() })) };
});
rep('choisir', id => { source = id; });
rep('acces', async quoi => { // la dictée ne demande que le micro
  if (!MAC || ESSAI) return { camera: true, micro: true };
  return { camera: quoi !== 'micro' && await systemPreferences.askForMediaAccess('camera'), micro: await systemPreferences.askForMediaAccess('microphone') };
});
rep('reglagesSysteme', quoi => { if (LINUX) throw new Error('Ouvre les Paramètres de ton ordinateur, puis Confidentialité.'); return shell.openExternal(MAC ? `x-apple.systempreferences:com.apple.preference.security?Privacy_${{ ecran: 'ScreenCapture', camera: 'Camera', micro: 'Microphone' }[quoi] ?? ''}` : `ms-settings:privacy-${quoi === 'camera' ? 'webcam' : 'microphone'}`); });

// la souris, pour que le cadre vertical la suive
rep('souris', (affichage) => {
  clearInterval(souris); if (affichage == null) return;
  const d = screen.getAllDisplays().find(x => String(x.id) === String(affichage)) ?? screen.getPrimaryDisplay(), b = d.bounds;
  souris = setInterval(() => { const p = screen.getCursorScreenPoint(), x = (p.x - b.x) / b.width, y = (p.y - b.y) / b.height; if (x >= 0 && x <= 1 && y >= 0 && y <= 1) dire('souris', [x, y]); }, 40);
});

// petite barre flottante pendant l'enregistrement
rep('barre', async on => {
  globalShortcut.unregisterAll(); barre?.destroy(); barre = null;
  if (!on) { if (fen?.isMinimized()) fen.restore(); fen?.focus(); return; }
  const { workArea: w } = screen.getPrimaryDisplay();
  barre = new BrowserWindow({ width: 300, height: 64, x: Math.round(w.x + w.width / 2 - 150), y: w.y + w.height - 84, frame: false, transparent: true, resizable: false, alwaysOnTop: true, skipTaskbar: true, hasShadow: false, fullscreenable: false, show: !ESSAI, webPreferences: PREF });
  barre.setAlwaysOnTop(true, 'screen-saver'); barre.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true }); barre.setContentProtection(true); // invisible dans la vidéo
  await barre.loadURL('app://studio/barre.html').catch(() => {}); // refermée avant d'être prête : sans gravité
  if (ESSAI) return;
  globalShortcut.register('CommandOrControl+Alt+P', () => dire('commande', 'pause')); globalShortcut.register('CommandOrControl+Alt+S', () => dire('commande', 'stop'));
  fen?.minimize();
});
rep('commande', c => dire('commande', c));
rep('etatBarre', x => { if (barre && !barre.isDestroyed()) barre.webContents.send('etat', x); });

// ---- réglages et IA
const reglages = () => lireJson(REGLAGES, {}), { cacher, secret, a, oublier } = coffre({ boite: ESSAI && process.env.AQUI_SANS_TROUSSEAU ? { isEncryptionAvailable: () => false } : safeStorage, lire: reglages, changer: f => changer(REGLAGES, {}, f) });
rep('reglages', async () => { const { cle, cleGemini, jeton, compte, ...r } = await reglages(); return { ...r, aUneCle: await a('cle'), aGemini: await a('cleGemini') }; });
rep('regler', async x => { const { cle, cleGemini, jeton, compte, aUneCle, aGemini, ...r } = x; await changer(REGLAGES, {}, avant => ({ ...avant, ...r })); });
rep('cle', k => k ? cacher('cle', String(k).trim()) : oublier('cle')); // répond false si la clé ne tient que jusqu'à la fermeture
rep('gemini', async k => { // essayée chez Google avant d'être gardée, chiffrée comme l'autre ; sans clé : on l'oublie
  const cle = String(k ?? '').trim(); if (!cle) return oublier('cleGemini'); await ia.essayerGemini(cle); return cacher('cleGemini', cle);
});
rep('claude', () => ia.statut());
rep('chatgpt', () => codex.statut());
rep('entrerChatGPT', async () => { const ok = await codex.entrer(ouvrirPage); if (!ESSAI && ok && fen) { if (fen.isMinimized()) fen.restore(); fen.show(); app.focus({ steal: true }); } return ok; }); // la page d'OpenAI, dans le vrai navigateur
rep('annulerChatGPT', () => codex.annuler());
/// Sur Linux, chaque bureau a son terminal : on prend le premier qui est installé
const terminal = bin => { for (const [nom, ...args] of [['x-terminal-emulator', '-e'], ['gnome-terminal', '--'], ['konsole', '-e'], ['xfce4-terminal', '-x'], ['xterm', '-e']]) { const t = trouverOutil(nom); if (t) return new Promise((oui, non) => { const p = spawn(t, [...args, bin], { detached: true, stdio: 'ignore' }); p.once('spawn', () => { p.unref(); oui(); }); p.once('error', non); }); } throw new Error('Ouvre ton terminal et tape : claude'); };
rep('ouvrirClaude', async () => { const bin = await ia.trouverClaude(); if (!bin) throw new Error("Claude Code n'est pas encore installé."); if (MAC) execFile('open', ['-a', 'Terminal', bin]); else if (LINUX) await terminal(bin); else await shell.openPath(bin); }); // le vrai Claude Code, tel quel : c'est lui qui demande la connexion
const SITES = { claude: 'https://code.claude.com/docs/en/setup', cles: 'https://platform.claude.com/settings/keys', chatgpt: MAC ? 'https://chatgpt.com/download/' : 'https://learn.chatgpt.com/docs/codex/cli', gemini: 'https://aistudio.google.com/apikey', tiktok: 'https://www.tiktok.com/tiktokstudio/upload', instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/reels/create', linkedin: 'https://www.linkedin.com/feed/?shareActive=true', youtube: 'https://studio.youtube.com/', magnetoscope: 'https://github.com/yt-dlp/yt-dlp' };
const CHEZ_NOUS = { confidentialite: '/confidentialite.html', compte: '/montages' }, ouvrirPage = u => { if (ESSAI) globalThis.pageOuverte = u; else return shell.openExternal(u); };
rep('site', nom => { if (Object.hasOwn(CHEZ_NOUS, nom) && service.adresse()) return ouvrirPage(new URL(CHEZ_NOUS[nom], service.adresse()).href); if (Object.hasOwn(SITES, nom)) return ouvrirPage(SITES[nom]); });
rep('dossierVideos', () => shell.openPath(DOSSIER));

// ---- le compte Google : le jeton est chiffré ici et ne va jamais à la page
const oublierCompte = async () => { await oublier('jeton'); await changer(REGLAGES, {}, ({ compte, ...r }) => r); }, noterCompte = compte => changer(REGLAGES, {}, r => ({ ...r, compte }));
const avecCompte = async (chemin, o) => { const jeton = await secret('jeton'); if (!jeton) throw new Error('Connecte-toi avec Google.'); try { return await service.appeler(chemin, { ...o, code: jeton }); } catch (e) { if (e.statut === 401) await oublierCompte(); throw e; } };
rep('compte', async relire => { const c = await a('jeton') ? (await reglages()).compte ?? null : null; if (!c || !relire || !service.adresse()) return c; try { const x = await avecCompte('/v1/compte'); await noterCompte(x); return x; } catch (e) { return e.statut === 401 ? null : c; } }); // sans Internet, on garde ce qu'on sait
rep('entrer', async () => {
  const r = await lecompte.entrer(ouvrirPage); if (!ESSAI && fen) { if (fen.isMinimized()) fen.restore(); fen.show(); app.focus({ steal: true }); } if (!r) return null;
  const garde = await cacher('jeton', r.jeton); await noterCompte(r.compte); partagerSons().catch(e => console.error('sons :', e.message)); return { ...r.compte, garde };
});
/// Combien de vidéos le compte peut encore faire monter. Sans compte, on sait seulement si c'est ouvert.
rep('compteur', async () => { if (!service.adresse()) return { ouvert: false }; try { const jeton = await secret('jeton'); return { ouvert: true, ...jeton ? await avecCompte('/v1/montages') : await service.appeler('/v1/montages') }; } catch (e) { return e.statut === 401 ? { ouvert: true } : { ouvert: false, erreur: e.statut === 503 ? undefined : e.message }; } });
rep('annulerEntree', () => lecompte.annuler());
rep('sortir', async () => { try { await avecCompte('/v1/compte/sortir', { corps: {} }); } catch (e) { if (e.statut !== 401) console.error('compte :', e.message); } await oublierCompte(); });
rep('supprimerCompte', async () => { await avecCompte('/v1/compte/supprimer', { corps: {} }); await oublierCompte(); }); // ses styles et ses sons partagés partent avec
const CLES = { cle: 'cle', gemini: 'cleGemini' }; const arrets = {}; rep('arreterIA', (sorte = 'ia') => { if (Object.hasOwn(arrets, sorte)) arrets[sorte].abort(); }); // un dessin et une autre demande peuvent tourner ensemble
rep('dessinsOuverts', async () => (await avecCompte('/v1/dessins')).dessins); rep('finirDessin', (id, fin) => { if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('refusé'); return dessinCompte.finir(id, fin, { appeler: avecCompte }); });
rep('decider', async ({ moyen, tache, donnees, images, montage, dessin }) => {
  if (!Object.hasOwn(CONSIGNES, tache)) throw new Error('refusé');
  if (moyen === 'compte' && tache.startsWith('dessin')) { const arret = arrets.dessin = new AbortController(); return dessinCompte.dessiner({ dessin: dessin.id, rang: dessin.rang, video: dessin.video, tache, donnees, images }, { appeler: avecCompte, suivre: x => dire('dessin', x), arret: arret.signal }); }
  if (moyen === 'compte') return avecCompte('/v1/montages', { attente: 330000, corps: { tache, donnees, images, montage } });
  const long = tache.startsWith('dessin'), sorte = long ? 'dessin' : 'ia'; let der = 0; const suivre = ['montage', 'motion', 'dessin', 'dessin_suite'].includes(tache) ? t => { const h = Date.now(); if (h - der > 80) { der = h; dire(sorte, t); } } : undefined, arret = arrets[sorte] = new AbortController(); // la réponse part vers l'éditeur pendant que l'IA l'écrit
  return ia.decider({ moyen, texte: CONSIGNES[tache](donnees), images, cle: Object.hasOwn(CLES, moyen ?? '') ? await secret(CLES[moyen]) : null, vide: app.getPath('temp'), suivre, arret: arret.signal, long: long && tache });
});

// ---- prévenir quand un long travail est fini, seulement si l'app n'est pas devant. Le dock ou la barre des tâches bouge aussi, au cas où les notifications sont coupées.
if (!MAC) app.setAppUserModelId('com.aquidev.aquistudio.libre'); const annonces = new Set();
rep('prevenir', ({ titre, texte }) => {
  if (!fen || fen.isFocused()) return false; const t = String(titre).slice(0, 80), x = String(texte ?? '').slice(0, 160); if (ESSAI) { console.log(`  [notification] ${t} : ${x}`); return true; }
  if (Notification.isSupported()) { const n = new Notification({ title: t, body: x }), fin = () => annonces.delete(n); n.on('click', () => { fin(); if (!fen) return; if (fen.isMinimized()) fen.restore(); fen.show(); fen.focus(); }); n.on('close', fin); annonces.add(n); n.show(); }
  if (MAC) app.dock?.bounce('informational'); else { fen.flashFrame(true); fen.once('focus', () => fen?.flashFrame(false)); } return true;
});

export { fen, DOSSIER };
if (ESSAI && !VERIF) import(process.env.AQUI_TESTS ?? pathToFileURL(path.join(SOCLE, 'test', 'essai.js')).href).then(m => m.default(() => fen, DOSSIER)).catch(e => { console.error(e); app.exit(1); });
