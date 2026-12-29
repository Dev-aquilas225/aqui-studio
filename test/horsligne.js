// Sans Internet, la communauté montre quand même les six styles de l'app. À lancer avec AQUI_SERVEUR=http://127.0.0.1:1
import assert from 'node:assert/strict';
export default async ({ js, photo, attendre, dodo }) => {
  await js(`await aqui.aller('communaute')`); await attendre(`document.querySelector('.bandeau')`, 15); await js(`document.querySelector('.bandeau').scrollIntoView()`); await dodo(600); await photo('hors-ligne');
  assert.equal(await js(`return document.querySelectorAll('.styles [data-id]').length`), 6); assert.match(await js(`return document.querySelector('.bandeau').textContent`), /Réessayer/);
};
