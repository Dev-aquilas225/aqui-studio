// Whisper sur l'ordinateur, dans un fil à part. Le son ne sort jamais de la machine.
import { pipeline, env } from './vendor/transformers.mjs';
const MODELE = 'onnx-community/whisper-small_timestamped';
env.allowLocalModels = false; env.backends.onnx.wasm.wasmPaths = new URL('./vendor/', import.meta.url).href;
let p;
async function charger(appareil) {
  const vus = {};
  p ??= pipeline('automatic-speech-recognition', MODELE, { device: appareil, dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' },
    progress_callback: x => { if (x.status === 'progress' && x.total) { vus[x.file] = [x.loaded, x.total]; const v = Object.values(vus); postMessage({ type: 'telechargement', fait: v.reduce((s, a) => s + a[0], 0), total: v.reduce((s, a) => s + a[1], 0) }); } } });
  return p;
}
onmessage = async ({ data: { morceaux, appareil, chauffer, dictee } }) => {
  try {
    if (chauffer) { await charger(appareil); return postMessage({ type: 'pret' }); }
    if (dictee) return postMessage({ type: 'dit', texte: (await (await p)(dictee, { language: 'french', task: 'transcribe' })).text });
    const t = await charger(appareil), l = []; let n = 0;
    for (const { son, debut } of morceaux) {
      const r = await t(son, { language: 'french', task: 'transcribe', return_timestamps: 'word' });
      let neuf = true;
      for (const c of r.chunks ?? []) if (c.text.trim()) {
        const d = l.at(-1), fin = +(debut + (c.timestamp[1] ?? c.timestamp[0] + 0.3)).toFixed(2); // « aujourd'hui », « dis-moi » : un seul mot
        if (!neuf && (/^\s*['’\-?!:;,.…]/.test(c.text) || /['’]$/.test(d.mot))) { d.mot += (/^\s*[?!:;]/.test(c.text) ? ' ' : '') + c.text.trim(); d.fin = fin; continue; }
        neuf = false; l.push({ t: +(debut + c.timestamp[0]).toFixed(2), fin, mot: c.text.trim() });
      }
      postMessage({ type: 'avance', fait: ++n, total: morceaux.length });
    }
    postMessage({ type: 'fini', mots: l });
  } catch (e) { p = null; postMessage({ type: 'erreur', message: String(e?.message ?? e) }); }
};
