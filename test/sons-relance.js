// Au prochain démarrage (même dossier, sans serveur) : le style retrouve ses sons, la page Sons montre ce qui était connu
import assert from 'node:assert/strict';
export default async ({ js, dire, photo, dodo }) => {
  const s = (await js('return await studio.styles()'))[0]; assert.ok(await js(`const { infos } = await import('/effets.js'); return aqui.E.perso.length === 1 && Object.keys(${JSON.stringify(s.sons.recrees)}).every(k => infos(k))`), 'encore connus');
  await js(`await aqui.aller('styles')`); await dodo(1200); await photo('r1-styles'); await js(`await aqui.aller('sons', 'effets')`); await dodo(700); await photo('r2-effets'); const n = await js(`return document.querySelectorAll('.effet').length`); dire(n, 'effets sans Internet'); assert.equal(n, 11);
  await js(`await aqui.aller('ajuster', aqui.E.perso[0])`); await dodo(900); assert.match(await js(`return document.querySelector('#s-coupe').selectedOptions[0].textContent`), /Boum/);
};
