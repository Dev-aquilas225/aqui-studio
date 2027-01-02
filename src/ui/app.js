// Aqui Studio, l'écran : l'accueil et l'enregistrement. Le montage est dans editeur.js, les pages du menu dans pages.js.
import * as V from './medias.js'; import { Prise, appareils, ouvrirCamera, ouvrirEcran, finir, mesurer } from './prise.js'; import { TAILLE, mise, clef, dessiner } from './scene.js'; import { manier } from './manier.js'; import { bougerCadre } from './places.js'; import { FIXES, PAR_DEFAUT, nettoyerStyle, trouverStyle } from './styles.js'; import { musiqueDe } from './sons.js';
import { q, E, avis, rate, regler, ecran, auDepart, pages, aller, voile, demander, boutons, surChoix, options, choixIA, etatIA, IAS, logoIA, prete, choisie, prendreIA, verifierLaMienne, lireCompteur, dessinerMenu, depot, dialogue, recharger, auSolde, deRetour } from './base.js';
import { MISES, NOMS, FORMATS } from './editeur.js'; import './pages.js'; import './motion/page.js'; import './motion/mes-styles.js'; import { nettoyerVariante } from './motion/variante.js'; import './aide.js'; import './bienvenue.js'; import './dictee.js'; import { proposerImport } from './importer.js'; import { icone, aigle, duree, ech, el } from './outils.js';
const montage = id => pages.monter(id), accueil = () => pages.accueil();

