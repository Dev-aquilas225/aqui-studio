// « Aqui Studio --verifier=resultat.json » : sans rien montrer, l'app installée fabrique une petite vidéo et note ce que cet ordinateur sait faire.
import fs from 'node:fs'; import * as ia from './ia.js';
const PAGE = `(async () => {
  const M = await import('/vendor/mediabunny.mjs'), T = await import('/vendor/transformers.mjs'), w = await fetch('/vendor/ort-wasm-simd-threaded.asyncify.wasm');
  const r = { page: !!document.querySelector('#neuf, .bienvenue'), polices: (await document.fonts.load('900 20px Poppins')).length > 0, ecoute: !!T.pipeline && w.ok, isolee: crossOriginIsolated, carteGraphique: !!await navigator.gpu?.requestAdapter().catch(() => null) };
  for (const c of ['avc', 'vp9']) r['ecrit_' + c] = await M.canEncodeVideo(c, { width: 1080, height: 1920, bitrate: 12e6 }); r.ecrit_aac = await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 }); r.ecrit_opus = await M.canEncodeAudio('opus', { numberOfChannels: 1, sampleRate: 48000, bitrate: 192000 });
  r.lit_hevc = (await VideoDecoder.isConfigSupported({ codec: 'hvc1.1.6.L153.B0', codedWidth: 2160, codedHeight: 3840 }).catch(() => ({}))).supported === true;
  const toile = new OffscreenCanvas(1080, 1920), x = toile.getContext('2d'), o = new M.Output({ format: new M.Mp4OutputFormat(), target: new M.BufferTarget() }), s = new M.CanvasSource(toile, { codec: 'avc', bitrate: 12e6 }); o.addVideoTrack(s, { frameRate: 30 }); await o.start();
  const t = performance.now(); for (let i = 0; i < 60; i++) { x.fillStyle = 'hsl(' + i * 6 + ' 60% 50%)'; x.fillRect(0, 0, 1080, 1920); await s.add(i / 30, 1 / 30); } await o.finalize(); r.video = { octets: o.target.buffer.byteLength, imagesParSeconde: Math.round(60000 / (performance.now() - t)) };
  const l = new M.Input({ source: new M.BufferSource(o.target.buffer), formats: M.ALL_FORMATS }); r.video.duree = await l.computeDuration(); return r;
})()`;
export async function verifier(fen, app) {
  const arg = process.argv.find(a => a.startsWith('--verifier')), fichier = arg.split('=')[1]; let r;
  try { r = await Promise.race([fen.webContents.executeJavaScript(PAGE), new Promise((_, n) => setTimeout(() => n(new Error('trop long')), 60000))]); r.bon = r.page && r.polices && r.ecoute && r.isolee && r.ecrit_avc && r.video.octets > 1000 && Math.abs(r.video.duree - 2) < 0.1; } catch (e) { r = { bon: false, erreur: String(e?.message ?? e) }; }
  r = { version: globalThis.depart.version, socle: globalThis.depart.socle, installee: app.isPackaged, systeme: `${process.platform} ${process.arch} ${process.getSystemVersion()}`, ...r, claudeCode: !!await ia.trouverClaude() };
  const s = JSON.stringify(r, null, 1); console.log(s); if (fichier) fs.writeFileSync(fichier, s); app.exit(r.bon ? 0 : 1);
}
