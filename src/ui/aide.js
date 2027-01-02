// Le mode d'emploi, dans l'app : les photos et les mots du site, sans l'installation.
// aide/contenu.js et les photos sont fabriqués avec ceux du site : ne les corrige pas à la main.
import { q, E, ecran, pages, aller, auDepart, lireCompteur } from './base.js'; import { icone, aigle, ech, el } from './outils.js'; import { CHAPITRES, CLAVIER, SOUCIS } from './aide/contenu.js';

const VERS = { ia: ['claude', 'compte'], claude: ['claude', 'claude'], 'claude-cle': ['claude', 'claude'], chatgpt: ['claude', 'chatgpt'], gemini: ['claude', 'gemini'], accueil: ['accueil'], prise: ['prise'], styles: ['styles'], ajouter: ['ajouter'], communaute: ['communaute'], 'importer-choix': ['importer'], motion: ['motion'], 'motion-copie': ['ajouter', 'fichier', 'motion'], 'motion-communaute': ['motion-communaute'], sons: ['sons'], 'sons-musique': ['sons', 'sons'], profil: ['profil'], reglages: ['reglages'] }; // la vraie page, quand on peut y aller d'ici
const ECRANS = CHAPITRES.flatMap(c => c.ecrans.map(x => ({ ...x, c }))), calme = matchMedia('(prefers-reduced-motion: reduce)'), borne = (x, a, b) => Math.max(a, Math.min(b, x));
const net = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, ' '), dit = b => b.copie && E.compteur?.copie ? b.copie : b.ouvert && E.compteur?.ouvert ? b.ouvert : b.quoi, // ce qui n'est pas encore ouvert à tout le monde ne se dit pas
  neuf = b => b.neuf ? ' <mark>New</mark>' : '';
let dernier = 0; // on revient là où on lisait

