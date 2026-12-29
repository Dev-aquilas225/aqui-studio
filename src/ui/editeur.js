// L'écran de montage : l'aperçu, la piste, et tout ce qui se corrige.
import * as S from './silences.js'; import * as V from './medias.js'; import { TAILLE, FONDS } from './scene.js'; import { dessinerMiniature } from './textes.js'; import { lireJson, nettoyer, corriger, versIA } from './montage.js'; import { recaler, recoller } from './mots.js'; import { motsForts } from './monteur.js';
import { FIXES, PARLE, PAR_DEFAUT, nettoyerStyle } from './styles.js'; import { infos } from './effets.js'; import { jouerEffet, couperSons } from './apercu.js';
import { POIDS, q, E, avis, rate, regler, ecran, auDepart, pages, aller as versPage, voile, demander, boutons, surChoix, choixIA, etatIA, dessinerMenu, leStyle, quiSuisJe, depot, recharger, auSolde } from './base.js';
import { icone, aigle, duree, ech, el, mo, pluriel } from './outils.js'; import { direct } from './direct.js'; import { enClair } from './base.js';

export const MISES = { bulle: '<rect x="3" y="2" width="20" height="22" rx="3"/><circle cx="13" cy="18" r="4" fill="currentColor"/>', cote: '<rect x="3" y="2" width="20" height="12" rx="3"/><rect x="3" y="16" width="20" height="8" rx="3" fill="currentColor"/>', visage: '<rect x="3" y="2" width="20" height="22" rx="3" fill="currentColor"/>', ecran: '<rect x="3" y="2" width="20" height="22" rx="3"/><path d="M7 8h12M7 12h8"/>' };
export const NOMS = { bulle: 'Bulle', cote: 'Moitié', visage: 'Visage', ecran: 'Écran' }, FORMATS = { v: '<rect x="8" y="2" width="11" height="22" rx="3"/>', h: '<rect x="2" y="7" width="22" height="13" rx="3"/>' };
const RESEAUX = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube' };
const ONGLETS = [['montage', 'magie', 'Montage'], ['style', 'palette', 'Style'], ['coupe', 'ciseaux', 'Coupes'], ['textes', 'texte', 'Textes'], ['cadre', 'image', 'Cadre'], ['son', 'note', 'Son'], ['sortie', 'film', 'Vidéo']];
const net = x => +x.toFixed(2);

