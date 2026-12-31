import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { nettoyerVoix, LARGEURS } from '../src/ui/voix.js';
const R = path.resolve(import.meta.dirname, '..'), ort = await import('onnxruntime-web/wasm'); ort.env.wasm.wasmPaths = pathToFileURL(path.join(R, 'node_modules/onnxruntime-web/dist/')).href; ort.env.wasm.numThreads = 1;
const niveau = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] ** 2; return 10 * Math.log10(s / (b - a) + 1e-12); };
let g = 1; const hasard = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 2147483648 - 1; };
test('sans réseau, le son ressort identique, sans décalage', async () => {
  const neutre = { enc: { run: async f => ({ emb: { n: f.feat_erb.dims[2] } }) }, erb: { run: async f => ({ m: { data: new Float32Array(f.emb.n * 32).fill(1) } }) }, df: { run: async f => { const d = new Float32Array(f.emb.n * 960); for (let i = 4; i < d.length; i += 10) d[i] = 1; return { coefs: { data: d } }; } } };
  for (const n of [1, 479, 48000, 100003]) { const x = Float32Array.from({ length: n }, () => 0.5 * hasard()), y = await nettoyerVoix(x, { ort, reseaux: neutre, garde: 0, bloc: 60 }); assert.equal(y.length, n); let e = 0; for (let i = 0; i < n; i++) e = Math.max(e, Math.abs(x[i] - y[i])); assert.ok(e < 1e-5, `${n} : ${e}`); } assert.equal(LARGEURS.reduce((a, b) => a + b), 481);
});
test('un souffle continu disparaît, un long silence ne casse rien', async () => {
  const lire = n => ort.InferenceSession.create(new Uint8Array(fs.readFileSync(path.join(R, 'src/ui/modeles', n + '.onnx')))), [enc, erb, df] = [await lire('voix-enc'), await lire('voix-erb'), await lire('voix-df')];
  const sr = 48000, x = Float32Array.from({ length: 5 * sr }, (_, i) => i < 2 * sr ? 0.05 * hasard() : 0), y = await nettoyerVoix(x, { ort, reseaux: { enc, erb, df } }); assert.ok(y.every(Number.isFinite)); const avant = niveau(x, sr, 2 * sr), apres = niveau(y, sr, 2 * sr); assert.ok(avant - apres > 20, `${avant.toFixed(1)} puis ${apres.toFixed(1)} dB`); assert.ok(niveau(y, 3 * sr, 5 * sr) < -80);
});
