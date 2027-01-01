// Essais dans la vraie app, fenêtre cachée : AQUI_ESSAI=<dossier vide> AQUI_SCENARIO=prise|import npx electron .
import { app } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
const dodo = ms => new Promise(r => setTimeout(r, ms));

export default async function essai(fenetre, DOSSIER) {
  while (!fenetre() || fenetre().webContents.isLoading()) await dodo(100);
  const w = fenetre().webContents, js = code => w.executeJavaScript(`(async()=>{${code}})()`, true), S = process.env.AQUI_ESSAI, t0 = Date.now();
  const fautes = []; w.on('console-message', e => { if (/(Reference|Type|Syntax|Range)Error/.test(e.message)) fautes.push(e.message); if (!/Security Warning/.test(e.message)) console.log(`  [page] ${e.message}`.slice(0, 600)); });
  const dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a), photo = async nom => fs.writeFileSync(path.join(S, nom + '.png'), (await w.capturePage()).toPNG());
  const attendre = async (cond, s = 60) => { for (const f = Date.now() + s * 1000; Date.now() < f; await dodo(150)) if (await js(`return !!(${cond})`)) return; await photo('bloque'); throw new Error('attente trop longue : ' + cond + ' ; avis : ' + await js(`return document.querySelector('#avis').textContent`)); };
  try { const [lm, hm] = (process.env.AQUI_ECRAN ?? '').split('x').map(Number); if (hm) fenetre().setMaximumSize(lm, hm); /* un petit écran, comme chez GitHub */ fenetre().setSize(1280, 840); await attendre('window.aqui && document.querySelector("#neuf, .bienvenue")'); if (!/^(bienvenue|maj)/.test(process.env.AQUI_SCENARIO)) await js(`if (document.querySelector('.bienvenue')) { Object.assign(aqui.E.reg, { accueilli: true }); await studio.regler({ accueilli: true }); await aqui.accueil(); }`); await js(`window.essai = {}; window.essaiRapide = true; new MutationObserver(() => { const t = document.querySelector('#avis').textContent; if (/before init|is not a|undefined|null \\(|not defined/.test(t)) console.error('TypeError affichée : ' + t); }).observe(document.querySelector('#avis'), { childList: true, characterData: true, subtree: true });`); await (await import(process.env.AQUI_FICHIER ?? `./${process.env.AQUI_SCENARIO}.js`)).default({ js, dire, photo, attendre, dodo, DOSSIER, S, w }); if (fautes.length) throw new Error('erreur dans la page : ' + fautes[0]); dire('BON'); app.exit(0); }
  catch (e) { dire('RATÉ', e.message, e.stack?.split('\n')[1]); await photo('rate').catch(() => {}); app.exit(1); }
}
