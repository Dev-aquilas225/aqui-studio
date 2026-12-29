// L'atelier des sons, à part : écouter une vidéo et composer un fond prend une à cinq secondes, l'app ne doit pas se figer.
import { recreer, BORDS } from './recreer.js'; import { mesurerFond, nettoyerFond, composer } from './fond.js';
onmessage = async ({ data: { son, coupes, fond } }) => {
  try {
    if (fond) { const { g, d } = composer(nettoyerFond(fond)); return postMessage({ g, d }, [g.buffer, d.buffer]); }
    const { effets, image } = await recreer(son, coupes, f => { if (f) postMessage({ avance: f }); }); postMessage({ effets, fond: nettoyerFond(mesurerFond(son, image, BORDS)) });
  } catch (e) { postMessage({ erreur: e.message }); }
};
