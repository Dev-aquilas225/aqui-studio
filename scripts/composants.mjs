// Copie dans l'app les seuls fichiers dont la page a besoin (au lieu de plusieurs centaines de Mo de modules).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), M = path.join(R, 'node_modules'), V = path.join(R, 'src', 'vendor'), O = 'onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify';
fs.mkdirSync(V, { recursive: true });
for (const [n, de] of Object.entries({ 'mediabunny.mjs': 'mediabunny/dist/bundles/mediabunny.min.mjs', 'transformers.mjs': '@huggingface/transformers/dist/transformers.min.js', 'ort-wasm-simd-threaded.asyncify.mjs': O + '.mjs', 'ort-wasm-simd-threaded.asyncify.wasm': O + '.wasm' })) fs.copyFileSync(path.join(M, de), path.join(V, n));
fs.copyFileSync(path.join(M, 'onnxruntime-web/dist/ort.webgpu.min.mjs'), path.join(R, 'src/ui/modeles/ort.mjs')); // la voix nette et les visages : même version que le moteur de vendor
// Linux n'écrit pas le son AAC tout seul : cet encodeur s'en charge, chargé seulement quand il manque (src/ui/medias.js)
const aac = fs.readFileSync(path.join(M, '@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.min.mjs'), 'utf8').replaceAll('from"mediabunny"', 'from"/vendor/mediabunny.mjs"'); if (aac.includes('from"mediabunny"') || !aac.includes('/vendor/mediabunny.mjs')) throw new Error("L'encodeur AAC a changé de forme."); fs.writeFileSync(path.join(R, 'src/ui/modeles/aac.mjs'), aac);
