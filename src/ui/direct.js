// L'IA monte sous tes yeux : l'éditeur reste ouvert, et chaque décision s'y pose au moment où elle l'écrit.
// Ce qu'on voit ici est un aperçu. Le vrai montage vient toujours de la réponse entière, relue par montage.js.
import { q } from './base.js'; import { garderMain } from './places.js'; import { icone, aigle, ech, el, duree } from './outils.js';
import { nettoyer } from './montage.js'; import { PARLE } from './styles.js'; import { lireEnCours, gestes, actuels, retraits, etat } from './gestes.js';

const CHAMPS = ['coupes', 'plans', 'animations', 'bruits', 'forts', 'moments', 'mots', 'carteTitre', 'miniature'];
const FAIT = { coupe: 'Il coupe', plan: 'Il choisit les plans', texte: 'Il pose les textes', mots: 'Il relit tes mots', moment: 'Il ajoute des effets', son: 'Il pose les bruits', miniature: 'Il prépare la miniature', legendes: 'Il écrit tes légendes', retrait: 'Il corrige' };
const TEMPS = { coupe: 1000, plan: 800, texte: 950, moment: 800, son: 900 }, temps = g => TEMPS[g.genre] ?? 650;
let ecoute = null; studio.quand('ia', t => ecoute?.(t));

