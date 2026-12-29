// Chaque page du menu, avec une photo ; le pare-feu de la page doit rester muet
import assert from 'node:assert/strict';
export default async ({ js, dire, photo, attendre, dodo }) => {
  await photo('1-accueil'); for (const [i, k] of ['styles', 'sons', 'claude', 'profil', 'reglages', 'ajouter'].entries()) { await js(`await aqui.aller('${k}')`); await dodo(k === 'claude' ? 3500 : 1600); await photo(`${i + 2}-${k}`); dire(k, await js(`return document.querySelector('#haut').textContent.trim() + ' | ' + document.querySelector('#avis').className`)); }
  const deja = await js('return (await studio.styles()).length'); await js(`await aqui.aller('styles')`); await dodo(300); await js(`document.querySelector('[data-id=editorial]').querySelector('[data-a=regler]').click()`); await dodo(1500); await photo('8-ajuster');
  await js(`const s = document.querySelector('#textes'); s.value = 'karaoke'; s.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#nom').value = 'Mon jaune'; document.querySelector('#nom').dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('.pied button')].at(-1).click()`); await dodo(900);
  const r = await js('return { perso: await studio.styles(), choisi: (await studio.reglages()).style }'); const x = r.perso.find(s => s.id === r.choisi); assert.equal(r.perso.length, deja + 1); assert.equal(x.nom, 'Mon jaune'); assert.equal(x.textes, 'karaoke'); await photo('9-styles-perso');
};
