import { icone, duree } from './outils.js';
const q = s => document.querySelector(s); let enPause = null;
const montrer = p => { if (p === enPause) return; enPause = p; q('#pause').innerHTML = icone(p ? 'lecture' : 'pause'); q('#pause').setAttribute('aria-label', p ? 'Reprendre' : 'Pause'); document.body.classList.toggle('en-pause', p); };
montrer(false); q('#stop').innerHTML = icone('stop');
q('#pause').onclick = () => studio.commande('pause'); q('#stop').onclick = () => studio.commande('stop');
studio.quand('etat', ({ t, pause }) => { q('#temps').textContent = duree(t); montrer(pause); });
