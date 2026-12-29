// La lecture de l'aperçu : elle avance, saute les coupes, garde l'écran calé sur le visage
import assert from 'node:assert/strict';
export default async ({ js, dire, attendre, dodo }) => {
  await js(`await aqui.montage('vraie-prise')`); await attendre('window.essai?.p');
  await js(`window.images = 0; (function f() { images++; requestAnimationFrame(f); })(); const c = essai.p().coupes[0]; essai.aller(c.debut - 1.2); essai.jouer(true)`); let r;
  for (let i = 0; i < 12; i++) { await dodo(700); r = await js(`return { t: essai.temps(), c: essai.p().coupes[0], images, v: essai.videos.map(v => [v.currentTime.toFixed(2), v.paused, v.seeking, v.readyState, v.error?.message]) }`); dire(r.t.toFixed(2), r.images, JSON.stringify(r.v)); if (r.t > r.c.fin + 1) break; }
  assert.ok(r.t >= r.c.fin, 'la lecture saute la coupe'); assert.ok(Math.abs(r.v[0][0] - r.v[1][0]) < 0.4, 'écran calé');
};
