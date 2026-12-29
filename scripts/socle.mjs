// Ce qu'une mise à jour en un clic ne peut pas changer : Electron, les moteurs vidéo et voix, le module Anthropic, la porte d'entrée. Si l'un change, il faut un nouvel installateur.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
export const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const version = m => JSON.parse(fs.readFileSync(path.join(R, 'node_modules', m, 'package.json'))).version, h = crypto.createHash('sha256');
h.update(version('electron') + '|' + version('@anthropic-ai/sdk')); for (const f of ['src/depart.js', 'src/ouverture.js', ...fs.readdirSync(path.join(R, 'src/vendor')).filter(f => f[0] !== '.').sort().map(f => 'src/vendor/' + f)]) h.update(f).update(fs.readFileSync(path.join(R, f)));
export const socle = h.digest('hex').slice(0, 16); fs.writeFileSync(path.join(R, 'src/socle.json'), JSON.stringify({ socle }));
