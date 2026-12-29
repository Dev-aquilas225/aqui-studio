// Whisper dans l'app : le modèle se télécharge la première fois. Compare avec une transcription connue. AQUI_SANS_GPU=1 pour le mode sans carte graphique
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER, w }) => {
  const id = 'vraie-prise', f = path.join(DOSSIER, id, 'projet.json'), p = JSON.parse(fs.readFileSync(f)), connus = p.mots; delete p.mots; p.coupes = p.plans = p.animations = undefined; fs.writeFileSync(f, JSON.stringify(p));
  await js(`await studio.regler({ modele: true, ia: 'claude', profil: 'Développeur web, tutoriels tech et IA' })`); w.reload(); await dodo(1500); await attendre('window.aqui && document.querySelector("#neuf")'); await js(`window.essai = {}; window.essaiSansGpu = ${!!process.env.AQUI_SANS_GPU}; await aqui.montage('${id}')`); await attendre('window.essai?.p');
  const t = Date.now(), iv = setInterval(async () => dire(await js(`return document.querySelector('.voile b')?.textContent + ' ' + (document.querySelector('.voile .jauge i')?.style.width ?? '')`).catch(() => '')), 8000);
  try { await js('await essai.transcrire()'); } finally { clearInterval(iv); }
  const mots = await js('return essai.p().mots'); dire('écouté en', ((Date.now() - t) / 1000).toFixed(0), 's,', mots.length, 'mots (connus :', connus.length + ')'); dire(mots.map(m => m.mot).join(' '));
  const net = m => m.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), ecarts = []; let j = 0; for (const m of mots) { const k = connus.slice(j, j + 12).findIndex(x => net(x.mot) === net(m.mot) && Math.abs(x.t - m.t) < 1.5); if (k >= 0) { ecarts.push(Math.abs(connus[j + k].t - m.t)); j += k + 1; } } ecarts.sort((a, b) => a - b);
  dire('mots retrouvés', ecarts.length, '; écart de temps médian', ecarts[ecarts.length >> 1]?.toFixed(2), 's ; 9 sur 10 sous', ecarts[Math.floor(ecarts.length * 0.9)]?.toFixed(2), 's'); await js('essai.montrer("coupe")'); await photo('ecoute'); assert.ok(ecarts.length > connus.length * 0.5);
};
