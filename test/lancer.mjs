// Lance un essai dans la vraie app, dans un dossier neuf, fenêtre cachée sur Mac (Windows et Linux la montrent, sinon elle ne se dessine presque plus) : npm run essai -- pages
// Ni ta caméra, ni ton micro, ni ton compte Claude ne servent : un faux Claude répond à la place (test/faux-claude.mjs).
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import electron from 'electron';
const R = path.resolve(import.meta.dirname, '..'), SEULS = ['prise', 'pages', 'banque', 'bienvenue', 'confirmer', 'entete', 'editer', 'menu', 'aide', 'son', 'gemini', 'chatgpt', 'details', 'motion', 'libre', 'copie'], noms = process.argv.slice(2), aFaire = noms.length ? noms : SEULS, rates = [];
for (const nom of aFaire) {
  if (!/^[\w-]+$/.test(nom) || !fs.existsSync(path.join(R, 'test', nom + '.js'))) { console.error(`Pas d'essai « ${nom} » dans test/`); process.exit(1); }
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'aqui-essai-')); console.log(`\n${nom} (${dossier})`);
  const code = await new Promise(fini => {
    const p = spawn(electron, ['.', ...(process.env.AQUI_OPTIONS ?? '').split(' ').filter(Boolean)], { cwd: R, stdio: 'inherit', env: { ...process.env, AQUI_ESSAI: dossier, AQUI_SCENARIO: nom, AQUI_CLAUDE: process.env.AQUI_CLAUDE ?? path.join(R, 'test', 'faux-claude.mjs'), AQUI_CODEX: process.env.AQUI_CODEX ?? 'non' } });
    const limite = +process.env.AQUI_MINUTES || 3, trop = setTimeout(() => { console.error(`Trop long : arrêté après ${limite} minutes.`); p.kill(); }, limite * 60000); p.on('error', e => { console.error(e.message); clearTimeout(trop); fini(1); }); p.on('exit', c => { clearTimeout(trop); fini(c ?? 1); });
  });
  if (code) { console.error(`${nom} : raté. Une image de l'écran est dans ${dossier}`); rates.push(nom); }
}
if (rates.length) { console.error(`\nRatés : ${rates.join(', ')}`); process.exit(1); }
