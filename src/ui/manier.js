// Attraper ce qu'on voit à l'image : on le fait glisser, on tire un coin pour changer sa taille, un bouton l'enlève.
import { icone, el } from './outils.js';
const AIMANT = 9; // en pixels de l'écran

/// scene : le cadre autour de la toile. ed : { taille() → [l, h], choisie() → la clé choisie, cle(boite), choisir(boite ou null), debut(), bouger({dx, dy, k}), fini(), enlever(), double(), libre() → faux pour tout bloquer }
export function manier(scene, toile, ed) {
  const v = el(`<div class="prise-main" hidden>${['-1 -1', '1 -1', '-1 1', '1 1'].map(c => `<i class="poignee" data-c="${c}"></i>`).join('')}<button class="rond oter" aria-label="Enlever" title="Enlever">${icone('corbeille')}</button></div>`), gv = el('<i class="repere v" hidden></i>'), gh = el('<i class="repere h" hidden></i>'), zone = el('<i class="zone-sure" hidden></i>'), bulle = el('<span class="mesure" hidden></span>');
  scene.append(zone, gv, gh, v, bulle); let l = [], b = null, geste = null; const q = () => toile.clientWidth / ed.taille()[0];
  const poser = (n, x, y, w, h) => { n.style.left = toile.offsetLeft + x + 'px'; n.style.top = toile.offsetTop + y + 'px'; if (w != null) n.style.width = w + 'px'; if (h != null) n.style.height = h + 'px'; };
  const point = e => { const r = toile.getBoundingClientRect(); return [(e.clientX - r.left) / q(), (e.clientY - r.top) / q()]; }, dedans = ([x, y], c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h, fond = c => c.genre === 'visage' || c.genre === 'ecran';
  /// la chose sous la souris : celle qu'on a déjà choisie d'abord, sinon celle du dessus
  const sous = p => { const t = l.filter(c => dedans(p, c)), deja = t.find(c => ed.cle(c) === ed.choisie()); return deja && !fond(deja) ? deja : t.at(-1) ?? null; };

  const demarrer = (e, c, coin) => {
    const [W, H] = ed.taille(), p0 = point(e), cx = c.x + c.w / 2, cy = c.y + c.h / 2, loin = Math.max(20, Math.hypot(p0[0] - cx, p0[1] - cy)); geste = { parti: false };
    const suivre = f => {
      const p = point(f); let dx = p[0] - p0[0], dy = p[1] - p0[1]; if (!geste.parti) { if (Math.hypot(dx, dy) * q() < 3) return; geste.parti = true; ed.debut(); zone.hidden = H < W; poser(zone, toile.clientWidth * 0.055, toile.clientHeight * 0.068, toile.clientWidth * 0.815, toile.clientHeight * 0.74); document.body.classList.add('en-main'); }
      if (coin) { const k = Math.hypot(p[0] - cx, p[1] - cy) / loin; ed.bouger({ k }); bulle.hidden = false; bulle.textContent = `${Math.round(k * 100)} %`; poser(bulle, Math.max(0, Math.min(W, p[0])) * q() + 14, Math.max(0, Math.min(H, p[1])) * q() + 14); return; }
      const s = AIMANT / q(), coller = (x, l) => { const a = l.find(([de, vers]) => Math.abs(x + de - vers) < s); return a ? [a[1] - a[0], a[1]] : [x, null]; }; // le milieu d'abord, puis les bords
      const [nx, rx] = f.altKey ? [dx, null] : coller(dx, [[cx, W / 2], [c.x, 0], [c.x + c.w, W]]), [ny, ry] = f.altKey ? [dy, null] : coller(dy, [[cy, H / 2], [c.y, 0], [c.y + c.h, H]]);
      gv.hidden = rx == null; gh.hidden = ry == null; if (rx != null) poser(gv, rx * q(), 0, null, toile.clientHeight); if (ry != null) poser(gh, 0, ry * q(), toile.clientWidth); ed.bouger({ dx: nx, dy: ny });
    };
    const lacher = () => { removeEventListener('pointermove', suivre); removeEventListener('pointerup', lacher); removeEventListener('pointercancel', lacher); const parti = geste?.parti; geste = null; for (const x of [gv, gh, zone, bulle]) x.hidden = true; document.body.classList.remove('en-main'); if (parti) ed.fini(); };
    addEventListener('pointermove', suivre); addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  };
  // une vidéo qui remplit l'image se choisit d'abord, et se déplace ensuite : un geste de travers ne la décale pas
  toile.addEventListener('pointerdown', e => { if (e.button || !ed.libre()) return; const c = sous(point(e)), [W, H] = ed.taille(), plein = c && fond(c) && c.w >= W - 2 && c.h >= H - 2 && ed.cle(c) !== ed.choisie(); ed.choisir(c); if (c && !c.fixe && !plein) { e.preventDefault(); demarrer(e, c); } });
  toile.addEventListener('pointermove', e => { if (!geste) toile.style.cursor = ed.libre() && sous(point(e)) ? 'move' : ''; });
  toile.addEventListener('dblclick', e => { if (ed.libre() && sous(point(e))) ed.double?.(); });
  v.addEventListener('pointerdown', e => { const i = e.target.closest('[data-c]'); if (!i || !b || e.button) return; e.preventDefault(); e.stopPropagation(); demarrer(e, b, i.dataset.c); });
  v.querySelector('.oter').onclick = () => ed.enlever();

  return {
    /// À chaque image : où sont les choses, et le cadre autour de celle qui est choisie
    voir(boites) {
      l = ed.libre() ? boites : []; const k = ed.choisie(); b = k ? l.findLast(c => ed.cle(c) === k) ?? null : null; if (v.hidden !== !b) v.hidden = !b; if (!b) return;
      const [W, H] = ed.taille(), x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), x1 = Math.min(W, b.x + b.w), y1 = Math.min(H, b.y + b.h), s = q(); poser(v, x0 * s, y0 * s, (x1 - x0) * s, (y1 - y0) * s); v.classList.toggle('fixe', !!b.fixe); v.classList.toggle('bas', y0 * s < 46);
    },
    boites: () => l, cadre: v, enGeste: () => !!geste?.parti,
  };
}
