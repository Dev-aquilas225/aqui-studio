// La dictée : un micro sur chaque champ où l'on écrit. Tu parles, le texte s'écrit. La voix ne sort pas de l'ordinateur.
import { E, avis, rate, regler, demander, POIDS } from './base.js'; import { el, icone, mo } from './outils.js'; import { couperSons } from './apercu.js'; import { reechantillonner } from './medias.js';
import { voixDans, calme, propre, place, glisser } from './oreille.js';

const CHAMPS = 'textarea:not([data-tape],[readonly]),input:not([type],[data-tape],[readonly]),input[type=text]:not([data-tape],[readonly])'; // data-tape : un @, un code, ça se tape
const dodo = ms => new Promise(r => setTimeout(r, ms));

// ---- l'oreille : Whisper dans un fil à part, gardé éveillé un moment
let fil, sieste, sansGpu = false;
const attendreFil = (f, m, but, surAvance) => new Promise((ok, non) => { f.onerror = e => non(new Error(e.message || "L'écoute n'a pas démarré.")); f.onmessage = ({ data: r }) => { if (r.type === but) ok(r); else if (r.type === 'erreur') non(new Error(r.message)); else if (r.type === 'telechargement') surAvance?.(r); }; f.postMessage(m); });
async function reveiller(surAvance) {
  if (fil) return fil; const gpu = !sansGpu && !window.essaiSansGpu && await navigator.gpu?.requestAdapter().catch(() => null), f = new Worker('transcrire.js', { type: 'module' });
  try { await attendreFil(f, { chauffer: true, appareil: gpu ? 'webgpu' : 'wasm' }, 'pret', surAvance); return fil = f; } catch (e) { f.terminate(); if (!gpu) throw e; sansGpu = true; return reveiller(surAvance); }
}
const endormir = () => { clearTimeout(sieste); sieste = setTimeout(() => { fil?.terminate(); fil = null; }, 90e3); };
async function lire(son) {
  const f = await reveiller(); try { return (await attendreFil(f, { dictee: son }, 'dit')).texte; } catch (e) { f.terminate(); fil = null; if (sansGpu) throw e; sansGpu = true; return (await attendreFil(await reveiller(), { dictee: son }, 'dit')).texte; }
}

// ---- le premier usage : le modèle se télécharge pendant que tu continues
let venue;
async function telecharger() {
  if (venue) return avis(`Téléchargement, ${mo(venue.fait)} sur ${mo(POIDS)}`);
  if (!await demander("Télécharger l'écoute", `Un modèle libre (Whisper, ${mo(POIDS)}) écrit ce que tu dis. Il reste sur ton ordinateur, ta voix aussi. Une seule fois.`, 'Télécharger', 'Plus tard')) return;
  venue = { fait: 0 }; let dit = 0; avis('Téléchargement. Tu peux continuer.');
  try { await reveiller(m => { venue.fait = Math.max(venue.fait, m.fait); if (Date.now() - dit > 5000) { dit = Date.now(); avis(`Téléchargement, ${mo(venue.fait)} sur ${mo(Math.max(m.total, POIDS))}`, 6); } }); await regler({ modele: true }); avis("C'est prêt. Touche le micro et parle.", 7); endormir(); }
  catch (e) { console.error(e); avis("Le téléchargement s'est arrêté. Vérifie Internet, puis touche encore le micro.", 8); } finally { venue = null; }
}

// ---- une dictée
let la = null;
const etat = (d, x) => { d.b.classList.remove('ouvre', 'ecoute', 'ecrit'); if (x) d.b.classList.add(x); d.b.setAttribute('aria-pressed', !!x); d.b.title = x ? 'Arrêter' : 'Dicter'; d.b.setAttribute('aria-label', d.b.title); d.c.classList.toggle('dicte', !!x); };

