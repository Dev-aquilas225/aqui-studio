// Le vrai serveur, sans rien y changer : la communauté s'ouvre, et « Mon IA » dit si le compte peut déjà monter
import assert from 'node:assert/strict';
export default async ({ js, dire, photo, attendre, dodo }) => {
  await js(`await aqui.aller('styles'); [...document.querySelectorAll('button')].find(b => b.textContent.startsWith('Communauté')).click()`); await dodo(2500); const c = await js(`return document.querySelector('main').innerText`); dire('communauté', c.replace(/\n+/g, ' | ').slice(0, 200)); assert.doesNotMatch(c, /ouvre bientôt/); await photo('e-communaute');
  await js(`await aqui.aller('claude', 'compte')`); await dodo(2000); const m = await js(`return document.querySelector('main').innerText`); dire('montages', m.replace(/\n+/g, ' | ').slice(0, 300)); await photo('e-montages');
};