pages.monter = async id => {
  const w = voile("L'aigle écoute"); let p, son, act, db;
  try {
    const { fichiers, id: _, ...x } = await studio.lire(id); p = x; ({ son, db, act } = await V.preparer(id, p, w.avance));
    if (p.mots) p.mots = recoller(p.mots);
  } catch (e) { w.fin(); await versPage('accueil'); return rate(e); }
  w.fin(); E.reprendre = null;
  let mt = V.monter(p, leStyle(p)), t = 0, vivant = true, joue = false, onglet, travail, images = {}, dernier = 0; // travail : export ou IA en cours
  const n = el(`<div class="montage"><div class="scene"><canvas></canvas></div><div class="colonne"><div class="onglets" role="tablist">${ONGLETS.map(([k, i, x]) => `<button role="tab" data-o="${k}">${icone(i)}${x}</button>`).join('')}</div><div class="volet"></div></div><div class="piste"><button class="rond jouer" aria-label="Lire">${icone('lecture')}</button><canvas></canvas><time></time></div></div>`);
  const rond = (i, t, f) => { const b = el(`<button class="rond" aria-label="${t}" title="${t}">${icone(i)}</button>`); b.onclick = f; return b; }, ret = rond('retour', 'Retour', () => travail ? avis('Attends la fin, ou arrête-la.') : versPage('accueil')), titre = el(`<input aria-label="Titre" value="${ech(p.titre)}">`); titre.onchange = () => { p.titre = titre.value.trim() || p.titre; garder(); };
  const annuler = rond('annuler', 'Annuler', () => revenir(passe, futur)), refaire = rond('refaire', 'Refaire', () => revenir(futur, passe)); ecran([ret, titre, '<span class="libre"></span>', annuler, refaire], n); auSolde(() => { if (onglet === 'montage' && !travail) montrer('montage', true); });
  const toile = q('.scene canvas', n), ctx = toile.getContext('2d', { alpha: false }), piste = q('.piste canvas', n), px = piste.getContext('2d'), volet = q('.volet', n);
  const film = nom => nom && Object.assign(document.createElement('video'), { src: V.url(id, nom), preload: 'auto', playsInline: true }), cam = film(p.camera), ecr = film(p.ecran), zik = new Audio(); if (ecr) ecr.muted = true; zik.loop = true;
  const niveauZik = () => { zik.volume = Math.min(1, 10 ** (-(p.musique?.sous ?? 17) / 20)); }, chargerZik = () => { zik.pause(); if (p.musique) { zik.src = V.urlMusique(id, p.musique); niveauZik(); if (joue) zik.play().catch(() => {}); } else zik.removeAttribute('src'); }; chargerZik();
  V.lireImages(id, p).then(r => { images = r; });

  // ---- garder, annuler, refaire
  let mem; const ecrire = () => { clearTimeout(mem); mem = null; const { paroles, ...x } = p; return studio.garder(id, x); }, garder = () => { clearTimeout(mem); mem = setTimeout(() => ecrire().catch(rate), 400); };
  const photo = () => { const { paroles, curseur, mots, ia, legendes, titre, ...x } = p; return { texte: JSON.stringify(x), mots }; }, pareil = (a, b) => a.texte === b.texte && a.mots === b.mots;
  let passe = [], futur = [], ici = photo(), mp; const lumieres = () => { annuler.disabled = !passe.length; refaire.disabled = !futur.length; }; lumieres();
  const memoriser = () => { clearTimeout(mp); mp = null; const f = photo(); if (pareil(f, ici)) return; passe.push(ici); if (passe.length > 80) passe.shift(); ici = f; futur.length = 0; lumieres(); };
  const revenir = (de, vers) => { if (travail) return; if (mp) memoriser(); if (!de.length) return; vers.push(ici); ici = de.pop(); for (const k of Object.keys(p)) if (!['paroles', 'curseur', 'ia', 'legendes', 'titre'].includes(k)) delete p[k]; Object.assign(p, JSON.parse(ici.texte), ici.mots ? { mots: ici.mots } : {}); refaireMt(); chargerZik(); garder(); lumieres(); montrer(onglet, true); };
  let ondes; const refaireMt = () => { mt = V.monter(p, leStyle(p)); ondes = null; }, change = () => { refaireMt(); garder(); clearTimeout(mp); mp = setTimeout(function plusTard() { if (E.dicte) mp = setTimeout(plusTard, 350); else memoriser(); }, 350); }; // une dictée : un seul pas en arrière
  const taire = () => jouer(false); addEventListener('dictee', taire);

  // ---- lire
  const aller = x => { t = Math.max(0, Math.min(p.duree - 0.05, x)); dernier = S.versMontage(t, mt.g); cam.currentTime = t; if (ecr) ecr.currentTime = Math.max(0, t - (p.decalage ?? 0)); };
  const jouer = x => { if (travail && x !== false) return; joue = x ?? !joue; if (joue) { if (S.versMontage(t, mt.g) > mt.duree - 0.1) aller(mt.g[0]?.[0] ?? 0); dernier = S.versMontage(t, mt.g) - 0.05; cam.play().catch(rate); ecr?.play().catch(() => {}); if (p.musique) zik.play().catch(() => {}); } else { cam.pause(); ecr?.pause(); zik.pause(); couperSons(); } q('.jouer', n).innerHTML = icone(joue ? 'pause' : 'lecture'); q('.jouer', n).setAttribute('aria-label', joue ? 'Pause' : 'Lire'); };
  q('.jouer', n).onclick = () => jouer();
  const touche = e => { if (travail) return; const saisie = e.target.closest?.('input:not([type=checkbox],[type=range]),textarea,select,dialog'); if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !saisie) { e.preventDefault(); e.shiftKey ? revenir(futur, passe) : revenir(passe, futur); } else if (e.code === 'Space' && !saisie && !e.target.closest?.('button,input')) { e.preventDefault(); jouer(); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !saisie && !e.target.closest?.('input,[role=tab]')) aller(t + (e.key === 'ArrowLeft' ? -1 : 1)); }; addEventListener('keydown', touche);
  let elan = null, eclats = []; const regarder = (x, s = 0) => { if (x == null) { elan = null; return; } aller(x); elan = s ? { de: t, t0: performance.now(), s } : null; }; // pendant que l'IA monte : aller voir un endroit, et laisser son texte s'animer
  auDepart(() => { vivant = false; removeEventListener('keydown', touche); removeEventListener('dictee', taire); couperSons(); for (const v of [cam, ecr, zik]) if (v) { v.pause(); v.removeAttribute('src'); v.load(); } if (mem) ecrire().catch(rate); });

  // ---- la piste : la voix, ce que l'aigle a mangé, les plans et les textes
  const vuePiste = () => {
    const L = piste.clientWidth, H = piste.clientHeight, D = devicePixelRatio; if (!L) return; if (piste.width !== Math.round(L * D)) { piste.width = L * D; piste.height = H * D; ondes = null; }
    if (!ondes) {
      ondes = new OffscreenCanvas(piste.width, piste.height); const o = ondes.getContext('2d'), X = t => t / p.duree * L; o.scale(D, D); const pas = 5, h0 = 12, h1 = H - 12;
      for (let x = 0; x < L; x += pas) { const a = Math.floor(x / L * db.length), b = Math.max(a + 1, Math.floor((x + pas) / L * db.length)); let m = -90, on = 0; for (let i = a; i < b; i++) { m = Math.max(m, db[i]); on += S.dans(i * S.PAS, mt.g) ? 1 : 0; } const v = on / (b - a) > 0.5, h = Math.max(4, Math.min(1, (m + 58) / 46) * (h1 - h0 - 6)); o.fillStyle = v ? '#e6d6c1' : '#45413d'; o.beginPath(); o.roundRect(x, (H - h) / 2, 3, h, 2); o.fill(); }
      for (const x of p.plans ?? []) { o.fillStyle = x.nom === 'visage' ? '#e7c1a3' : x.nom ? '#8d857b' : '#c56f49'; o.beginPath(); o.roundRect(X(x.debut), 0, Math.max(4, X(x.fin - x.debut)), 5, 3); o.fill(); }
      for (const a of [...p.animations ?? [], ...mt.auto]) if (a.actif !== false) { o.fillStyle = '#e88a57'; o.beginPath(); a.type === 'image' ? o.roundRect(X(a.debut), H - 6, Math.max(6, X(a.fin - a.debut)), 5, 3) : o.arc(X(a.debut) + 3, H - 4, 3.5, 0, 7); o.fill(); }
    }
    px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, piste.width, piste.height); px.drawImage(ondes, 0, 0); px.scale(D, D); px.fillStyle = '#e88a57';
    if (eclats.length) { const la = performance.now(), X = t => t / p.duree * L; eclats = eclats.filter(e => la - e.t0 < 900); for (const e of eclats) { const d = la - e.t0; px.globalAlpha = Math.max(0, 1 - d / 900); px.beginPath(); if (e.genre === 'coupe') { const a = X(e.t + (e.fin - e.t) * Math.min(1, Math.max(0, (d - 240) / 450))); px.globalAlpha = 0.9; px.roundRect(a, 10, Math.max(0, X(e.fin) - a), H - 20, 6); } else if (e.genre === 'plan') px.roundRect(X(e.t), 0, Math.max(5, X(e.fin - e.t)), 5 + 14 * (1 - d / 900), 4); else px.arc(X(e.t) + 3, H - 4, 4 + d / 40, 0, 7); px.fill(); } px.globalAlpha = 1; }
    px.beginPath(); px.roundRect(t / p.duree * L - 1.5, 0, 3, H, 2); px.fill();
  };
  const viser = e => aller((e.clientX - piste.getBoundingClientRect().left) / piste.clientWidth * p.duree); piste.onpointerdown = e => { piste.setPointerCapture(e.pointerId); viser(e); piste.onpointermove = viser; }; piste.onpointerup = () => { piste.onpointermove = null; };
  const src = v => v && v.videoWidth ? { w: v.videoWidth, h: v.videoHeight, dessiner: (c, ...a) => c.drawImage(v, ...a) } : null;
  (function boucle() {
    if (!vivant) return; requestAnimationFrame(boucle); if (elan) t = Math.min(p.duree - 0.05, elan.de + Math.min(elan.s, (performance.now() - elan.t0) / 1000));
    if (joue && !cam.seeking) {
      t = cam.currentTime; const i = mt.g.findIndex(([, b]) => t < b - 0.02);
      if (i < 0 || cam.ended) jouer(false); else if (t < mt.g[i][0] - 0.06) { const d = dernier; aller(mt.g[i][0]); dernier = d; }
      else if (ecr && !ecr.seeking && Math.abs(ecr.currentTime - (t - (p.decalage ?? 0))) > 0.12) ecr.currentTime = Math.max(0, t - (p.decalage ?? 0));
    }
    const m = S.versMontage(t, mt.g); if (joue && m > dernier) { for (const s of mt.sons) { const d = s.t - infos(s.nom).avance; if (d > dernier && d <= m) jouerEffet(s.nom, s.vol); } dernier = m; }
    const [W, H] = TAILLE[p.format], k = 0.6; if (toile.width !== W * k || toile.height !== H * k) { toile.width = W * k; toile.height = H * k; } ctx.setTransform(k, 0, 0, k, 0, 0);
    V.image(ctx, p, mt, t, m, { visage: p.visage ? src(cam) : null, ecran: src(ecr), images }); vuePiste(); q('.piste time', n).textContent = `${duree(m)} / ${duree(mt.duree)}`;
  })();

  // ---- petites pièces des volets
  const phrases = () => { const l = []; (p.mots ?? []).forEach((m, i) => { const d = l.at(-1); if (d && m.t - d.fin < 0.55 && !/[.?!…]$/.test(d.mots.at(-1).mot) && d.mots.length < 28) { d.mots.push(m); d.fin = m.fin; } else l.push({ debut: m.t, fin: m.fin, mots: [m], i }); }); return l; };
  const coupeDe = f => (p.coupes ?? []).find(c => c.actif !== false && Math.min(c.fin, f.fin) - Math.max(c.debut, f.debut) > (f.fin - f.debut) * 0.5);
  const bouton = (t, i, f, c = 'calme petit') => { const b = el(`<button class="gros ${c}">${icone(i)}${t}</button>`); b.onclick = () => Promise.resolve(f()).catch(rate); return b; };
  const rang = (...x) => { const r = el('<div class="rang"></div>'); r.append(...x); return r; };
  const ecouterVoix = k => bouton('Écrire ce que je dis', 'texte', () => transcrire().then(() => montrer(k, true)), '');
  const texteDe = a => a.etapes ? a.etapes.map(e => e.texte).join(' / ') : a.texte ?? `${a.valeur} ${a.suffixe ?? ''}`.trim();
  const poserPlan = x => { const l = []; for (const a of p.plans ?? []) { if (a.fin <= x.debut || a.debut >= x.fin) l.push(a); else { if (x.debut - a.debut > 0.8) l.push({ ...a, fin: x.debut }); if (a.fin - x.fin > 0.8) l.push({ ...a, debut: x.fin }); } } p.plans = [...l, x].sort((a, b) => a.debut - b.debut); change(); };
  async function ajouterImage(f) { const r = await studio.importerImage(id, f); if (!r) return; p.images = [...p.images ?? [], r]; images = await V.lireImages(id, p); if (!images[r.nom]) { p.images = p.images.filter(x => x !== r); throw new Error("Cette image n'est pas lisible."); } (p.animations ??= []).push({ type: 'image', ...r, cadre: 'carte', debut: net(t), fin: net(Math.min(p.duree, t + 3)) }); change(); montrer('textes', true); }

  const volets = {
    montage() {
      const s = leStyle(p), e = etatIA(), d = p.ia, c = el(`<button class="style-ici"><i class="aa">Aa</i><span><small>Style</small><b>${ech(s.nom)}</b></span><em>Changer</em></button>`); habiller(q('.aa', c), s); c.onclick = () => montrer('style'); volet.append(c);
      if (!d) {
        const reste = E.compteur?.montages, il = prix(); if (E.reg.ia === 'compte' && reste != null && reste < il) { // pas assez : on le dit avant, avec de quoi recharger
          const z = el(`<div class="attente courte">${aigle('repos')}<b>${reste ? `Il te faut ${pluriel(il, 'montage')}` : 'Plus de montage'}</b>${reste ? `<p>Ta vidéo dure ${duree(p.duree)}, il t'en reste ${reste}</p>` : ''}</div>`); z.append(bouton('Recharger', 'plus', recharger, '')); const moi = el('<button class="lien">Utiliser mon Claude</button>'); moi.onclick = () => { E.reprendre = id; versPage('claude'); }; z.append(moi); volet.append(z, el('<p class="doux centre">Les silences sont déjà coupés. Tu peux aussi tout faire à la main.</p>')); return;
        }
        if (!e.ok) { volet.append(el(`<div class="attente courte">${aigle('repos')}<b>Qui monte ta vidéo ?</b></div>`)); const z = choixIA(); z.addEventListener('click', () => { E.reprendre = id; }, true); volet.append(z, el('<p class="doux centre">Les silences sont déjà coupés. Tu peux aussi tout faire à la main.</p>')); return; }
        const z = el(`<div class="attente courte">${aigle('repos')}</div>`); z.append(bouton('Monter ma vidéo', 'magie', monterIA, ''), el(`<p>${E.reg.ia === 'compte' ? `${pluriel(prix(), 'montage')} sur ${E.compteur?.montages ?? '…'}` : 'Coupes, textes, zooms, sons, légendes'}</p>`)); volet.append(z); return;
      }
      if (d.doute?.length) volet.append(el(`<details class="bloc" ${d.vu ? '' : 'open'}><summary>À vérifier</summary>${d.doute.map(x => `<p>${ech(x)}</p>`).join('')}</details>`)); d.vu = true;
      const f = el('<div class="echanges"></div>'); for (const x of d.echanges ?? []) f.append(el(`<p class="moi">${ech(x.moi)}</p>`), el(`<p class="lui">${ech(x.lui)}</p>`)); volet.append(f);
      const z = el(`<form class="demande"><textarea rows="3" maxlength="500" aria-label="Ce que tu veux changer" placeholder="Dis ce que tu veux changer"></textarea><button class="rond" aria-label="Envoyer">${icone('envoyer')}</button></form>`), a = q('textarea', z), envoyer = () => { const x = a.value.trim(); if (x) retoucher(x).catch(e => { rate(e); a.value = x; }); }; z.onsubmit = e => { e.preventDefault(); envoyer(); }; a.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(); } }; volet.append(z);
      if (!d.echanges?.length) { const l = el('<div class="idees"></div>'); for (const x of ['Raccourcis la vidéo', 'Plus de mots-clés', 'Textes plus gros', 'Moins de zooms']) { const b = el(`<button>${x}</button>`); b.onclick = () => { a.value = x; a.focus(); }; l.append(b); } volet.append(l); }
      if (E.reg.ia === 'compte' && d.retouches != null) volet.append(el(`<p class="doux">${d.retouches > 0 ? `${pluriel(d.retouches, 'retouche')} comprise${d.retouches > 1 ? 's' : ''}` : 'Une retouche de plus compte pour 1 montage'}</p>`)); volet.append(bouton('Refaire le montage', 'magie', async () => { if (await demander('Refaire le montage ?', 'Les coupes, les textes et les plans seront remplacés. Tu pourras annuler.', 'Refaire')) await monterIA(); }));
    },
    style() {
      const s = leStyle(p); if (p.styleLocal) volet.append(rang(el('<p class="doux">Changé pour cette vidéo</p>'), bouton('Garder ce style', 'ok', async () => { const x = nettoyerStyle({ ...p.styleLocal, nom: `${s.nom} bis`.slice(0, 24) }, 'style-' + Date.now().toString(36)); await studio.garderStyle(x); E.perso.push(x); p.style = x.id; delete p.styleLocal; change(); montrer('style', true); avis(`« ${x.nom} » est dans tes styles.`); })));
      if (PARLE.includes(s.textes) && !p.mots) volet.append(el('<p class="doux">Ce style écrit ce que tu dis.</p>'), ecouterVoix('style'));
      const z = el('<div class="liste-styles" role="group" aria-label="Styles"></div>'); for (const x of [...E.perso, ...FIXES]) { const b = el(`<button aria-pressed="${!p.styleLocal && x.id === s.id}"><i class="aa">Aa</i><span><b>${ech(x.nom)}</b><small>${ech(x.phrase)}</small></span></button>`); habiller(q('.aa', b), x); b.onclick = () => { p.style = x.id; delete p.styleLocal; change(); montrer('style', true); }; z.append(b); } volet.append(z, bouton('Ajouter un style', 'plus', () => versPage('ajouter')));
    },
    coupe() {
      volet.innerHTML = `<div class="manges">${aigle()}<div><b></b><small>avalées</small></div></div><div class="ligne"><label for="si">Couper les silences</label><input class="inter" type="checkbox" id="si" ${p.silences !== false ? 'checked' : ''}></div><div class="phrases"></div>`;
      const total = () => { q('.manges b', volet).textContent = `${Math.round(p.duree - mt.duree)} s`; }; total(); q('#si', volet).onchange = e => { p.silences = e.target.checked; change(); total(); };
      const z = q('.phrases', volet), l = phrases(); if (!l.length) z.append(ecouterVoix('coupe'));
      l.forEach((f, i) => { const c = coupeDe(f), x = el(`<div class="phrase ${c ? 'coupee' : ''}"><time>${duree(f.debut)}</time><span>${ech(f.mots.map(m => m.mot).join(' '))}${c?.raison ? `<small>${ech(c.raison)}</small>` : ''}</span><button aria-label="${c ? 'Remettre' : 'Couper'} cette phrase">${icone(c ? 'ok' : 'croix')}</button></div>`);
        q('span', x).onclick = () => aller(f.debut); q('button', x).onclick = () => { if (c) c.actif = false; else { const av = l[i - 1]?.fin ?? 0, ap = l[i + 1]?.debut ?? p.duree; (p.coupes ??= []).push({ debut: Math.max(av, f.debut - 0.1), fin: Math.min(ap, f.fin + 0.12), raison: '' }); } change(); montrer('coupe', true); }; z.append(x); });
    },
    textes() {
      const s = leStyle(p), parle = PARLE.includes(s.textes); if (mt.auto.length) { p.animations = [...p.animations ?? [], ...mt.auto]; change(); }
      volet.append(rang(...(parle && !p.ecran ? [] : [bouton('Mot-clé', 'plus', () => { (p.animations ??= []).push({ type: 'mot_cle', debut: net(t), fin: net(Math.min(p.duree, t + 1.8)), texte: 'Ton texte' }); p.animations.sort((a, b) => a.debut - b.debut); change(); montrer('textes', true); const c = [...volet.querySelectorAll('.anim input[type=text]')].find(x => x.value === 'Ton texte'); c?.focus(); c?.select(); })]), bouton('Image', 'image', () => ajouterImage())));
      if (s.titre) { const c = p.carteTitre ??= { lignes: [...p.miniature?.titre ?? [p.titre.slice(0, 18), '']], sous: p.miniature?.surtitre ?? '' }, z = el(`<div class="bloc"><div class="ligne"><h2>Grand titre</h2><input class="inter" type="checkbox" aria-label="Afficher le grand titre" ${p.sansTitre ? '' : 'checked'}></div><input class="saisie" maxlength="18" aria-label="Ligne 1" value="${ech(c.lignes[0])}"><input class="saisie" maxlength="18" aria-label="Ligne 2" value="${ech(c.lignes[1])}"><input class="saisie" maxlength="34" aria-label="Petit texte" placeholder="Petit texte" value="${ech(c.sous)}"></div>`), [on, a, b, d] = z.querySelectorAll('input'); on.onchange = () => { p.sansTitre = !on.checked; change(); }; a.oninput = b.oninput = d.oninput = () => { p.carteTitre = { ...p.carteTitre, lignes: [a.value, b.value], sous: d.value }; change(); }; a.onfocus = b.onfocus = () => { jouer(false); if (mt.titre) aller(S.versPrise(mt.titre.debut + 1.4, mt.g)); }; volet.append(z); }
      for (const a of p.animations ?? []) {
        const x = el(`<div class="anim ${a.actif === false ? 'eteint' : ''}"><button class="heure" title="Aller à ce moment">${duree(a.debut)}</button>${a.type === 'image' ? `<img alt="" src="${V.url(id, a.nom)}"><span class="libre">${ech(a.titre)}</span><button class="rond" aria-label="Plein écran ou cadre" title="Plein écran ou cadre">${icone(a.cadre === 'plein' ? 'image' : 'ecran')}</button>` : `<input type="text" aria-label="Texte" value="${ech(texteDe(a))}" ${a.texte == null ? 'readonly' : ''}>`}<button class="rond ici" aria-label="Placer ici" title="Placer à l'endroit de la lecture">${icone('epingle')}</button><input class="inter" type="checkbox" aria-label="Afficher" ${a.actif !== false ? 'checked' : ''}><button class="rond" aria-label="Supprimer">${icone('corbeille')}</button></div>`);
        q('.heure', x).onclick = () => { jouer(false); aller(a.debut + 0.7); }; const i = q('input[type=text]', x); if (i) { i.oninput = () => { a.texte = i.value; change(); }; i.onfocus = () => { jouer(false); aller(a.debut + 0.7); }; } else q('.rond', x).onclick = () => { a.cadre = a.cadre === 'plein' ? 'carte' : 'plein'; change(); montrer('textes', true); };
        q('.ici', x).onclick = () => { const d = net(t) - a.debut; a.debut = net(a.debut + d); a.fin = net(Math.min(p.duree, a.fin + d)); if (a.etapes) a.etapes = a.etapes.map(e => ({ ...e, t: net(e.t + d) })); if (a.type === 'accroche') a.type = 'mot_cle'; p.animations.sort((a, b) => a.debut - b.debut); change(); montrer('textes', true); };
        q('.inter', x).onchange = e => { a.actif = e.target.checked; x.classList.toggle('eteint', !a.actif); change(); }; [...x.querySelectorAll('button')].at(-1).onclick = () => { p.animations = p.animations.filter(y => y !== a); change(); montrer('textes', true); }; volet.append(x);
      }
      if (parle && !p.mots) volet.append(el('<p class="doux">Ce style écrit ce que tu dis.</p>'), ecouterVoix('textes'));
      if (parle && p.mots) { // chaque mot se met en valeur d'un clic, chaque phrase se corrige
        const forts = motsForts(p); volet.append(el('<p class="doux">Touche un mot pour le mettre en valeur.</p>'));
        for (const f of phrases()) { if (coupeDe(f)) continue; const x = el(`<div class="phrase mots"><button class="heure">${duree(f.debut)}</button><span></span><button aria-label="Corriger cette phrase">${icone('crayon')}</button></div>`), z = q('span', x); f.mots.forEach((m, k) => { const b = el(`<button class="mot ${forts[f.i + k].fort ? 'fort' : ''}">${ech(m.mot)}</button>`); b.onclick = () => { const on = !b.classList.contains('fort'); b.classList.toggle('fort', on); p.mots = p.mots.with(f.i + k, { ...p.mots[f.i + k], fort: on }); jouer(false); aller(m.t + 0.25); change(); }; z.append(b, ' '); });
          q('.heure', x).onclick = () => aller(f.debut); q('button:last-child', x).onclick = () => { const a = el(`<textarea rows="2" aria-label="Corriger la phrase">${ech(f.mots.map(m => m.mot).join(' '))}</textarea>`); z.replaceChildren(a); a.focus(); let fait; const ok = () => { if (fait) return; fait = true; const l = recaler(f.mots, a.value); p.mots = [...p.mots.slice(0, f.i), ...l, ...p.mots.slice(f.i + f.mots.length)]; change(); montrer('textes', true); }; a.onblur = ok; a.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } else if (e.key === 'Escape') { fait = true; montrer('textes', true); } }; }; volet.append(x); }
      }
      if (!p.animations?.length && !parle) volet.append(el(`<div class="attente courte">${icone('texte')}<p>Aucun texte pour l'instant.</p></div>`));
    },
    cadre() {
      volet.innerHTML = `<div id="fo">${boutons(['v', 'h'], { v: 'Vertical', h: 'Horizontal' }, FORMATS, p.format)}</div>${p.ecran && p.visage ? `<div id="di">${boutons(['bulle', 'cote', 'visage', 'ecran'], NOMS, MISES, p.disposition)}</div>` : ''}<div class="ligne"><span>Fond</span><div class="fonds">${Object.entries(FONDS).map(([k, c]) => `<button data-k="${k}" aria-label="${k}" aria-pressed="${k === p.fond}" style="background:${c}"></button>`).join('')}</div></div>${p.visage ? `<div class="ligne"><label for="zo">Zoom visage</label><input type="range" id="zo" min="1" max="2" step="0.01" value="${p.zoomVisage ?? 1}"></div><div class="ligne"><label for="dx">Gauche, droite</label><input type="range" id="dx" min="-0.3" max="0.3" step="0.01" value="${p.dx ?? 0}"></div><div class="ligne"><label for="mi">Miroir</label><input class="inter" type="checkbox" id="mi" ${p.miroir ? 'checked' : ''}></div>` : ''}<div class="ligne"><label for="ma">Signature</label><input class="saisie" data-tape id="ma" maxlength="28" placeholder="@toi" value="${ech(p.marque)}"></div>`;
      surChoix(q('#fo', volet), k => { p.format = k; regler({ format: k }); change(); }); if (q('#di', volet)) surChoix(q('#di', volet), k => { p.disposition = k; regler({ disposition: k }); change(); }); surChoix(q('.fonds', volet), k => { p.fond = k; regler({ fond: k }); change(); });
      if (p.visage) { q('#zo', volet).oninput = e => { p.zoomVisage = +e.target.value; change(); }; q('#dx', volet).oninput = e => { p.dx = +e.target.value; change(); }; q('#mi', volet).onchange = e => { p.miroir = e.target.checked; change(); }; } q('#ma', volet).oninput = e => { p.marque = e.target.value; regler({ marque: p.marque }); change(); };
      if (!p.visage) return; const alterne = leStyle(p).alterne > 1, un = x => () => { poserPlan({ debut: net(t), fin: net(Math.min(p.duree, t + 3)), ...x }); montrer('cadre', true); }, TYPE = x => x.nom === 'visage' ? 'Visage en grand' : x.nom ? 'Écran entier' : 'Zoom';
      volet.append(el('<h2>Plans</h2>'), rang(...(p.ecran ? [bouton('Visage', 'personne', un({ nom: 'visage' })), bouton('Écran', 'ecran', un({ nom: 'entier' }))] : []), ...(alterne ? [] : [bouton('Zoom', 'loupe', un({ zoom: 1.3 }))]))); if (alterne) volet.append(el('<p class="doux">Ce style alterne déjà les plans serrés et larges.</p>'));
      for (const x of p.plans ?? []) { if (!x.nom && alterne) continue; const y = el(`<div class="anim"><button class="heure">${duree(x.debut)}</button><span class="libre">${TYPE(x)}</span><input type="number" min="1" max="600" step="0.5" aria-label="Durée en secondes" value="${net(x.fin - x.debut)}"><small>s</small><button class="rond" aria-label="Supprimer">${icone('corbeille')}</button></div>`); q('.heure', y).onclick = () => aller(x.debut + 0.5); q('input', y).onchange = e => { const suite = p.plans[p.plans.indexOf(x) + 1]?.debut ?? p.duree; x.fin = net(Math.min(suite, x.debut + Math.max(1, +e.target.value || 1))); change(); montrer('cadre', true); }; q('.rond', y).onclick = () => { p.plans = p.plans.filter(z => z !== x); change(); montrer('cadre', true); }; volet.append(y); }
    },
    async son() {
      E.musiques = await studio.musiques(); if (onglet !== 'son') return; const z = el('<div class="liste-styles" role="group" aria-label="Musique"></div>'), ligne = (t, i, on, f) => { const b = el(`<button aria-pressed="${on}">${icone(i)}<span><b>${ech(t)}</b></span></button>`); b.onclick = () => { f(); chargerZik(); change(); montrer('son', true); }; z.append(b); }, m = p.musique;
      ligne('Sans musique', 'rien', !m, () => { delete p.musique; }); if (m && !m.commune) ligne(m.titre, 'note', true, () => {}); for (const x of E.musiques) ligne(x.titre, 'note', m?.commune && m.nom === x.nom, () => { p.musique = { nom: x.nom, titre: x.titre, sous: m?.sous ?? 17, commune: true }; });
      const ajouter = async f => { const x = await studio.ajouterMusique(f); if (!x) return; p.musique = { ...x, sous: m?.sous ?? 17, commune: true }; chargerZik(); change(); montrer('son', true); }, plus = bouton('Ajouter une musique', 'plus', () => ajouter());
      volet.append(el('<h2>Musique</h2>'), z, plus); if (m) { const v = el(`<div class="ligne"><label for="vz">Volume</label><input type="range" id="vz" min="6" max="30" step="0.5" value="${36 - (m.sous ?? 17)}"></div>`); q('input', v).oninput = e => { m.sous = 36 - e.target.value; niveauZik(); change(); }; volet.append(v); }
      const f = el(`<div class="ligne"><label for="ve">Effets sonores</label><input type="range" id="ve" min="0" max="1.6" step="0.05" value="${p.effets ?? 1}"></div>`); q('input', f).oninput = e => { p.effets = +e.target.value; change(); }; q('input', f).onchange = () => { const s = mt.sons[0]; if (s) jouerEffet(s.nom, s.vol); }; volet.append(f, el(`<p class="doux">${mt.sons.length ? `${pluriel(mt.sons.length, 'effet')} dans cette vidéo` : 'Ce style ne pose pas de sons ici.'}</p>`));
    },
    async sortie() {
      const f = (await studio.lire(id)).fichiers; if (onglet !== 'sortie') return; volet.append(bouton(f.includes('final.mp4') ? 'Refaire la vidéo' : 'Créer la vidéo', 'film', sortir, '')); if (f.includes('final.mp4')) volet.append(bouton('Ouvrir le dossier', 'dossier', () => studio.montrer(id, 'final.mp4')));
      const m = p.miniature ??= { titre: [p.titre.slice(0, 26), ''], surtitre: '', orange: '', t: net((mt.g[0]?.[0] ?? 0) + 1) }, z = el(`<div class="bloc mini-bloc"><img class="mini" alt="Miniature" ${f.includes('miniature.jpg') ? `src="${V.url(id, 'miniature.jpg')}?${Date.now()}"` : 'hidden'}><div class="pile"><h2>Miniature</h2><input class="saisie" maxlength="36" aria-label="Petit texte" placeholder="Petit texte" value="${ech(m.surtitre)}"><input class="saisie" maxlength="26" aria-label="Ligne 1" value="${ech(m.titre[0])}"><input class="saisie" maxlength="26" aria-label="Ligne 2" value="${ech(m.titre[1])}"></div></div>`), [a, b, c] = z.querySelectorAll('input');
      let tm; const refaireMini = async () => { m.surtitre = a.value; m.titre = [b.value, c.value]; garder(); await miniature(); const i = q('img', z); i.hidden = false; i.src = `${V.url(id, 'miniature.jpg')}?${Date.now()}`; }; a.oninput = b.oninput = c.oninput = () => { clearTimeout(tm); tm = setTimeout(() => refaireMini().catch(rate), 500); };
      q('.pile', z).append(bouton('Image à la lecture', 'camera', () => { m.t = net(t); return refaireMini(); })); volet.append(z);
      for (const [k, x] of Object.entries(p.legendes ?? {})) { const c = el(`<div class="bloc"><div class="ligne"><h2>${ech(RESEAUX[k] ?? k)}</h2><span class="rang"><button class="rond" aria-label="Copier la légende">${icone('copier')}</button>${RESEAUX[k] ? `<button class="gros petit calme">Ouvrir${icone('dehors')}</button>` : ''}</span></div><textarea rows="5" aria-label="Légende ${ech(k)}">${ech(x)}</textarea></div>`), copier = () => navigator.clipboard.writeText(q('textarea', c).value); q('textarea', c).oninput = e => { p.legendes[k] = e.target.value; garder(); }; q('.rond', c).onclick = () => copier().then(() => avis('Copié'), rate); const o = q('.gros', c); if (o) o.onclick = () => copier().then(() => { avis('Légende copiée. Choisis ta vidéo, puis colle.', 6); if (f.includes('final.mp4')) studio.montrer(id, 'final.mp4'); return studio.site(k); }).catch(rate); volet.append(c); }
    },
  };
  const habiller = (i, s) => { i.style.cssText = `background:${s.textes === 'cartes' ? s.couleurs.fond : '#6f553d'};color:${s.couleurs.texte};box-shadow:inset 0 -5px ${s.couleurs.accent}`; };
  const montrer = (k, reste) => { const h = reste ? volet.scrollTop : 0; onglet = k; for (const b of n.querySelectorAll('[data-o]')) b.setAttribute('aria-selected', b.dataset.o === k); volet.replaceChildren(); Promise.resolve(volets[k]()).then(() => { if (onglet === k) volet.scrollTop = h; }).catch(rate); };
  q('.onglets', n).onclick = e => { const b = e.target.closest('[data-o]'); if (b) montrer(b.dataset.o); }; montrer('montage');
  depot(q('.scene', n), f => travail ? avis('Attends la fin.') : (/\.(mp3|m4a|wav)$/i.test(f) ? studio.ajouterMusique(f).then(x => { p.musique = { ...x, sous: 17, commune: true }; chargerZik(); change(); montrer('son'); }) : ajouterImage(f)).catch(rate));
  const prevenir = (titre, texte = p.titre) => studio.prevenir({ titre, texte }).catch(() => {}); // seulement si l'app n'est pas devant
  let arrete = false; const occupe = async (nom, texte, f, ouvrir = voile) => {
    if (travail) return avis("Une chose à la fois : l'aigle travaille."); travail = nom; arrete = false; jouer(false); let w; try { w = ouvrir(texte); return await f(w); } catch (e) { if (arrete) { avis("Arrêté. Rien n'a changé."); return; } if (nom !== 'ecoute') prevenir(nom === 'export' ? "La vidéo n'est pas finie" : "Le montage s'est arrêté", enClair(e)); throw e; } finally { w?.fin(); travail = null; }
  };
  /// L'IA travaille sans cacher l'éditeur. On range d'abord ce qui attend d'être gardé : l'aperçu en direct ne doit entrer ni dans le fichier, ni dans « Annuler ».
  const enDirect = (texte, retouche, f) => occupe('ia', texte, f, t => direct({ n, p, mt: () => mt, refaire: refaireMt, regarder, eclat: g => eclats.push({ ...g, t0: performance.now() }) }, t, { retouche, arreter: E.reg.ia === 'compte' ? undefined : () => { arrete = true; studio.arreterIA(); } }));
  const demanderIA = async (w, l, demande) => { if (arrete) throw new Error('Arrêté.'); if (mem) await ecrire(); if (mp) memoriser(); w.lire(l, contexte(l)).catch(console.error); const r = await demande(); if (arrete) throw new Error('Arrêté.'); await w.conclure(r.texte); return r; };

  // ---- écouter, puis décider
  async function ecouter(w) {
    if (p.mots) return; if (!E.reg.modele && !await demander("Télécharger l'écoute", `Un modèle libre (Whisper, ${mo(POIDS)}) écrit ce que tu dis. Il reste sur ton ordinateur, ta voix aussi. Une seule fois.`, 'Télécharger', 'Plus tard')) throw new Error('Sans ce modèle, je ne peux pas lire tes phrases.');
    const x = await V.pourWhisper(son), sr = 16000, blocs = []; // morceaux de 25 s au plus, coupés dans les silences
    for (const [a, b] of p.paroles.flatMap(([a, b]) => { const r = []; for (; b - a > 25; a += 25) r.push([a, a + 25]); return [...r, [a, b]]; })) { const d = blocs.at(-1); if (d && b - d[0] < 25 && a - d[1] < 2.5) d[1] = b; else blocs.push([a, b]); }
    const morceaux = blocs.map(([a, b]) => { const d = Math.max(0, a - 0.15); return { debut: d, son: x.slice(Math.round(d * sr), Math.round((b + 0.25) * sr)) }; });
    const essai = appareil => new Promise((ok, non) => { const f = new Worker('transcrire.js', { type: 'module' }); f.onerror = e => { f.terminate(); non(new Error(e.message || "L'écoute n'a pas démarré.")); }; f.onmessage = ({ data: m }) => { if (m.type === 'telechargement') { w.dire(m.fait < m.total * 0.999 ? `Téléchargement, ${mo(m.fait)}` : "L'aigle ouvre ses oreilles"); w.avance(m.fait / m.total); } else if (m.type === 'avance') { w.dire("L'aigle écoute"); w.avance(m.fait / m.total); } else { f.terminate(); m.type === 'fini' ? ok(m.mots) : non(new Error(m.message)); } }; f.postMessage({ morceaux, appareil }); });
    let mots; const gpu = window.essaiSansGpu ? null : await navigator.gpu?.requestAdapter().catch(() => null);
    try { mots = await essai(gpu ? 'webgpu' : 'wasm'); } catch (e) { if (!gpu) throw e; console.warn('carte graphique :', e.message); mots = await essai('wasm'); }
    if (!mots.length) throw new Error("Je n'entends aucun mot dans cette vidéo."); p.mots = recoller(mots.sort((a, b) => a.t - b.t)); await regler({ modele: true }); change(); await ecrire();
  }
  const transcrire = () => occupe('ecoute', "L'aigle écoute", ecouter);
  function prix() { return Math.max(1, Math.ceil(p.duree / (E.compteur?.dureeMax ?? 180))); }
  const commun = (l, nbEcrans) => ({ ecran: !!p.ecran && p.visage, duree: p.duree, profil: quiSuisJe(), phrases: l.map(({ debut, fin, mots }) => ({ debut, fin, mots: mots.map(({ t, mot }) => ({ t, mot })) })), nbEcrans, style: leStyle(p), images: (p.images ?? []).map(i => i.titre) });
  const contexte = l => ({ act, duree: p.duree, phrases: l, ecran: !!p.ecran && p.visage, images: p.images ?? [] });
  function appliquer(r, l, demande) {
    const d = lireJson(r.texte); if (!d) throw new Error("La réponse de l'IA est illisible. Relance-la."); const s = nettoyer(d, contexte(l)); if (s.notes.length) console.log('écarté :', s.notes.join(' ; '));
    const placees = new Set(s.animations.filter(a => a.type === 'image').map(a => a.nom)), gardees = (p.animations ?? []).filter(a => a.type === 'image' && !placees.has(a.nom) && !demande); // une image posée à la main reste
    Object.assign(p, { coupes: s.coupes, plans: s.plans, animations: [...s.animations, ...gardees], forts: s.forts, moments: s.moments, mots: corriger(demande ? p.mots : p.mots.map(({ fort, ...m }) => m), s.corrections) }); if (s.carteTitre) p.carteTitre = s.carteTitre; if (Object.keys(s.legendes).length) p.legendes = s.legendes; if (s.miniature.titre.some(Boolean)) p.miniature = s.miniature;
    if (demande && s.style && Object.keys(s.style).length) { const a = leStyle(p), x = s.style; p.styleLocal = nettoyerStyle({ ...a, ...x, nom: a.nom, phrase: a.phrase, couleurs: { ...a.couleurs, ...x.couleurs }, sons: { ...a.sons, ...x.sons }, image: { ...a.image, ...x.image } }, 'local'); }
    if (r.reste != null) { E.compteur = { ...E.compteur, montages: r.reste }; dessinerMenu(); } if (!demande) p.ia = { doute: s.doute, dollars: r.dollars, echanges: [] }; else (p.ia.echanges ??= []).push({ moi: demande, lui: s.reponse || "C'est fait." }); if (r.montage) { p.ia.montage = r.montage; p.ia.retouches = r.retouches; } change();
  }
  const patience = async (w, de, f) => { let x = de; w.avance(x); const tic = setInterval(() => w.avance(x += (0.95 - x) * 0.03), 1000); try { return await f(); } finally { clearInterval(tic); } };
  async function monterIA() {
    if (!etatIA().ok) { montrer('montage'); return avis("Choisis d'abord qui monte ta vidéo."); }
    const fait = await enDirect("L'aigle écoute", false, async w => {
      await ecouter(w); w.dire('Il regarde ta vidéo'); w.avance(0.2); const l = phrases(), voix = l.map(f => f.debut + 0.4), portraits = p.visage ? Array.from({ length: Math.min(12, voix.length) }, (_, i) => voix[Math.floor(i * voix.length / Math.min(12, voix.length))]) : [];
      const pas = Math.max(2, p.duree / 40), vues = p.ecran ? Array.from({ length: Math.floor((p.duree - 0.5) / pas) + 1 }, (_, i) => 0.5 + i * pas) : [], planches = [];
      const donnees = commun(l, 0), r = await demanderIA(w, l, async () => {
        for (let i = 0; i < vues.length; i += 20) planches.push(await V.planche(id, p.ecran, vues.slice(i, i + 20), p.decalage ?? 0)); if (portraits.length) planches.push(await V.planche(id, p.camera, portraits)); if (arrete) throw new Error('Arrêté.');
        w.dire('Il réfléchit'); return patience(w, 0.35, () => studio.decider({ moyen: E.reg.ia, tache: 'montage', images: planches, donnees: { ...donnees, nbEcrans: planches.length - (portraits.length ? 1 : 0) } }));
      }); appliquer(r, l); await miniature(); await ecrire(); return true;
    });
    if (fait) { montrer('montage'); aller(mt.g[0]?.[0] ?? 0); avis('Montage prêt. Tout se corrige.'); prevenir('Ton montage est prêt'); }
  }
  async function retoucher(demande) {
    if (!etatIA().ok && !(E.reg.ia === 'compte' && p.ia?.retouches > 0)) return versPage(etatIA().page); const avant = JSON.stringify(p.miniature);
    const fait = await enDirect('Il corrige', true, async w => { await ecouter(w); const l = phrases(), donnees = { ...commun(l, 0), actuel: versIA(p), demande }; appliquer(await demanderIA(w, l, () => patience(w, 0.1, () => studio.decider({ moyen: E.reg.ia, tache: 'retouche', images: [], montage: p.ia?.montage, donnees }))), l, demande); if (JSON.stringify(p.miniature) !== avant) await miniature(); await ecrire(); return true; });
    if (fait) { montrer('montage'); avis('C\'est changé. La flèche en haut annule.'); prevenir('Ta retouche est prête'); }
  }
  async function miniature() {
    const m = p.miniature ?? { titre: [p.titre], surtitre: '', orange: '', t: (mt.g[0]?.[0] ?? 0) + 1 }, i = await V.imageA(id, p.visage ? p.camera : p.ecran, m.t); if (!i) return;
    const [W, H] = TAILLE[p.format], c = new OffscreenCanvas(W, H); dessinerMiniature(c.getContext('2d'), W, H, i, m); await V.ecrireImage(id, 'miniature.jpg', c);
  }
  async function sortir() {
    const fini = await occupe('export', 'Je fabrique ta vidéo', async w => {
      const a = new AbortController(), b = el('<button class="gros calme">Arrêter</button>'); b.onclick = () => a.abort(); q('.attente', w.v).append(b); await ecrire();
      try { await V.exporter({ id, projet: p, style: leStyle(p), son, act, avance: w.avance, arret: a.signal }); await miniature(); return true; } catch (e) { if (e instanceof V.Arret) return avis('Arrêté.'); throw e; }
    });
    if (fini) { avis('Ta vidéo est prête.'); prevenir('Ta vidéo est prête'); studio.montrer(id, 'final.mp4'); } montrer('sortie');
  }
  if (window.essai) window.essai = { p: () => p, mt: () => mt, aller, jouer, montrer, monterIA, retoucher, transcrire, sortir, change, annuler: () => revenir(passe, futur), refaire: () => revenir(futur, passe), miniature, ajouterImage, temps: () => t, videos: [cam, ecr], exporter: x => V.exporter({ id, projet: p, style: leStyle(p), son, act, ...x }), id };
};
