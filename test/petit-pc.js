// L'écoute sans carte graphique, sur une vidéo courte (projet « telephone »)
import assert from 'node:assert/strict';
export default async ({ js, dire, attendre }) => {
  await js(`window.essai = {}; window.essaiSansGpu = true; await aqui.montage('telephone')`); await attendre('window.essai?.p'); const t = Date.now(); await js('delete essai.p().mots; await essai.transcrire()');
  const [m, d] = await js('return [essai.p().mots, essai.p().duree]'); dire(d.toFixed(0), 's de vidéo écoutées en', ((Date.now() - t) / 1000).toFixed(0), 's :', m.map(x => x.mot).join(' ')); assert.ok(m.length > 20);
};