/// La photo se rapproche de chaque bouton, la main le touche. Elle s'arrête dès qu'on lit ou qu'on choisit soi-même.
function lecteur(x, depart) {
  const l = x.boutons, n = el(`<div class="lecteur"><div class="vue"><div class="photo"><img src="/aide/${x.photo}.avif" alt="${ech(x.nom)}" draggable="false"><i class="halo"></i>${l.map((b, i) => `<button class="pin" tabindex="-1" aria-hidden="true" data-i="${i}" style="left:${b.px}%;top:${b.py}%">${i + 1}</button>`).join('')}</div><div class="doigt" aria-hidden="true"><svg viewBox="0 0 24 28"><path d="M2 2 21 15.5l-8.4 1.3L8 25z" fill="#fff" stroke="#1c1b1a" stroke-width="2" stroke-linejoin="round"/></svg></div>${calme.matches ? '' : '<button class="rond arret"></button>'}</div><ol class="legende">${l.map((b, i) => `<li><button data-i="${i}"><i>${i + 1}</i><span><b>${ech(b.nom)}${neuf(b)}</b><small>${ech(dit(b))}</small></span></button></li>`).join('')}</ol></div>`);
  const vue = q('.vue', n), photo = q('.photo', n), halo = q('.halo', n), doigt = q('.doigt', n), liste = [...n.querySelectorAll('.legende button')], pins = [...n.querySelectorAll('.pin')], arret = q('.arret', n); let la = null, tic, clic, repos = 0, fige = calme.matches;
  const montrer = i => {
    const L = vue.clientWidth, H = vue.clientHeight; if (!L) return; la = i; n.classList.toggle('guide', i != null); liste.forEach((b, k) => { b.classList.toggle('la', k === i); k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); pins.forEach((b, k) => b.classList.toggle('la', k === i));
    if (i == null) { photo.style.transform = ''; photo.style.setProperty('--z', 1); return; }
    const { x: bx, y: by, l: bl, h: bh } = l[i], w = bl / 100, h = bh / 100, z = borne(Math.min(.86 * x.l / L, .84 / w, .8 / h), 1, 3.4), cx = (bx / 100 + w / 2) * L, cy = (by / 100 + h / 2) * H, tx = borne(L / 2 - cx * z, L - L * z, 0), ty = borne(H / 2 - cy * z, H - H * z, 0);
    photo.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; photo.style.setProperty('--z', z); halo.style.cssText = `left:calc(${bx}% - 5px/var(--z));top:calc(${by}% - 5px/var(--z));width:calc(${bl}% + 10px/var(--z));height:calc(${bh}% + 10px/var(--z))`;
    doigt.classList.remove('clic'); doigt.style.transform = `translate(${borne(tx + (cx + Math.min(w * L * .22, 40)) * z, 16, L - 36)}px,${borne(ty + cy * z + 4, 16, H - 40)}px)`; clearTimeout(clic); clic = setTimeout(() => doigt.classList.add('clic'), 850);
  };
  const suite = ms => { clearTimeout(tic); tic = setTimeout(() => { if (!n.isConnected) return; if (fige || document.hidden || Date.now() < repos || n.matches(':has(.legende:hover)')) return suite(500); montrer(la == null ? 0 : (la + 1) % l.length); suite(1900 + (l[la].nom.length + dit(l[la]).length) * 42); }, ms); };
  const choisir = (i, t = 14000) => { repos = Date.now() + t; montrer(i); };
  n.onclick = e => { const b = e.target.closest('[data-i]'); if (b) choisir(+b.dataset.i); }; n.addEventListener('focusin', e => { if (e.target.matches('.legende button:focus-visible')) choisir(+e.target.dataset.i); });
  if (arret) { const dire = () => { arret.innerHTML = icone(fige ? 'lecture' : 'pause'); arret.setAttribute('aria-label', fige ? 'Reprendre la visite' : 'Mettre la visite en pause'); }; dire(); arret.onclick = e => { e.stopPropagation(); fige = !fige; repos = 0; dire(); }; }
  const taille = new ResizeObserver(() => montrer(la)); taille.observe(vue); if (depart != null) requestAnimationFrame(() => { choisir(depart, 20000); liste[depart].scrollIntoView({ block: 'nearest' }); }); suite(1300);
  return { n, redire: () => liste.forEach((b, i) => { q('small', b).textContent = dit(l[i]); }), fin: () => { clearTimeout(tic); clearTimeout(clic); taille.disconnect(); } };
}

pages.aide = (ou, bouton) => {
  let lu; const n = el(`<div class="page aide"><div class="rayons" role="group" aria-label="Chapitres">${[...CHAPITRES.map(c => [c.id, c.court]), ['clavier', 'Clavier'], ['souci', 'Un souci']].map(([k, t]) => `<button data-c="${k}">${t}</button>`).join('')}</div><div class="corps"></div></div>`), corps = q('.corps', n), champ = el(`<label class="champ chercher haut">${icone('loupe')}<input type="search" placeholder="Cherche un bouton" aria-label="Chercher un bouton"></label>`), ligne = q('input', champ);
  const poser = (c, ...x) => { lu?.fin(); lu = null; for (const b of n.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', b.dataset.c === c); corps.replaceChildren(...x); n.parentElement?.scrollTo(0, 0); }, tete = (t, p) => el(`<div class="tetiere"><h2>${ech(t)}</h2>${p ? `<p>${ech(p)}</p>` : ''}</div>`);
  const voir = (k, i) => {
    dernier = k; const x = ECRANS[k], freres = ECRANS.filter(y => y.c === x.c), h = tete(x.c.titre, x.c.phrase), apres = ECRANS[k + 1], L = lecteur(x, i), bas = el('<div class="rang"></div>');
    if (freres.length > 1) { const o = el(`<div class="choix haut ecrans" role="group" aria-label="${ech(x.c.titre)}">${freres.map(y => `<button data-e="${ECRANS.indexOf(y)}" aria-pressed="${y === x}"><span>${ech(y.nom)}${neuf(y)}</span></button>`).join('')}</div>`); o.onclick = e => { const b = e.target.closest('[data-e]'); if (b) voir(+b.dataset.e); }; poser(x.c.id, h, o, L.n, bas); } else poser(x.c.id, h, L.n, bas); lu = L;
    if (VERS[x.photo]) { const b = el(`<button class="gros petit calme">${icone('dehors')}Y aller</button>`); b.onclick = () => aller(...VERS[x.photo]); bas.append(b); } bas.append(el('<div class="libre"></div>'));
    if (apres) { const b = el(`<button class="gros petit suite">Suite : ${ech(apres.c === x.c ? apres.nom : apres.c.titre)}</button>`); b.onclick = () => voir(k + 1); bas.append(b); }
  };
  const parNom = (photo, i) => { const k = ECRANS.findIndex(x => x.photo === photo.replace(/^ecran-/, '')); if (k >= 0) { ligne.value = ''; voir(k, i); } };
  const clavier = () => poser('clavier', tete('Au clavier'), el(`<ul class="touches">${CLAVIER.map(([t, d]) => `<li><span>${t.map(k => `<kbd>${k === 'Ctrl' && E.sys.mac ? '⌘' : k}</kbd>`).join('')}</span>${ech(d)}</li>`).join('')}</ul>`));
  const souci = k => poser('souci', tete('Un souci ?'), el(`<div class="pile">${SOUCIS.map(([t, r], i) => `<details class="bloc" ${i === k ? 'open' : ''}><summary>${ech(t)}</summary><p>${r}</p></details>`).join('')}</div>`));
  const ouvrir = c => c === 'clavier' ? clavier() : c === 'souci' ? souci() : voir(ECRANS.findIndex(x => x.c.id === c));
  const tout = () => [...ECRANS.flatMap(x => x.boutons.map((b, i) => ({ nom: b.nom, quoi: dit(b), ou: `${x.c.court}, ${x.nom}`, f: () => parNom(x.photo, i) }))), ...SOUCIS.map(([t, r], i) => ({ nom: t, quoi: r.replace(/<[^>]+>/g, ''), ou: 'Un souci', f: () => { ligne.value = ''; souci(i); } }))].map(x => ({ ...x, n: net(x.nom), q: net(x.quoi), o: net(x.ou) }));
  const chercher = () => {
    const v = net(ligne.value).split(/\s+/).filter(m => m.length > 1).map(m => m.slice(0, Math.max(4, m.length - 2))); if (!v.length) return voir(dernier);
    const l = tout().map(x => ({ x, s: v.reduce((s, m) => s + (x.n.startsWith(m) ? 6 : x.n.includes(m) ? 4 : x.q.includes(m) ? 2 : x.o.includes(m) ? 1 : -9), 0) })).filter(r => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 8), z = el('<div class="trouves"></div>');
    for (const { x } of l) { const b = el(`<button><span><b>${ech(x.nom)}</b><small>${ech(x.quoi)}</small></span><em>${ech(x.ou)}</em></button>`); b.onclick = x.f; z.append(b); } if (!l.length) z.append(el(`<div class="attente">${aigle()}<b>Je ne trouve pas.</b><p class="doux">Essaie « couper », « texte » ou « son ».</p></div>`)); poser(null, z);
  };
  ligne.oninput = chercher; ligne.onkeydown = e => { if (e.key === 'Enter') q('.trouves button', n)?.click(); else if (e.key === 'Escape') { ligne.value = ''; voir(dernier); } };
  n.addEventListener('click', e => { const c = e.target.closest('[data-c]'), a = e.target.closest('a[href]'); if (c) { ligne.value = ''; ouvrir(c.dataset.c); } else if (a) { e.preventDefault(); const h = a.getAttribute('href'); h[0] === '#' ? parNom(h.slice(1)) : window.open(h); } });
  ecran([`<h1>Mode d'emploi</h1>`, champ], n, 'aide'); auDepart(() => lu?.fin()); ou ? parNom(ou, bouton) : voir(dernier);
  if (!E.compteur) lireCompteur().then(() => n.isConnected && lu?.redire()).catch(() => {}); // « Sans Claude » : ouvert, ou bientôt
};
