// Les effets sonores, fabriqués par calcul : rien à télécharger, aucun droit à demander.
export const SR = 48000;
const hasard = g => () => (g = (Math.imul(g, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
const arrivee = (t, d) => t < d ? Math.sin(Math.PI / 2 * t / d) ** 2 : 1;
const chute = (t, a, tau) => t < a ? 1 : Math.exp(-(t - a) / tau);

function fabriquer(duree, crete, f) {
  const n = Math.round(duree * SR), x = new Float32Array(n), fin = Math.min(n, Math.round(0.02 * SR)); let m = 1e-9;
  for (let i = 0; i < n; i++) x[i] = f(i / SR);
  for (let i = 0; i < fin; i++) x[n - 1 - i] *= i / fin;
  for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= crete / m; return x;
}
function sinus() { let p = 0; return f => Math.sin(p += 2 * Math.PI * f / SR); }
function bande(g) { const r = hasard(g); let b = 0, l = 0; return (f, q = 0.7) => { const k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6.5) / SR), h = r() - l - q * b; b += k * h; l += k * b; return b; }; } // bruit autour d'une hauteur

const recettes = {
  pop: () => { const s = sinus(), n = bande(3); return fabriquer(0.11, 0.5, t => s(520 + 1500 * Math.exp(-t / 0.011)) * arrivee(t, 0.001) * Math.exp(-t / 0.02) + n(3200, 0.8) * 0.35 * Math.exp(-t / 0.004)); },
  tic: () => { const n = bande(5), a = sinus(), b = sinus(), c = t => t < 0 ? 0 : Math.min(1, t / 0.0004) * Math.exp(-t / 0.0035); return fabriquer(0.13, 0.4, t => { const e = c(t) + 0.8 * c(t - 0.068); return (n(5600, 0.6) * 1.4 + a(4700) + 0.4 * b(1900)) * e; }); },
  boum: () => { const s = sinus(), c = sinus(), g = bande(7), a = bande(9); return fabriquer(0.6, 0.85, t => { const e = arrivee(t, 0.04); return Math.tanh(1.6 * s(48 + 80 * Math.exp(-t / 0.03)) * e * chute(t, 0.045, 0.09) + 0.7 * c(96 + 40 * Math.exp(-t / 0.02)) * e * chute(t, 0.045, 0.06) + g(420) * 0.6 * e * chute(t, 0.045, 0.03)) + a(7000, 1.1) * 0.32 * e * (0.7 * chute(t, 0.045, 0.05) + 0.3 * chute(t, 0.045, 0.16)); }); },
  souffle: () => { const n = bande(11); return fabriquer(0.55, 0.42, t => { const k = t / 0.55, f = 500 + 4200 * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 2; return n(f, 0.5) * Math.sin(Math.PI * k) ** 2.4; }); },
  basse: () => { const s = sinus(); return fabriquer(0.55, 0.75, t => Math.tanh(2.4 * s(46 + 38 * Math.exp(-t / 0.05))) * arrivee(t, 0.004) * Math.exp(-t / 0.15)); },
  impact: () => { const s = sinus(), g = bande(13), a = bande(17); return fabriquer(1.9, 0.9, t => Math.tanh(2 * s(38 + 60 * Math.exp(-t / 0.06))) * arrivee(t, 0.01) * Math.exp(-t / 0.42) + g(180) * 0.5 * Math.exp(-t / 0.2) + a(600 + 3400 * Math.exp(-t / 0.35), 0.6) * 0.5 * arrivee(t, 0.05) * Math.exp(-t / 0.3)); },
  ding: () => { const a = sinus(), b = sinus(), c = sinus(); return fabriquer(0.9, 0.34, t => (a(1568) + 0.55 * b(2349) + 0.2 * c(4698)) * arrivee(t, 0.002) * Math.exp(-t / 0.2)); },
  declic: () => { const n = bande(19), c = t => t < 0 ? 0 : Math.exp(-t / 0.008); return fabriquer(0.17, 0.42, t => n(3000, 1) * (c(t) + 0.75 * c(t - 0.075)) + n(900, 1) * 0.6 * c(t - 0.075)); },
};
/// avance : le son part un peu avant, pour que son moment le plus fort tombe pile sur la coupe
export const EFFETS = { pop: { nom: 'Pop', avance: 0 }, tic: { nom: 'Tic-tic', avance: 0 }, ding: { nom: 'Ding', avance: 0 }, declic: { nom: 'Déclic', avance: 0 }, souffle: { nom: 'Souffle', avance: 0.24 }, boum: { nom: 'Boum', avance: 0.045 }, basse: { nom: 'Basse', avance: 0.01 }, impact: { nom: 'Gros boum', avance: 0.02 } };

/// Les vrais bruits qu'on propose à l'IA : assez pour illustrer ce qu'on dit, pas les 320
export const BRUITS = { 'k-money-register': "caisse, on encaisse de l'argent", 'k-money-coins-pour': 'pluie de pièces', 'k-money-notes': 'billets comptés', 'k-money-card-tap': 'paiement par carte', 'k-mechanical-shutter-light': 'photo', 'k-keyboard-typing-steady-medium': 'clavier', 'k-click-mouse-medium': 'clic de souris', 'k-notification-message-in-clear': 'message reçu', 'k-phone-ring-modern': 'téléphone qui sonne', 'k-phone-vibrate-table': 'téléphone qui vibre', 'k-notification-success-ding-ding': 'bonne réponse', 'k-notification-success-fanfare': 'ta-da, réussite', 'k-notification-error-clear': 'erreur', 'k-notification-failure-wobble': 'raté, drôle', 'k-digital-denied': 'accès refusé', 'k-digital-glitch-clear': 'bug', 'k-digital-hacker': 'hacker', 'k-digital-power-up': "machine qui s'allume", 'k-digital-power-down': "machine qui s'éteint", 'k-celebration-applause-big': 'applaudissements', 'k-celebration-confetti': 'confettis', 'k-celebration-fireworks': "feu d'artifice", 'k-time-clock': 'horloge', 'k-time-alarm': 'réveil', 'k-time-countdown': 'compte à rebours', 'k-data-countup-medium': 'chiffre qui monte', 'k-data-chart-reveal': 'graphique', 'k-riser-2s-strong': 'montée de suspense', 'k-cinematic-drum-big': 'tambour, grande annonce', 'k-cinematic-thunder-big': 'tonnerre', 'k-cinematic-slam-big': 'porte qui claque', 'k-appear-poof': 'pouf, disparition', 'k-shimmer-medium-sparkle': 'magie', 'k-props-doorbell': 'sonnette', 'k-props-page-turn': 'page tournée', 'k-props-splash': 'plouf' };

// ---- les effets recréés d'une vidéo. Une recette, c'est quelques nombres : 14 hauteurs au plus, et pour chacune sa force au fil du temps.
// lignes : [souffle ?, [hauteurs], 'forces'] ; une lettre par pas, de 0 (rien) à z (le plus fort), 1,5 dB par lettre
const entre = (v, a, b, k) => { const n = Number(v); return Math.round(Math.min(b, Math.max(a, Number.isFinite(n) ? n : a)) * k) / k; };
export const LETTRES = '0123456789abcdefghijklmnopqrstuvwxyz', FORCE = 1.5;
export function nettoyerRecette(r) {
  const l = (Array.isArray(r?.lignes) ? r.lignes : []).filter(x => Array.isArray(x) && Array.isArray(x[1]) && x[1].length && typeof x[2] === 'string' && /^[0-9a-z]{4,64}$/.test(x[2]) && /[1-9a-z]/.test(x[2])).slice(0, 14); if (!l.length) return null;
  return { duree: entre(r.duree, 0.04, 2.4, 1000), crete: entre(r.crete, 0.2, 0.9, 100), avance: entre(r.avance, 0, 1.4, 1000), lignes: l.map(x => [x[0] ? 1 : 0, x[1].slice(0, 16).map(f => entre(f, 30, 17000, 1)), x[2]]) };
}
export function jouerRecette(r) {
  const n = Math.round(r.duree * SR), x = new Float32Array(n);
  r.lignes.forEach(([souffle, hauteurs, forces], i) => {
    const N = forces.length, niveaux = [...forces].map(c => { const v = LETTRES.indexOf(c); return v ? 10 ** ((v - 35) * FORCE / 20) : 0; }), h = hauteurs.length, b1 = bande(31 + i * 7), b2 = bande(977 + i * 13), f0 = hauteurs[0], g = Math.min(10, 1.6 * Math.sqrt(6000 / f0)); let phase = 0, passe = 0;
    for (let k = 0; k < n; k++) {
      const p = k / n * N - 0.5, j = Math.floor(p), u = p - j, e = (niveaux[Math.max(0, j)] ?? 0) * (1 - u) + (niveaux[Math.min(N - 1, j + 1)] ?? 0) * u; if (souffle) { x[k] += (b1(f0, 0.4) + b2(f0 * 1.12, 0.4)) * g * e; continue; }
      const q = Math.min(h - 1, k / n * h), a = Math.floor(q), f = hauteurs[a] + ((hauteurs[a + 1] ?? hauteurs[a]) - hauteurs[a]) * (q - a); phase += 2 * Math.PI * f / SR; passe += (e - passe) * 0.02; x[k] += Math.sin(phase) * passe;
    }
  });
  let m = 1e-9; const fin = Math.min(n, 480); for (let i = 0; i < fin; i++) x[n - 1 - i] *= i / fin; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= r.crete / m; return x;
}
/// Un nom simple, tiré du son lui-même : personne n'écrit de texte ici, il n'y a donc rien à surveiller
export function nommer(r) {
  const l = r.lignes.map(([souffle, h, f]) => { const v = [...f].map(c => LETTRES.indexOf(c)), m = Math.max(...v); return { souffle, h: h[0], m, ou: v.indexOf(m) / v.length }; }), fort = l.reduce((a, b) => b.m + (b.h < 300 ? -2 : 0) > a.m + (a.h < 300 ? -2 : 0) ? b : a), d = r.duree, clair = l.some(x => x.h > 6000 && x.m > 24);
  const [nom, f] = fort.ou > 0.55 && d > 0.35 ? ['Montée', 1] : fort.h < 300 ? (d > 0.9 ? ['Impact', 0] : ['Boum', 0]) : !fort.souffle ? (d > 0.4 ? ['Cloche', 1] : fort.h > 2600 ? ['Bip', 0] : ['Pop', 0]) : d > 0.18 ? (fort.ou > 0.2 ? ['Souffle', 0] : ['Claque', 1]) : ['Clic', 0];
  return `${nom} ${d < 0.13 ? ['sec', 'sèche'][f] : d > 0.7 ? ['long', 'longue'][f] : clair ? ['clair', 'claire'][f] : ['doux', 'douce'][f]}`;
}
/// Deux recettes donnent-elles presque le même son ? De 0 à 1, sans rien fabriquer
export function parente(a, b) {
  const plan = r => { const m = new Float32Array(9 * 40); for (const [, h, f] of r.lignes) for (let i = 0; i < 40; i++) { const t = i * 0.02 / r.duree; if (t >= 1) break; const v = LETTRES.indexOf(f[Math.floor(t * f.length)]), b = Math.max(0, Math.min(8, Math.round(Math.log2(h[Math.floor(t * h.length)] / 60)))), k = b * 40 + i; m[k] = Math.max(m[k], Math.max(0, v - 8)); } return m; }, x = plan(a), y = plan(b); let s = 0, u = 0, w = 0; for (let i = 0; i < x.length; i++) { s += x[i] * y[i]; u += x[i] ** 2; w += y[i] ** 2; } return s / Math.sqrt(u * w + 1e-9);
}
export const empreinteDe = (t, x) => { let a = 2166136261, b = 5381; for (const c of JSON.stringify(x)) { a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; b = (Math.imul(b, 33) ^ c.charCodeAt(0)) >>> 0; } return t + a.toString(36) + b.toString(36); };

// ce que l'app connaît en plus de ses huit effets : ceux recréés ici, et ceux de la communauté
const appris = new Map();
export function apprendre(r, nom) { const x = nettoyerRecette(r); if (!x) return null; const id = empreinteDe('r', x), a = appris.get(id); if (!a || nom) appris.set(id, { nom: nom || a?.nom || nommer(x), avance: x.avance, recette: x }); if (appris.size > 800) appris.delete(appris.keys().next().value); return id; }
// et la banque de sons tout prêts (banque.js). Le serveur ne l'a pas : il laisse passer leur nom, l'app sait les jouer
let banque = null;
export const garnir = l => { banque = l; };
export const infos = k => Object.hasOwn(EFFETS, k) ? EFFETS[k] : banque && Object.hasOwn(banque, k) ? banque[k] : appris.get(k);
export const connu = k => typeof k === 'string' && (!!infos(k) || (!banque && /^k-[a-z0-9-]{2,40}$/.test(k)));
const faits = Object.create(null);
export const poser = (k, x) => { faits[k] = x; }, pret = k => !!faits[k] || !banque?.[k];
export const effet = k => faits[k] ?? (banque && Object.hasOwn(banque, k) ? banque[k].secours && effet(banque[k].secours) : faits[k] = Object.hasOwn(recettes, k) ? recettes[k]() : appris.has(k) ? jouerRecette(appris.get(k).recette) : undefined);
/// Le même effet, plus haut (ton > 1) ou plus grave. Rend aussi son avance, qui change avec lui
export function effetAu(k, ton = 1) { const x = effet(k), avance = infos(k)?.avance ?? 0; if (!x || ton === 1) return { x, avance }; const y = new Float32Array(Math.floor((x.length - 1) / ton)); for (let i = 0; i < y.length; i++) { const p = i * ton, a = Math.floor(p); y[i] = x[a] + ((x[a + 1] ?? 0) - x[a]) * (p - a); } return { x: y, avance: avance / ton }; }