// ---------------------------------------------------------------- accueil
pages.accueil = async () => {
  const n = el(`<div class="page accueil"><div class="entree"><button class="carte un" id="neuf">${aigle()}<b><i class="rouge"></i>Enregistrer</b></button><button class="carte deux" id="importer">${icone('importer')}<b>Importer</b></button></div><div id="ia"></div><div class="videos"></div></div>`);
  ecran(['<h1>Mes vidéos</h1>'], n, 'accueil');
  q('#neuf', n).onclick = () => prise().catch(rate); q('#importer', n).onclick = () => importer().catch(rate); depot(n, f => importer(f).catch(rate));
  const porte = () => { // tant que personne ne monte, on propose les façons
    const z = q('#ia', n), e = etatIA(), vide = E.reg.ia === 'compte' && E.compteur?.montages === 0; z.replaceChildren(); if (e.ok) return;
    const la = ['claude', 'chatgpt'].filter(prete), pris = k => { porte(); proposerImport(k); };
    if (!E.reg.ia && la.length === 1) { const k = la[0], b = el(`<div class="bandeau">${logoIA(k)}<b>Ton ${IAS[k].nom} est déjà sur cet ordinateur</b><button class="gros petit">L'utiliser</button></div>`); q('button', b).onclick = () => prendreIA(k).then(() => pris(k)).catch(rate); z.append(b); }
    else if (E.reg.ia) { const b = el(`<div class="bandeau">${logoIA(choisie())}<b>${E.reg.ia === 'gemini' ? 'Il manque ta clé Gemini' : E.reg.ia === 'chatgpt' ? 'ChatGPT est déconnecté' : E.reg.ia !== 'compte' ? 'Claude est déconnecté' : vide ? 'Il ne te reste plus de plumes' : 'Ton compte ne répond pas'}</b><button class="gros petit">${vide ? 'Recharger' : E.reg.ia === 'compte' ? 'Voir' : 'Reconnecter'}</button></div>`); q('button', b).onclick = () => vide ? recharger() : aller(e.page); z.append(b); }
    else z.append(el('<h2>Qui monte tes vidéos ?</h2>'), choixIA(pris));
  };
  porte(); auSolde(porte); Promise.resolve(verifierLaMienne()).then(x => x && n.isConnected && porte());
  const l = await studio.lister(); if (l.length && n.isConnected) q('#haut h1').append(el(`<small class="nb">${l.length}</small>`)); for (const p of l) {
    const v = el(`<div class="video"><button><div class="vue">${p.brut ? icone('magie') : p.fichiers.includes('miniature.jpg') ? `<img alt="" src="${V.url(p.id, 'miniature.jpg')}">` : icone(p.motion ? 'formes' : 'film')}</div><b>${ech(p.titre)}</b><small>${p.brut ? 'À récupérer' : duree(p.duree)}</small></button><button class="rond" aria-label="Mettre « ${ech(p.titre)} » à la corbeille">${icone('corbeille')}</button></div>`);
    q('button', v).onclick = () => (p.motion ? aller('animer', p.id) : p.brut ? recuperer(p.id) : montage(p.id)).catch(rate);
    q('.rond', v).onclick = async () => { if (await demander('Mettre à la corbeille ?', `« ${p.titre} » et tous ses fichiers. Tu pourras les reprendre dans la corbeille de l'ordinateur.`, 'Corbeille', 'Garder')) studio.jeter(p.id).then(() => v.remove(), rate); };
    q('.videos', n).append(v);
    if (!p.brut && !p.fichiers.includes('miniature.jpg') && p.camera && p.visage !== false) V.imageA(p.id, p.camera, Math.min(1.5, p.duree / 2)).then(i => { if (!i) return; const c = Object.assign(document.createElement('canvas'), { width: 340, height: 425 }), k = Math.max(340 / i.w, 425 / i.h); i.dessiner(c.getContext('2d'), 0, 0, i.w, i.h, (340 - i.w * k) / 2, (425 - i.h * k) * 0.4, i.w * k, i.h * k); q('.vue', v).replaceChildren(el(`<img alt="" src="${c.toDataURL('image/jpeg', 0.8)}">`)); }).catch(() => {});
  }
};
const base = async () => { const m = E.reg.musique && (await studio.musiques()).find(x => x.nom === E.reg.musique), duStyle = m ? null : await musiqueDe(trouverStyle(E.reg.style ?? PAR_DEFAUT, E.perso)).catch(() => null); return { format: E.reg.format ?? 'v', disposition: E.reg.disposition ?? 'bulle', fond: E.reg.fond ?? 'noir', silences: true, marque: E.reg.marque ?? '', miroir: false, style: E.reg.style ?? PAR_DEFAUT, ...m ? { musique: { ...m, sous: 17, commune: true } } : duStyle ? { musique: duStyle } : {} }; };
const nomDuJour = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ', ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
async function importer(fichier) {
  const id = await studio.creer({ titre: nomDuJour(), ...await base(), brut: true }); let r; try { r = await studio.importer(id, fichier); } catch (e) { await studio.jeter(id); throw e; } if (!r) return studio.jeter(id);
  try { const { id: _, fichiers, brut, ...p } = await studio.lire(id); Object.assign(p, { titre: r.titre, camera: r.nom, importe: true }, await mesurer(id, { camera: r.nom })); if (!p.visage) throw new Error("Ce fichier n'a pas d'image."); await studio.garder(id, p); await montage(id); } catch (e) { await studio.jeter(id); throw e; }
}
async function recuperer(id) { const w = voile('Je récupère ta prise'); try { await finir(id, w.avance); } finally { w.fin(); } await montage(id); }

