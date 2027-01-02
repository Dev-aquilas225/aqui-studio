// L'atelier des sons, à part : écouter une vidéo et composer un fond prend une à cinq secondes, l'app ne doit pas se figer.
import { recreer, isoler, enMesure, BORDS } from './recreer.js'; import { mesurerFond, nettoyerFond, composer } from './fond.js';
onmessage = async ({ data: { son, coupes, fond, voix, deja } }) => {
  try {
    if (voix) return postMessage({ seuls: await isoler(son, voix, deja) });
    if (fond) { const { g, d } = composer(nettoyerFond(fond)); return postMessage({ g, d }, [g.buffer, d.buffer]); }
    const { effets, image } = await recreer(son, coupes, f => { if (f) postMessage({ avance: f }); }); const musique = mesurerFond(son, image, BORDS); postMessage({ effets: effets.filter(e => e.ou === 'coupe' || !enMesure(e.quand, musique?.bpm)), fond: nettoyerFond(musique), sol: musique?.sol }); // une batterie n'est pas un effet
  } catch (e) { postMessage({ erreur: e.message }); }
};
