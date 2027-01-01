// La piste d'« Éditer » : une ligne par genre de chose. On fait glisser, on tire les bords, on coupe, on zoome.
// Ici, tout est en secondes de la vidéo finale. Ce que les gestes changent dans le projet est dans edition.js.
import * as M from './vendor/mediabunny.mjs'; import { ouvrirVideo } from './medias.js'; import { icone, el, ech as propre, duree } from './outils.js'; import { PAS } from './silences.js';
const MARGE = 14, HAUT = { clip: 54 }, NORMAL = 26, ECHMAX = 260, AIMANT = 7;

/// ed : { duree() durée de la vidéo, lignes() → [{ genre, icone, nom, l: [{ cle, d, f, nom, glisse, bords, faible }] }], clips() → morceaux, db(), prise durée de la prise, choisie(), choisir(cle), debut(it), bouger(it, cote, dm) → rien, ou { d, f } pour ne montrer qu'une ombre, fini(it), aller(m), temps(), joue(), jouer(), scinder(), supprimer(), libre() }
export function ligne(ed) {
  const v = el(`<div class="table" aria-label="Piste d'édition"><div class="outils-table"><button class="rond jouer" aria-label="Lire">${icone('lecture')}</button><time></time><i class="trait"></i><button class="outil" data-a="scinder" title="Couper à l'endroit de la lecture (S)">${icone('ciseaux')}<span>Couper ici</span></button><button class="outil" data-a="supprimer" title="Supprimer ce qui est choisi (Suppr)" disabled>${icone('corbeille')}<span>Supprimer</span></button><span class="libre"></span><button class="rond petit" data-a="loin" aria-label="Voir plus large" title="Voir plus large">${icone('moins')}</button><input type="range" min="0" max="100" step="1" aria-label="Zoom de la piste"><button class="rond petit" data-a="pres" aria-label="Voir de plus près" title="Voir de plus près">${icone('plus')}</button></div><div class="corps"><div class="noms"></div><div class="glisse"><div class="contenu"><canvas class="regle"></canvas><div class="rangees"></div><i class="repere-piste" hidden></i><i class="tete"><b></b></i></div></div></div></div>`);
  const q = s => v.querySelector(s), defile = q('.glisse'), contenu = q('.contenu'), rangees = q('.rangees'), noms = q('.noms'), regle = q('.regle'), tete = q('.tete'), repere = q('.repere-piste'), zoom = q('input'), bande = el('<canvas class="pellicule"></canvas>');
  let ech = 0, sale = true, trait = true, geste = null, large = 0, vivant = true, vues = [], pasVue = 1, forme = 9 / 16, dernier = '';
  const X = m => MARGE + m * ech, mini = () => Math.max(2, (large - 2 * MARGE) / Math.max(1, ed.duree())), borne = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---- l'échelle
  const poserEch = (e, ancre = ed.temps()) => { const x = X(ancre) - defile.scrollLeft, m = mini(); ech = borne(e, Math.min(m, ECHMAX), ECHMAX); zoom.value = m >= ECHMAX ? 100 : 100 * Math.log(ech / m) / Math.log(ECHMAX / m); voir(); defile.scrollLeft = X(ancre) - borne(x, 0, large); };
  zoom.oninput = () => { const m = mini(); if (m < ECHMAX) poserEch(m * (ECHMAX / m) ** (zoom.value / 100)); }; const pas = k => poserEch(ech * k);
  defile.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); const r = defile.getBoundingClientRect(); poserEch(ech * Math.exp(-e.deltaY * 0.01), borne((e.clientX - r.left + defile.scrollLeft - MARGE) / ech, 0, ed.duree())); } else if (!e.deltaX && e.deltaY && v.querySelector('.corps').scrollHeight <= v.querySelector('.corps').clientHeight) defile.scrollLeft += e.deltaY; }, { passive: false });
  defile.addEventListener('scroll', () => { trait = true; });

  // ---- les lignes : deux choses au même moment se rangent l'une sous l'autre
  const ranger = l => { const r = []; for (const it of [...l].sort((a, b) => a.d - b.d)) { let k = r.findIndex(f => f <= it.d + 0.01); if (k < 0) k = r.length; r[k] = it.f; it.rang = k; } return Math.max(1, r.length); };
  const puce = (it, h) => `<button class="puce p-${it.genre}${it.faible ? ' faible' : ''}${it.glisse ? '' : ' fixe'}" data-cle="${propre(it.cle)}" aria-pressed="${it.cle === ed.choisie()}" title="${propre(it.titre ?? it.nom)}" style="left:${X(it.d).toFixed(1)}px;width:${Math.max({ clip: 3, son: 24 }[it.genre] ?? 12, (it.f - it.d) * ech - 2).toFixed(1)}px;top:${(it.rang ?? 0) * (NORMAL + 3)}px;height:${h}px">${it.bords?.includes('g') ? '<i class="bord" data-b="g"></i>' : ''}<span>${it.icone ? icone(it.icone) : ''}${it.genre === 'phrase' && (it.f - it.d) * ech < 34 ? '' : propre(it.nom)}</span>${it.bords?.includes('d') ? '<i class="bord" data-b="d"></i>' : ''}</button>`;
  let items = new Map();
  function voir() {
    sale = false; trait = true; const foyer = document.activeElement?.closest?.('.puce')?.dataset.cle, L = ed.lignes(); items = new Map(L.flatMap(x => x.l.map(it => [it.cle, it])));
    contenu.style.width = Math.max(large, X(ed.duree()) + MARGE) + 'px'; let html = '', n = '';
    for (const x of L) { const h = HAUT[x.genre] ?? NORMAL, r = x.genre === 'clip' ? 1 : ranger(x.l), H = r * (h + 3) - 3; n += `<span style="height:${H}px" title="${x.nom}">${icone(x.icone)}</span>`; html += `<div class="rangee r-${x.genre}" style="height:${H}px">${x.l.map(it => puce(it, h)).join('')}</div>`; }
    bande.remove(); rangees.innerHTML = html; noms.innerHTML = n; rangees.querySelector('.r-clip')?.prepend(bande); if (foyer) rangees.querySelector(`[data-cle="${CSS.escape(foyer)}"]`)?.focus({ preventScroll: true }); q('[data-a=supprimer]').disabled = !ed.choisie();
  }

  // ---- ce qui se dessine : les secondes, les images de la vidéo et la voix
  const toile = (c, h) => { const D = devicePixelRatio; c.style.width = large + 'px'; c.style.height = h + 'px'; if (c.width !== Math.round(large * D) || c.height !== Math.round(h * D)) { c.width = Math.round(large * D); c.height = Math.round(h * D); } const x = c.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, large, h); return x; };
  function dessiner() {
    trait = false; const s = defile.scrollLeft, D = ed.duree(), x = toile(regle, 20), saut = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find(k => k * ech >= 58) ?? 600; x.font = '600 10px Poppins, sans-serif'; x.textBaseline = 'middle';
    for (let t = Math.max(0, Math.floor((s - MARGE) / ech / saut) * saut); X(t) - s < large && t <= D + 0.01; t += saut) { const a = X(t) - s; x.fillStyle = '#b9b2a8'; x.fillRect(a, 13, 1, 7); x.fillText(t % 1 ? '' : duree(t), a + 4, 9); x.fillStyle = '#6a645c'; for (let k = 1; k < 5; k++) if (t + saut * k / 5 <= D) x.fillRect(a + saut * k / 5 * ech, 16, 1, 4); }
    const H = HAUT.clip, b = toile(bande, H), db = ed.db(), tw = Math.round(H * forme);
    for (const c of ed.clips()) {
      const a = X(c.m0) - s, z = X(c.m1) - s - 2; if (z < 0 || a > large) continue; b.save(); b.beginPath(); b.roundRect(a, 0, Math.max(2, z - a), H, 7); b.clip(); b.fillStyle = '#45413d'; b.fillRect(a, 0, z - a, H);
      if (vues.length) for (let k = Math.max(0, Math.floor(-a / tw)); a + k * tw < Math.min(z, large); k++) { const i = Math.min(vues.length - 1, Math.round((c.a + k * tw / ech) / pasVue)), im = vues[i] ?? vues.findLast((y, j) => y && j < i); if (im) b.drawImage(im, a + k * tw, 0, tw, H); }
      b.fillStyle = 'rgba(23,22,21,.62)'; b.fillRect(a, H - 20, z - a, 20); b.fillStyle = '#f3eee6';
      for (let y = Math.max(a, a + Math.ceil(-a / 4) * 4); y < Math.min(z, large); y += 4) { const i = Math.floor((c.a + (y - a) / ech) / PAS), j = Math.max(i + 1, Math.floor((c.a + (y + 4 - a) / ech) / PAS)); let m = -90; for (let u = i; u < j && u < db.length; u += Math.max(1, (j - i) >> 4)) m = Math.max(m, db[u]); const h = Math.max(1.5, Math.min(1, (m + 56) / 44) * 15); b.fillRect(y, H - 3 - h, 2, h); }
      b.restore();
    }
  }
  /// Les petites images de la vidéo, chargées une fois, tranquillement
  async function vignettes(adresse, total) {
    const n = Math.min(90, Math.max(4, Math.ceil(total / 1.5))); pasVue = total / n; let f; try {
      f = await ouvrirVideo(adresse); if (!vivant || !f.w || !await f.video.canDecode()) return; const t0 = await f.video.getFirstTimestamp(); forme = Math.min(1.78, f.w / f.h); const h = HAUT.clip * 1.5, w = Math.round(h * forme); let i = 0;
      for await (const s of new M.VideoSampleSink(f.video).samplesAtTimestamps(Array.from({ length: n }, (_, k) => t0 + Math.min(total - 0.1, k * pasVue)))) { if (s && vivant) { const c = new OffscreenCanvas(w, h); s.draw(c.getContext('2d'), 0, 0, w, h); vues[i] = c; trait = true; } s?.close(); i++; if (!vivant) return; await new Promise(r => setTimeout(r, 8)); }
    } catch (e) { console.warn('vignettes :', e.message); } finally { f?.input.dispose(); }
  }

  // ---- les gestes
  const aimanter = (it, cote, dm) => { // un bord se colle à la lecture, et au début ou à la fin des autres
    const points = [ed.temps(), ...(it.genre === 'clip' ? [] : [0, ed.duree(), ...[...items.values()].filter(x => x.cle !== it.cle && x.genre !== 'phrase' && x.genre !== 'son').flatMap(x => [x.d, x.f])])], bords = cote === 'g' ? [it.d] : cote === 'd' ? [it.f] : it.genre === 'son' ? [it.d] : [it.d, it.f]; let mieux = null;
    for (const b of bords) for (const p of points) { const e = Math.abs(b + dm - p); if (e * ech < AIMANT && (!mieux || e < mieux.e)) mieux = { e, dm: p - b, p }; } return mieux;
  };
  const surPiste = e => borne((e.clientX - defile.getBoundingClientRect().left + defile.scrollLeft - MARGE) / ech, 0, ed.duree() - 0.01);
  const ecouter = (suivre, finir) => { const f = e => { removeEventListener('pointermove', suivre); removeEventListener('pointerup', f); removeEventListener('pointercancel', f); finir(e); }; addEventListener('pointermove', suivre); addEventListener('pointerup', f); addEventListener('pointercancel', f); };
  contenu.addEventListener('pointerdown', e => {
    if (e.button || !ed.libre()) return; const b = e.target.closest('.puce'); if (!b) { e.preventDefault(); document.activeElement?.blur(); if (!e.target.closest('.regle')) ed.choisir(null); ed.jouer(false); ed.aller(surPiste(e)); return ecouter(f => ed.aller(surPiste(f)), () => {}); }
    const it = items.get(b.dataset.cle), cote = e.target.closest('.bord')?.dataset.b ?? null, x0 = e.clientX + defile.scrollLeft, m0 = surPiste(e); let parti = false; if (!it) return;
    const suivre = f => {
      const r = defile.getBoundingClientRect(); if (f.clientX > r.right - 24) defile.scrollLeft += 10; else if (f.clientX < r.left + 24) defile.scrollLeft -= 10; let dm = (f.clientX + defile.scrollLeft - x0) / ech;
      if (!parti) { if (Math.abs(dm * ech) < 4 || (!cote && !it.glisse)) return; parti = true; geste = it; ed.jouer(false); if (ed.choisie() !== it.cle) ed.choisir(it.cle, false); ed.debut(it); document.body.classList.add('en-main'); }
      const a = f.altKey ? null : aimanter(it, cote, dm); if (a) dm = a.dm; repere.hidden = !a; if (a) repere.style.left = X(a.p) + 'px';
      const o = ed.bouger(it, cote, dm), n = rangees.querySelector(`[data-cle="${CSS.escape(it.cle)}"]`); if (o && n) { n.style.left = X(o.d) + 'px'; n.style.width = Math.max(3, (o.f - o.d) * ech - 2) + 'px'; n.classList.add('ombre'); }
    };
    ecouter(suivre, () => { geste = null; repere.hidden = true; document.body.classList.remove('en-main'); if (parti) ed.fini(it, cote); else ed.choisir(it.cle, true, it.genre === 'clip' ? m0 : null); });
  });
  contenu.addEventListener('click', e => { const b = e.detail === 0 && e.target.closest('.puce'); if (b) ed.choisir(b.dataset.cle); }); // au clavier
  contenu.addEventListener('dblclick', e => { if (e.target.closest('.puce')) ed.double?.(); });
  q('.jouer').onclick = () => ed.jouer(); v.querySelector('.outils-table').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'loin') pas(1 / 1.5); else if (a === 'pres') pas(1.5); else if (a) ed[a](); });

  const taille = new ResizeObserver(() => { const l = defile.clientWidth; if (!l || l === large) return; const neuf = !large; large = l; if (neuf) poserEch(Math.max(mini(), 30)); else poserEch(ech); }); taille.observe(defile);
  return {
    v, voir: () => { sale = true; }, vignettes, zoomer: pas, get ech() { return ech; }, item: cle => items.get(cle), enGeste: () => !!geste,
    /// À chaque image : la tête de lecture, et ce qui a changé depuis
    tic(m) {
      if (!large) return; if (sale) voir(); if (trait) dessiner(); const x = X(m), t = `${duree(m)} / ${duree(ed.duree())}`; tete.style.transform = `translateX(${x.toFixed(1)}px)`; if (t !== dernier) q('time').textContent = dernier = t;
      if (ed.joue()) { if (x > defile.scrollLeft + large * 0.9 || x < defile.scrollLeft) defile.scrollLeft = x - large * 0.15; }
    },
    /// Amène un moment sous les yeux
    montrer(m) { const x = X(m), s = defile.scrollLeft; if (x < s + 30 || x > s + large - 60) defile.scrollLeft = x - large * 0.35; },
    jouer(x) { const b = q('.jouer'); b.innerHTML = icone(x ? 'pause' : 'lecture'); b.setAttribute('aria-label', x ? 'Pause' : 'Lire'); },
    fermer() { vivant = false; taille.disconnect(); vues = []; },
  };
}