// ---------------------------------------------------------------- enregistrer
pages.prise = prise; async function prise() {
  const acces = await studio.acces(), c = { format: E.reg.format ?? 'v', disposition: E.reg.disposition ?? 'bulle', source: null, affichage: null };
  const n = el(`<div class="prise"><div class="scene"><canvas></canvas></div><div class="colonne"><div class="sources"></div><div class="champ">${icone('camera')}<select id="cam" aria-label="Caméra"></select></div><div class="champ">${icone('micro')}<select id="mic" aria-label="Micro"></select></div><div class="niveau"><i></i></div><div class="champ">${icone('palette')}<select id="sty" aria-label="Style de montage">${options(Object.fromEntries([...E.perso, ...FIXES].map(x => [x.id, x.nom])), E.reg.style ?? PAR_DEFAUT)}</select></div><div id="fo"></div><div id="di"></div><button class="lien" id="rem" hidden>Remettre à sa place</button><button class="gros" id="go" disabled><i class="rouge" style="display:none"></i>${icone('camera')}Enregistrer</button></div></div>`);
  const ret = el(`<button class="rond" aria-label="Retour">${icone('retour')}</button>`); ret.onclick = () => accueil().catch(rate);
  ecran([ret, '<h1>Nouvelle vidéo</h1>'], n);
  if (!acces.camera || !acces.micro) { avis("L'ordinateur bloque la caméra ou le micro. J'ouvre ses réglages.", 7); studio.reglagesSysteme(acces.camera ? 'micro' : 'camera'); }
  const toile = q('canvas', n), ctx = toile.getContext('2d'), vid = Object.assign(document.createElement('video'), { muted: true, playsInline: true }), img = new Image(); let flux, son, ana, vivant = true, prete;
  const fermer = () => { flux?.getTracks().forEach(t => t.stop()); son?.close(); son = null; };
  auDepart(() => { vivant = false; fermer(); });
  q('#fo', n).innerHTML = boutons(['v', 'h'], { v: 'Vertical', h: 'Horizontal' }, FORMATS, c.format); surChoix(q('#fo', n), k => { c.format = k; c.choix = null; regler({ format: k }); });
  q('#di', n).innerHTML = boutons(['bulle', 'cote', 'visage', 'ecran'], NOMS, MISES, c.disposition); surChoix(q('#di', n), k => { c.disposition = k; c.choix = null; regler({ disposition: k }); });
  async function brancher() {
    fermer(); q('#go', n).disabled = true; const cam = q('#cam', n).value, mic = q('#mic', n).value;
    if (!mic || !acces.micro) return avis("Branche un micro : c'est ta voix qui guide le montage.", 7);
    try { const f = await ouvrirCamera({ camera: cam && acces.camera ? cam : null, micro: mic && acces.micro ? mic : null }); if (!vivant) return f.getTracks().forEach(t => t.stop()); flux = f; } catch (e) { flux = null; rate(new Error(e.name === 'NotFoundError' || e.name === 'NotReadableError' ? "La caméra ou le micro ne répond pas. Une autre app s'en sert peut-être." : e.message)); return; }
    vid.srcObject = flux.getVideoTracks().length ? flux : null; if (vid.srcObject) vid.play().catch(() => {});
    son = new AudioContext(); ana = son.createAnalyser(); ana.fftSize = 1024; son.createMediaStreamSource(flux).connect(ana); q('#go', n).disabled = false;
  }
  const remplir = (s, l, vide, garde) => { s.innerHTML = l.map(d => `<option value="${ech(d.id)}">${ech(d.nom || 'Appareil')}</option>`).join('') + (vide ? `<option value="">${vide}</option>` : ''); s.value = l.some(d => d.id === garde) ? garde : l[0]?.id ?? ''; };
  let l = await appareils(); if (l.cameras[0]?.nom === '' || l.micros[0]?.nom === '') { (await ouvrirCamera({ camera: l.cameras[0]?.id, micro: l.micros[0]?.id }).catch(() => null))?.getTracks().forEach(t => t.stop()); l = await appareils(); }
  if (!vivant) return; remplir(q('#cam', n), l.cameras, 'Sans caméra', E.reg.camera); remplir(q('#mic', n), l.micros, '', E.reg.micro);
  q('#cam', n).onchange = e => { regler({ camera: e.target.value }); brancher(); }; q('#mic', n).onchange = e => { regler({ micro: e.target.value }); brancher(); };
  q('#sty', n).onchange = e => regler({ style: e.target.value }); brancher();
  (async () => { // les écrans et les fenêtres
    const z = q('.sources', n), { refuse, l } = await studio.sources().catch(() => ({ l: [], refuse: true })), vide = { id: '', nom: 'Sans écran' };
    if (refuse || !l.length) { const b = el(`<button style="grid-column:1/-1;padding:14px;font-size:13px">Autoriser l'écran, puis relancer Aqui Studio</button>`); b.onclick = () => studio.reglagesSysteme('ecran'); z.append(b); }
    for (const s of [...l.sort((a, b) => b.ecran - a.ecran), vide]) {
      const b = el(`<button aria-pressed="false">${s.image ? `<img alt="" src="${s.image}">` : `<div class="vide">${icone('rien')}</div>`}<span>${ech(s.nom)}</span></button>`);
      b.onclick = () => { for (const x of z.children) x.setAttribute('aria-pressed', x === b); c.source = s.id || null; c.affichage = s.ecran ? s.affichage || 'principal' : null; img.src = s.image ?? ''; c.image = !!s.image; }; z.append(b); if (s === l[0] || (!l.length && !s.id)) b.click();
    }
  })();
  // la bulle et l'écran se placent avant même de filmer : on les fait glisser, on tire un coin. L'app s'en souvient
  const sans = () => ({ sansEcran: !c.source, sansVisage: !vid.srcObject }), k = () => clef(c.disposition, sans()), places = () => E.reg.cadres?.[c.format], ici = () => mise(c.format, c.disposition, sans(), places()); let depart = null;
  const placer = x => { const l = { ...places() }; if (x) l[k()] = { ...l[k()], ...x }; else delete l[k()]; E.reg.cadres = { ...E.reg.cadres, [c.format]: l }; }, deux = m => m.vo > 0.5 && m.eo > 0.5;
  const main = manier(q('.scene', n), toile, {
    taille: () => TAILLE[c.format], libre: () => !prete && deux(ici()), cle: b => b.genre, choisie: () => c.choix, choisir: b => { c.choix = b?.genre ?? null; }, debut: () => { depart = ici()[c.choix]; }, bouger: d => placer({ [c.choix]: bougerCadre(depart, d, TAILLE[c.format]) }), fini: () => regler({ cadres: E.reg.cadres }),
    enlever: () => q(`#di [data-k=${c.choix === 'visage' ? 'ecran' : 'visage'}]`, n).click(),
  }); q('#rem', n).onclick = () => { placer(null); regler({ cadres: E.reg.cadres }); };
  const tampon = new Float32Array(1024);
  (function voir() {
    if (!vivant) return; requestAnimationFrame(voir); const [W, H] = TAILLE[c.format]; if (toile.width !== W / 2) { toile.width = W / 2; toile.height = H / 2; }
    const cam = vid.srcObject && vid.videoWidth, m = ici(), b = (genre, [x, y, w, h]) => ({ genre, x, y, w, h }); ctx.setTransform(0.5, 0, 0, 0.5, 0, 0); main.voir([b('ecran', m.ecran), b('visage', m.visage)]); q('#rem', n).hidden = prete || !places()?.[k()];
    dessiner(ctx, W, H, m, { fond: E.reg.fond ?? 'noir', ecran: c.image && img.complete ? { w: img.naturalWidth, h: img.naturalHeight, dessiner: (x, ...a) => x.drawImage(img, ...a) } : null, visage: cam ? { w: vid.videoWidth, h: vid.videoHeight, dessiner: (x, ...a) => x.drawImage(vid, ...a) } : null, miroir: true });
    if (ana && son) { ana.getFloatTimeDomainData(tampon); const v = Math.sqrt(tampon.reduce((s, x) => s + x * x, 0) / 1024); q('.niveau i', n).style.transform = `scaleX(${Math.max(0, Math.min(1, (20 * Math.log10(v + 1e-5) + 60) / 52)).toFixed(2)})`; }
  })();
  q('#go', n).onclick = async () => {
    if (prete) return; prete = true; q('#go', n).disabled = true; let e, compte, pr;
    try {
      if (!c.source && !vid.srcObject) throw new Error('Choisis un écran ou une caméra.');
      if (c.source) e = await ouvrirEcran(c.source); // tout de suite : l'ordinateur veut un clic récent
      pr = new Prise({ camera: flux, ecran: e, affichage: c.affichage }); await pr.preparer(); const id = await studio.creer({ titre: nomDuJour(), ...await base(), format: c.format, disposition: c.source ? c.disposition : 'visage', ...E.reg.cadres ? { cadres: structuredClone(E.reg.cadres) } : {}, brut: true }); await pr.ouvrir(id);
      compte = el('<div class="compte"></div>'); q('.scene', n).append(compte);
      for (const k of [3, 2, 1]) { compte.replaceChildren(el(`<span>${k}</span>`)); await new Promise(r => setTimeout(r, window.essaiRapide ? 400 : 900)); }
      flux = null; vivant = false; son?.close(); son = null; vid.srcObject = null; await tourner(pr);
    } catch (x) { pr?.fermer(); e?.getTracks().forEach(t => t.stop()); if (pr?.id && !pr.debut) studio.jeter(pr.id).catch(() => {}); compte?.remove(); prete = false; if (!vivant || pr) accueil(); else q('#go', n).disabled = false; rate(x.name === 'NotAllowedError' ? new Error("L'ordinateur a refusé de filmer l'écran. Vérifie son autorisation.") : x); }
  };
}

