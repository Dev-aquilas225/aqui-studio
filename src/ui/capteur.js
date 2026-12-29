// Enregistre à part du reste de l'app : une page lente ou réduite ne fait pas sauter la prise.
// L'écran, le visage et la voix suivent la même horloge ; la voix n'est jamais jetée, même si l'ordinateur rame.
import * as M from './vendor/mediabunny.mjs';
const heure = () => performance.timeOrigin + performance.now();
let depart = Infinity, arret = Infinity, pauses = [], parole, voies = [], sorties = [], tic, perdues = 0;

// heure de l'ordinateur -> temps de la prise, en secondes ; rien avant le départ ni pendant une pause
function temps(h) {
  if (h < depart || h > arret) return null; let t = h - depart;
  for (const [a, b] of pauses) { if (h >= a && h < b) return null; if (h >= b) t -= b - a; }
  return t / 1000;
}
const codecVideo = async (width, height) => { for (const c of ['avc', 'vp9', 'vp8']) if (await M.canEncodeVideo(c, { width, height, bitrate: 12e6 })) return c; throw new Error("Cet ordinateur ne sait pas enregistrer de la vidéo."); };

function film(flux, source) {
  const r = flux.getReader(); let ecart = Infinity, dernier, vu = -1, file = Promise.resolve(), attente = 0;
  const poser = (f, t) => {
    if (t == null || t < vu + 0.004) return; if (attente > 7) { perdues++; return; }
    vu = t; attente++; const s = new M.VideoSample(f.clone(), { timestamp: t }); file = file.then(() => source.add(s)).finally(() => { s.close(); attente--; }); file.catch(echec);
  };
  const v = {
    partir: () => dernier && poser(dernier, 0), // un écran immobile n'envoie rien : on part de sa dernière image
    relancer: () => { const t = temps(heure()); if (dernier && t != null && t - vu > 0.9) poser(dernier, t); },
    finir: async t => { if (dernier) poser(dernier, Math.max(vu + 0.03, t)); r.cancel().catch(() => {}); await file; dernier?.close(); },
  };
  v.boucle = (async () => { for (;;) { const { value: f, done } = await r.read(); if (done) return; const h = f.timestamp / 1000; if (depart === Infinity || ecart === Infinity) ecart = Math.min(ecart, heure() - h); dernier?.close(); dernier = f; poser(f, temps(h + ecart)); } })(); v.boucle.catch(echec);
  return v;
}
// La voix est poussée par la page, jamais demandée morceau par morceau : sinon le retard pris au démarrage ne se rattrape pas.
function voix(source) {
  let ecart = Infinity, bout = null, vu = 0, file = Promise.resolve();
  return {
    entrer(d) {
      const h = d.timestamp / 1000; if (depart === Infinity || ecart === Infinity) ecart = Math.min(ecart, heure() - h);
      vu = h + ecart; let t = temps(vu); if (t == null) return d.close(); if (bout != null && Math.abs(t - bout) < 0.08) t = bout; else if (bout != null && t < bout) return d.close();
      const s = new M.AudioSample(d); s.setTimestamp(t); bout = t + s.duration; file = file.then(() => source.add(s)).finally(() => s.close()); file.catch(echec);
    },
    async finir() { for (let i = 0; i < 100 && vu < arret; i++) await new Promise(r => setTimeout(r, 20)); await file; }, // jusqu'au dernier mot, 2 s au plus
  };
}
let dit; const echec = e => { if (!dit) { dit = true; postMessage({ type: 'erreur', message: String(e?.message ?? e) }); } };
const sortie = nom => new M.Output({ format: new M.MkvOutputFormat({ appendOnly: true }), target: new M.StreamTarget(new WritableStream({ write: c => { const d = c.data.slice(); postMessage({ type: 'octets', nom, data: d }, [d.buffer]); } })) });
const reglage = async (w, h) => ({ codec: await codecVideo(w || 1920, h || 1080), bitrate: 12e6, keyFrameInterval: 1, latencyMode: 'realtime', sizeChangeBehavior: 'contain' });

const ordres = {
  async preparer({ camera, micro, ecran, tailles }) {
    const a = sortie('camera');
    if (camera) { const s = new M.VideoSampleSource(await reglage(...tailles.camera)); a.addVideoTrack(s); voies.push(film(camera, s)); }
    if (micro) { const s = new M.AudioSampleSource({ codec: 'opus', bitrate: 192000 }); a.addAudioTrack(s); voies.push(parole = voix(s)); }
    sorties.push(a); if (ecran) { const b = sortie('ecran'), s = new M.VideoSampleSource(await reglage(...tailles.ecran)); b.addVideoTrack(s); voies.push(film(ecran, s)); sorties.push(b); }
    await Promise.all(sorties.map(s => s.start())); postMessage({ type: 'pret' });
  },
  son({ d }) { parole ? parole.entrer(d) : d.close(); },
  partir() { depart = heure(); voies.forEach(v => v.partir?.()); tic = setInterval(() => voies.forEach(v => v.relancer?.()), 300); postMessage({ type: 'parti', heure: depart }); },
  pause() { pauses.push([heure(), Infinity]); }, reprendre() { const p = pauses.at(-1); if (p?.[1] === Infinity) p[1] = heure(); },
  async finir() {
    const fin = heure(), p = pauses.at(-1); if (p?.[1] === Infinity) p[1] = Infinity; const t = temps(p?.[1] === Infinity ? p[0] - 1 : fin) ?? 0; clearInterval(tic);
    await new Promise(r => setTimeout(r, 120)); arret = fin; // le temps que les dernières images arrivent
    const r = await Promise.allSettled(voies.map(v => v.finir(t))), f = await Promise.allSettled(sorties.map(s => s.finalize())), e = [...r, ...f].find(x => x.status === 'rejected');
    postMessage({ type: 'fini', perdues, erreur: e && String(e.reason?.message ?? e.reason) });
  },
};
onmessage = ({ data: { ordre, ...x } }) => Promise.resolve(ordres[ordre](x)).catch(echec);
