// Enregistrer l'écran, le visage et la voix. Chaque seconde part sur le disque : si l'ordinateur s'éteint, la prise n'est pas perdue.
import { ranger, ouvrirVideo, url } from './medias.js';

export async function appareils() {
  const l = await navigator.mediaDevices.enumerateDevices(), t = k => l.filter(d => d.kind === k && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => ({ id: d.deviceId, nom: d.label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '') }));
  return { cameras: t('videoinput'), micros: t('audioinput') };
}
export const ouvrirCamera = ({ camera, micro }) => navigator.mediaDevices.getUserMedia({
  video: camera ? { deviceId: { ideal: camera }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } : false,
  audio: micro ? { deviceId: { ideal: micro }, echoCancellation: false, noiseSuppression: true, autoGainControl: false } : false });

export async function ouvrirEcran(id) { await studio.choisir(id); return navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false }); }

export class Prise {
  constructor({ camera, ecran, affichage }) { Object.assign(this, { camera, ecran, affichage, curseur: [], pauseTotale: 0, pauseA: 0, file: {}, n: {} }); this.attentes = {}; }
  recevoir(type) { return new Promise((ok, non) => { this.attentes[type] = ok; this.nul = non; }); }
  // à faire pendant le compte à rebours : les horloges se calent
  async preparer() {
    const t = (f, k) => f?.getTracks().find(t => t.kind === k), v = t(this.camera, 'video'), a = t(this.camera, 'audio'), e = t(this.ecran, 'video'), lire = (x, maxBufferSize) => x && new MediaStreamTrackProcessor({ track: x, maxBufferSize }).readable;
    const taille = x => { const s = x?.getSettings() ?? {}; return [s.width, s.height]; }, flux = { camera: lire(v, 4), ecran: lire(e, 4) };
    this.fil = new Worker('capteur.js', { type: 'module' }); this.fil.onerror = x => { this.nul?.(new Error(x.message)); this.surErreur?.(new Error(x.message)); };
    this.fil.onmessage = ({ data: m }) => {
      if (m.type === 'octets') this.file[m.nom] = (this.file[m.nom] ?? Promise.resolve()).then(() => studio.ecrire(this.n[m.nom], m.data)).catch(e => { this.panne ??= e; this.surErreur?.(e); });
      else if (m.type === 'erreur') { this.panne ??= new Error(m.message); this.nul?.(this.panne); this.surErreur?.(this.panne); } else this.attentes[m.type]?.(m);
    };
    this.noms = ['camera', ...e ? ['ecran'] : []]; this.tampon = { flux, micro: a, tailles: { camera: taille(v), ecran: taille(e) } };
  }
  async ouvrir(id) { // les fichiers, puis l'enregistreur
    this.id = id; for (const k of this.noms) this.n[k] = await studio.ouvrir(id, `prise-${k}.mkv`);
    const pret = this.recevoir('pret'), { flux, micro, tailles } = this.tampon; this.fil.postMessage({ ordre: 'preparer', ...flux, micro: !!micro, tailles }, Object.values(flux).filter(Boolean)); await pret;
    if (micro) { const r = new MediaStreamTrackProcessor({ track: micro, maxBufferSize: 1000 }).readable.getReader(); (async () => { for (;;) { const { value: d, done } = await r.read(); if (done) return; this.fil.postMessage({ ordre: 'son', d }, [d]); } })().catch(e => { this.panne ??= e; this.surErreur?.(e); }); }
  }
  async demarrer(surErreur) {
    this.surErreur = surErreur; const p = this.recevoir('parti'); this.fil.postMessage({ ordre: 'partir' }); this.debut = (await p).heure;
    for (const f of [this.camera, this.ecran]) for (const t of f?.getTracks() ?? []) t.addEventListener('ended', () => surErreur(null)); // fenêtre fermée, caméra débranchée : on garde ce qui est fait
    if (this.ecran && this.affichage) { this.suivi = true; await studio.souris(this.affichage); }
  }
  get heure() { return performance.timeOrigin + performance.now(); }
  get temps() { return ((this.pauseA || this.heure) - this.debut - this.pauseTotale) / 1000; }
  souris([x, y]) { if (this.suivi && !this.pauseA) this.curseur.push([+this.temps.toFixed(2), +x.toFixed(4), +y.toFixed(4)]); }
  pause() { if (this.pauseA) { this.pauseTotale += this.heure - this.pauseA; this.pauseA = 0; } else this.pauseA = this.heure; this.fil.postMessage({ ordre: this.pauseA ? 'pause' : 'reprendre' }); return !!this.pauseA; }
  async arreter() {
    await studio.souris(null); this.surErreur = null; const f = this.recevoir('fini'); this.fil.postMessage({ ordre: 'finir' });
    const r = await Promise.race([f, new Promise(ok => setTimeout(() => ok({ erreur: 'trop long' }), 20000))]).catch(e => ({ erreur: e.message })); // ce qui est sur le disque reste lisible
    if (r.erreur) console.error('fin de prise :', r.erreur); if (r.perdues) console.log('images sautées :', r.perdues); await Promise.all(Object.values(this.file)); for (const n of Object.values(this.n)) await studio.fermer(n); this.fermer();
    return { curseur: this.curseur };
  }
  fermer() { this.fil?.terminate(); for (const f of [this.camera, this.ecran]) f?.getTracks().forEach(t => t.stop()); }
}

// range la prise dans des fichiers propres ; sert aussi à récupérer une prise après une coupure
export async function finir(id, avance) {
  const p = await studio.lire(id), { fichiers, id: _, ...projet } = p, a = fichiers.includes('prise-ecran.mkv');
  if (fichiers.includes('prise-camera.mkv')) projet.camera = await ranger(id, 'prise-camera.mkv', 'camera', x => avance(x * (a ? 0.5 : 1)));
  if (a) projet.ecran = await ranger(id, 'prise-ecran.mkv', 'ecran', x => avance(0.5 + x / 2)).catch(e => { console.error(e); return null; });
  Object.assign(projet, await mesurer(id, projet)); delete projet.brut;
  await studio.garder(id, projet); for (const f of fichiers.filter(f => f.startsWith('prise-'))) await studio.effacer(id, f);
  return projet;
}
export async function mesurer(id, p) {
  const v = await ouvrirVideo(url(id, p.camera)); try { return { duree: await v.input.computeDuration(), visage: !!v.video }; } finally { v.input.dispose(); }
}