let enCours; studio.quand('souris', p => enCours?.p.souris(p)); studio.quand('commande', k => enCours?.[k === 'pause' ? 'pause' : 'stop']());
async function tourner(p) {
  const n = el(`<div class="attente" style="height:100%"><div id="barre" style="width:300px"><i id="point"></i><b>0:00</b><button id="pause" aria-label="Pause">${icone('pause')}</button><button id="stop" aria-label="Terminer">${icone('stop')}</button></div></div>`);
  ecran(['<h1>Ça tourne</h1>'], n, undefined, true); document.body.classList.add('tourne'); let tic, panne;
  await new Promise(async (ok, non) => {
    const dire = () => { const t = p.temps; q('b', n).textContent = duree(t); studio.etatBarre({ t, pause: !!p.pauseA }); };
    enCours = { p, pause: () => { const x = p.pause(); document.body.classList.toggle('en-pause', x); q('#pause', n).innerHTML = icone(x ? 'lecture' : 'pause'); dire(); }, stop: () => { enCours = null; ok(); } };
    q('#pause', n).onclick = () => enCours?.pause(); q('#stop', n).onclick = () => enCours?.stop();
    try { await p.demarrer(e => { panne = e; enCours?.stop(); }); await studio.barre(true); tic = setInterval(dire, 250); } catch (e) { enCours = null; non(e); }
  }).finally(() => { clearInterval(tic); document.body.classList.remove('en-pause', 'tourne'); studio.barre(false); });
  const w = voile('Je range ta prise');
  try { const x = await p.arreter(), { id: _, fichiers, ...projet } = await studio.lire(p.id); await studio.garder(p.id, { ...projet, ...x }); await finir(p.id, w.avance); } finally { w.fin(); }
  if (panne) avis('La prise a été arrêtée, mais tout est gardé.'); await montage(p.id);
}