/// ed : ce que l'éditeur prête (n, p, mt, refaire, regarder, eclat). arreter : absent si on ne peut plus revenir en arrière.
export function direct(ed, titre, { retouche = false, arreter } = {}) {
  const { n, p } = ed, col = q('.colonne', n), scene = q('.scene', n), piste = q('.piste', n), base = {};
  const v = el(`<div class="direct"><div class="tete">${aigle()}<div><b></b><small></small></div></div><div class="jauge"><i></i></div><ol class="fil" aria-label="Ce que fait l'IA"></ol></div>`), main = el(`<span class="patte" aria-hidden="true">${aigle()}</span>`), fil = q('.fil', v), sous = q('small', v);
  // l'en-tête porte les comptes et l'arrêt ; à droite, il ne reste que ce que l'aigle fait
  const haut = q('#haut'), tableau = el(`<div class="comptes" aria-label="Ce que l'IA a fait">${[['manges', 'avalées'], ['textes', 'texte'], ['plans', 'plan'], ['sons', 'son']].map(([k, t]) => `<span><b data-c="${k}">0</b><i>${t}</i></span>`).join('')}</div>`), bouton = el('<button class="gros petit calme stopper" hidden></button>'); haut.classList.add('en-direct'); q('.modes', haut).after(tableau); haut.append(bouton);
  col.classList.add('en-direct'); col.append(v); piste.append(main); piste.inert = true; const champ = q('input', haut); if (champ) champ.disabled = true;
  let s = null, file = [], fini = false, saute = false, vivant = true, rendu = false, tour = 0, parties = new Set(), images = [], ctx, boucle = null, reveil = () => {}, vite = () => {};
  const vus = new Set(), faits = new Set(), pause = ms => saute ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); vite = () => { clearTimeout(t); r(); }; });
  const dire = t => { const b = q('.tete b', v); if (b.textContent !== t) b.textContent = t; }, avance = x => { q('.jauge i', v).style.width = Math.min(100, x * 100) + '%'; };
  const mener = t => { const c = q('canvas', piste); main.style.left = c.offsetLeft + Math.min(1, t / p.duree) * c.clientWidth + 'px'; };
  const comptes = () => { const mt = ed.mt(), x = { manges: Math.round(p.duree - mt.duree) + ' s', textes: mt.anims.length + mt.blocs.length, plans: (p.plans ?? []).length, sons: mt.sons.length }; for (const b of tableau.querySelectorAll('[data-c]')) { const t = String(x[b.dataset.c]); if (b.textContent !== t) { b.textContent = t; if (b.dataset.c !== 'manges') b.nextSibling.textContent = b.dataset.c.slice(0, x[b.dataset.c] > 1 ? undefined : -1); b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); } } };
  const carte = g => { const c = el(`<li class="geste g-${g.genre}"><i>${icone(g.icone)}</i><span><b>${ech(g.titre)}</b>${g.note ? `<small>${ech(g.note)}</small>` : ''}</span>${g.t != null ? `<time>${duree(g.t)}</time>` : ''}</li>`); fil.prepend(c); while (fil.children.length > 60) fil.lastChild.remove(); };
  bouton.onclick = () => { if (fini) { saute = true; vite(); } else { bouton.disabled = true; dire("J'arrête"); arreter?.(); } }; const agir = t => { bouton.hidden = !t; if (t) bouton.textContent = t; };
  dire(titre); mener(0); comptes(); if (arreter) agir('Arrêter');

  function montrer(g) {
    faits.add(g.cle); Object.assign(p, etat(s, faits, base, images)); ed.refaire(); dire(FAIT[g.genre]); sous.textContent = '';
    scene.classList.toggle('coupee', g.genre === 'coupe'); main.classList.toggle('croque', g.genre === 'coupe');
    if (g.t != null) { ed.regarder(g.t + (g.genre === 'plan' ? 0.4 : 0.05), g.genre === 'texte' ? 1.6 : 0); ed.eclat(g); mener(g.t); if (g.genre === 'coupe') setTimeout(() => vivant && mener(g.fin), 240); }
    carte(g); comptes();
  }
  async function derouler() {
    while (vivant) {
      const g = file.shift(); if (g) { montrer(g); const reste = file.reduce((x, y) => x + temps(y), temps(g)); await pause(temps(g) * (fini ? Math.min(1, 6000 / reste) : file.length > 4 ? 0.7 : 1)); continue; } // la réponse est là : 6 secondes au plus pour tout montrer
      if (fini) return; scene.classList.remove('coupee'); main.classList.remove('croque'); if (parties.has('miniature')) dire(FAIT.legendes); await new Promise(r => { reveil = r; });
    }
  }
  const suivre = texte => {
    const r = ctx && lireEnCours(texte); if (!r) return; let x; try { x = nettoyer(r.d, ctx); } catch { return; } if (retouche) Object.assign(x, garderMain(base, x, r.d)); // ce qui a été fait à la main ne bouge pas, même en direct
    if (retouche && !x.bruits) x.bruits = base.bruits ?? null; s = x; parties = r.fini;
    const l = gestes(x, r.fini).filter(g => !g.cle.startsWith('forts') || PARLE.includes(ed.mt().style.textes)), neufs = l.filter(g => !vus.has(g.cle)); if (retouche && fini) neufs.unshift(...retraits(actuels(base), l)); for (const g of neufs) vus.add(g.cle); file.push(...neufs);
    if (file.length) { tour++; boucle ??= derouler(); reveil(); }
  };
  const w = { v, dire, avance: x => { avance(x); if (!ctx && q('.tete b', v).textContent === "L'aigle écoute") mener(x * p.duree); },
    /// En attendant sa première décision, l'aigle parcourt la prise, phrase après phrase
    async lire(phrases, contexte) {
      ctx = contexte; for (const k of CHAMPS) base[k] = p[k]; // le projet tel qu'il est maintenant, une fois ses mots écoutés
      if (retouche) for (const g of actuels(p)) { vus.add(g.cle); faits.add(g.cle); }
      else { images = (p.animations ?? []).filter(a => a.type === 'image'); Object.assign(p, { coupes: [], plans: [], animations: images, forts: [], moments: [], bruits: (p.bruits ?? []).filter(b => b.mien), mots: p.mots.map(({ fort, ...m }) => m) }); delete p.carteTitre; ed.refaire(); comptes(); const t = Math.round(p.duree - ed.mt().duree); if (t) carte({ genre: 'silence', icone: 'ciseaux', t: null, titre: `${t} s de silence avalées`, note: '' }); ecoute = suivre; }
      const ici = ++tour; for (let i = 0; vivant && ici === tour; i++) { const f = phrases[i % phrases.length], t = f.mots.map(m => m.mot).join(' '); ed.regarder(f.debut + 0.2, 0); mener(f.debut); sous.textContent = `« ${t.length > 74 ? t.slice(0, 73).trimEnd() + '…' : t} »`; await pause(700); }
    },
    /// Toute la réponse est là : on montre ce qui reste, puis on rend le projet comme il était. L'éditeur pose alors le vrai montage.
    async conclure(texte) { fini = true; ecoute = null; suivre(texte); avance(1); tour++; reveil(); agir('Passer'); bouton.disabled = false; if (boucle) await boucle; agir(''); w.rendre(); },
    rendre() { ecoute = null; if (rendu || !ctx) return; rendu = true; for (const k of CHAMPS) if (base[k] === undefined) delete p[k]; else p[k] = base[k]; ed.refaire(); },
    fin() { vivant = false; tour++; vite(); reveil(); w.rendre(); ed.regarder(null); scene.classList.remove('coupee'); col.classList.remove('en-direct'); haut.classList.remove('en-direct'); tableau.remove(); bouton.remove(); v.remove(); main.remove(); piste.inert = false; if (champ) champ.disabled = false; } };
  return w;
}