async function basculer(c, b) {
  if (la) { const meme = la.c === c; await la.finir(); if (meme) return; }
  if (!E.reg.modele) return telecharger();
  const actif = document.activeElement === c, court = c.tagName === 'INPUT', d = la = { c, b, court, blocs: [], total: 0, depuis: 0, vu: 0, sr: 48000, sur: '', partiel: '', crete: 0, lent: 0,
    trou: place(c.value, { court, refaire: !!c.closest('.phrase'), sel: actif ? [c.selectionStart, c.selectionEnd] : null }), ecrit: c.value, depart: c.value };
  d.finir = () => { d.clos = true; d.flux?.getTracks().forEach(t => t.stop()); if (!d.perdu) etat(d, 'ecrit'); return d.tout; };
  E.dicte = true; couperSons(); dispatchEvent(new Event('dictee')); if (!actif) c.focus({ preventScroll: true }); etat(d, 'ouvre');
  d.tout = (async () => { try { await ecouter(d); } catch (e) { rate(e); } finally { ranger(d); } })();
}
function ranger(d) {
  d.flux?.getTracks().forEach(t => t.stop()); etat(d); if (la === d) la = null; E.dicte = false; endormir(); const { c } = d; if (!c.isConnected) return;
  if (c.value !== d.depart) c.dispatchEvent(new Event('change', { bubbles: true })); if (d.flou && document.activeElement !== c) c.dispatchEvent(new FocusEvent('blur'));
}
async function ecouter(d) {
  const { micro } = await studio.acces('micro'); if (!micro) { studio.reglagesSysteme('micro'); throw new Error("L'ordinateur bloque le micro. J'ouvre ses réglages."); } if (d.clos) return;
  try { d.flux = await navigator.mediaDevices.getUserMedia({ audio: { ...E.reg.micro ? { deviceId: { ideal: E.reg.micro } } : {}, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Aucun micro trouvé. Branche-le, puis réessaie.' : "Le micro ne répond pas. Une autre app s'en sert peut-être."); }
  const [piste] = d.flux.getAudioTracks(); if (d.clos) return piste.stop(); etat(d, 'ecoute'); if (!E.reg.dicteeVue) { avis('Parle. Touche encore le micro pour arrêter.', 5); regler({ dicteeVue: true }); }
  const reveil = reveiller(); reveil.catch(() => {}); // on t'écoute déjà pendant que l'oreille s'ouvre
  const r = new MediaStreamTrackProcessor({ track: piste, maxBufferSize: 1000 }).readable.getReader(), lu = (async () => {
    for (;;) {
      const { value: a, done } = await r.read(); if (done) return; const x = new Float32Array(a.numberOfFrames); d.sr = a.sampleRate; a.copyTo(x, { planeIndex: 0, format: 'f32-planar' }); a.close(); d.blocs.push(x); d.total += x.length;
      let m = 0; for (let i = 0; i < x.length; i += 4) m = Math.max(m, Math.abs(x[i])); d.crete = Math.max(d.crete, m); d.niveau = Math.max(m, (d.niveau ?? 0) * 0.9); d.b.style.setProperty('--n', Math.min(1, d.niveau ** 0.6 * 1.4).toFixed(2));
      if (!d.c.isConnected) { d.perdu = true; d.finir(); }
    }
  })();
  const duree = () => d.total / d.sr; await reveil; d.voix = 0;
  for (;;) {
    const fin = d.clos; if (fin) { await lu; if (d.perdu) return; }
    if (!fin && d.total - d.vu < 0.6 * d.sr) {
      if (duree() > 6 && d.crete < 0.003) { d.finir(); throw new Error('Le micro ne capte rien. Choisis le bon micro dans Enregistrer, puis réessaie.'); }
      if (duree() - d.voix > 12 || duree() > 240) d.finir(); await dodo(60); continue;
    }
    while (await passe(d)); if (d.perdu || fin) break;
  }
  if (!d.perdu && !d.sur && !d.partiel) avis("Je n'ai rien entendu. Rapproche-toi du micro.");
}

// Une passe relit tout ce qui n'est pas encore sûr : les mots se corrigent d'eux-mêmes pendant que tu parles. Vrai s'il reste à lire.
async function passe(d) {
  const son = new Float32Array(d.total - d.depuis); let i = -d.depuis; for (const b of d.blocs) { if (i + b.length > 0) i >= 0 ? son.set(b.subarray(0, son.length - i), i) : son.set(b.subarray(-i), 0); i += b.length; if (i >= son.length) break; }
  d.vu = d.total; const sr = d.sr, v = voixDans(son, sr), avance = s => { d.depuis += Math.round(s * sr); };
  if (!v) { if (!d.partiel && son.length > 2 * sr) avance(son.length / sr - 0.5); return false; }
  d.voix = d.depuis / sr + v.fin; const long = v.fin - v.debut > 23, fin = long ? calme(son, sr, v.debut + 15, v.debut + 22) : v.fin, sceller = () => { d.sur = [d.sur, d.partiel].filter(Boolean).join(' '); d.partiel = ''; d.lue = null; };
  if (long || d.lue == null || Math.abs(d.lue - fin) > 0.04) {
    const t = performance.now(), x = await reechantillonner(son.slice(Math.max(0, Math.round((v.debut - 0.2) * sr)), Math.round((fin + (long ? 0 : 0.35)) * sr)), sr, 16000), dit = propre(await lire(x), v.voix); d.lent = performance.now() - t; d.lue = fin; if (dit) d.partiel = dit; if (!ecrire(d)) return false;
  }
  if (long) { sceller(); avance(fin); return true; }
  if (v.pause > 0.7 && v.voix > (d.lent > 2500 ? 2.5 : 9)) { sceller(); avance(fin + 0.2); } // une vraie pause : ce morceau est sûr
  return false;
}
function ecrire(d) {
  const { c } = d; if (!c.isConnected || c.value !== d.ecrit) { d.perdu = true; if (c.isConnected) d.finir(); return false; } // tu as tapé entre-temps : ton texte gagne
  const dit = [d.sur, d.partiel].filter(Boolean).join(' '); if (!dit) return true;
  const r = glisser(d.trou, dit, { court: d.court, max: c.maxLength > 0 ? c.maxLength : d.court ? 80 : Infinity }); if (r.texte === c.value) return true;
  c.value = r.texte; c.dispatchEvent(new Event('input', { bubbles: true })); d.ecrit = c.value; try { c.setSelectionRange(r.curseur, r.curseur); } catch {} if (!d.court) c.scrollTop = c.scrollHeight; return true;
}

// ---- ce qui se passe autour, pendant que tu parles : on finit d'écrire, puis on fait ce que tu as demandé
const puis = (e, f) => { e.preventDefault(); e.stopImmediatePropagation(); if (la.suite) return; la.suite = true; la.finir().then(f); };
addEventListener('keydown', e => { if (!la || e.target !== la.c || e.isComposing) return; const { c } = la; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); la.finir(); } else if (e.key === 'Enter' && !e.shiftKey) puis(e, () => c.isConnected && c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))); }, true);
addEventListener('submit', e => { const f = e.target; if (la && f.contains(la.c)) puis(e, () => f.isConnected && f.requestSubmit()); }, true);
addEventListener('click', e => { const b = la && e.target.closest?.('button,a,input[type=checkbox]'); if (b && !b.classList.contains('dicter')) puis(e, () => b.isConnected && b.click()); }, true);
addEventListener('blur', e => { if (la?.c !== e.target) return; e.stopImmediatePropagation(); la.flou = true; if (document.hasFocus()) la.finir(); }, true);

// ---- un micro sur chaque champ, présent et à venir
let n = 0; const vus = new WeakSet();
const poser = z => {
  for (const c of z.matches?.(CHAMPS) ? [z] : z.querySelectorAll(CHAMPS)) {
    if (vus.has(c) || !c.isConnected || c.closest('dialog')) continue; vus.add(c); const nom = `--champ-${++n}`, b = el(`<button type="button" class="dicter ${c.tagName === 'INPUT' ? 'fin' : ''}" title="Dicter" aria-label="Dicter" aria-pressed="false">${icone('micro')}<i></i><i></i><i></i></button>`);
    c.style.anchorName = nom; b.style.positionAnchor = nom; c.classList.add('dictable'); b.onmousedown = e => e.preventDefault(); /* le curseur reste dans le champ */ b.onclick = () => basculer(c, b).catch(rate); c.after(b);
  }
};
new MutationObserver(l => { for (const m of l) for (const x of m.addedNodes) if (x.nodeType === 1) poser(x); }).observe(document.body, { childList: true, subtree: true }); poser(document.body);