/// Après une mise à jour : ce qui a changé, une seule fois
function nouveautes() { const d = dialogue(`<div class="pile nouveau">${aigle()}<h2>Version ${ech(E.sys.version)}</h2><ul>${E.sys.notes.map(n => `<li>${icone('ok')}${ech(n)}</li>`).join('')}</ul><button class="gros">C'est parti</button></div>`); q('.gros', d).onclick = () => d.close(); }
addEventListener('unhandledrejection', e => rate(e.reason)); for (const k of ['dragover', 'drop']) addEventListener(k, e => e.preventDefault()); // un fichier déposé à côté n'ouvre rien
[E.sys, E.reg, E.perso] = await Promise.all([studio.systeme(), studio.reglages(), studio.styles().then(l => { E.anims = l.filter(s => s?.motion === true).map(s => nettoyerVariante(s, s.id)); return l.filter(s => s?.motion !== true).map(s => nettoyerStyle(s, s.id)); }), ...[600, 700, 900].map(g => document.fonts.load(`${g} 20px Poppins`))]); document.body.classList.toggle('mac', E.sys.mac); window.aqui = { montage, accueil, prise, aller, pages, E };
E.compte = await studio.compte(); const solde = E.compte || E.reg.ia === 'compte' ? lireCompteur() : null; if (E.reg.ia === 'compte') await Promise.race([solde, new Promise(r => setTimeout(r, 1500))]); addEventListener('focus', () => deRetour().catch(rate));
studio.quand('maj', x => { E.maj = x; dessinerMenu(); }); const nouveau = !E.reg.accueilli && !(await studio.lister()).length; await (nouveau ? aller('bienvenue') : accueil()); E.maj = await studio.pret(); dessinerMenu();
if (E.reg.vue !== E.sys.version) { if (E.reg.vue && E.sys.notes.length && !nouveau) nouveautes(); regler({ vue: E.sys.version }); }
