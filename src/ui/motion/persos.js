// Les personnages des contes : chaque fonction rend le dessin (SVG) d'un instant. Cou en (x, y), environ 700 de haut en entier.
// p : t, dx/dy regard, lid paupières, bouche, ouv, sourcil, sh, turn, tete, corps, mg/md mains [x, y, courbure], jambes, larme, etoiles, sueur, cernes
import { arbre, dessinerSvg } from './svg.js';
const N = '#1B1233';                       // contour bleu nuit
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const L = (a, b, p) => a + (b - a) * p;
const E = {
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  lin: t => t, ressort: t => t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 4) * Math.exp(-t * 5),
};
const P = (t, a, d, e = E.out) => e(clamp((t - a) / d));
const alea = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const r1 = x => Math.round(x * 10) / 10;

export const QUI = {
  awa:    { peau: ['#A8683F', '#8A5031', '#6B3A22'], cheveux: '#33202E', reflet: '#6A4658', haut: ['#3FA7A0', '#2A7F7C', '#1C5A5C'], bas: '#3B4668', pied: '#E9E4D8', cils: 1, sourcil: '#24131F' },
  junior: { peau: ['#95583A', '#78432A', '#59301D'], cheveux: '#231A26', reflet: '#4B3B50', haut: ['#F6C24A', '#E3A02C', '#B97A18'], bas: '#4C5A7D', pied: '#D8563A', sourcil: '#1D1220' },
  koffi:  { peau: ['#7E4A30', '#633724', '#482517'], cheveux: '#1F1620', reflet: '#45323F', haut: ['#9A78C9', '#7656A8', '#543A80'], bas: '#39405C', pied: '#E9E4D8', sourcil: '#180F1A' },
  serge:  { peau: ['#B87B50', '#99603B', '#774628'], cheveux: '#3A2B30', reflet: '#6A555B', haut: ['#F2EFE6', '#D5D3CC', '#A9AAB2'], bas: '#4A4550', pied: '#3A2A26', sourcil: '#2B1D22' },
  mariam: { peau: ['#74432E', '#5A3122', '#402016'], cheveux: '#1F1620', reflet: '#45323F', haut: ['#E9785A', '#CC5640', '#9C3A2C'], bas: '#3F3A5C', pied: '#F0C060', cils: 1, sourcil: '#150C12' },
};
/** dégradés partagés, posés une fois dans chaque SVG */
function defs(id) {
  let s = '';
  for (const [k, q] of Object.entries(QUI)) {
    s += `<radialGradient id="${id}t${k}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${q.peau[0]}"/><stop offset=".55" stop-color="${q.peau[1]}"/><stop offset="1" stop-color="${q.peau[2]}"/></radialGradient>`;
    s += `<linearGradient id="${id}h${k}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${q.haut[1]}"/><stop offset=".35" stop-color="${q.haut[0]}"/><stop offset="1" stop-color="${q.haut[2]}"/></linearGradient>`;
  }
  for (const [k, a, b] of [['v', '#8BE36B', '#37A648'], ['o', '#FFC65A', '#EE8A22'], ['r', '#FF7A66', '#D2322F'], ['f', '#4A4F6E', '#2A2C47'], ['p', '#FFFFFF', '#CFC9BC']])
    s += `<linearGradient id="${id}b${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  for (const [k, c] of [['v', '#7BE05E'], ['o', '#FFB13D'], ['r', '#FF4A3D'], ['b', '#8FC2FF'], ['j', '#FFE3A0']])
    s += `<radialGradient id="${id}g${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".45" stop-color="${c}" stop-opacity=".25"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  s += `<radialGradient id="${id}om"><stop offset="0" stop-color="#0B0618" stop-opacity=".55"/><stop offset="1" stop-color="#0B0618" stop-opacity="0"/></radialGradient>`;
  return `<defs>${s}</defs>`;
}

/* ---------- yeux ---------- */
function oeil(id, q, cx, cy, p, cote) {
  const rx = 38, ry = 47, ouv = clamp(p.lid ?? 1, 0, 1.15), k = `${id}e${p.n}${cote > 0 ? 'd' : 'g'}`;
  if (ouv < .08) {   // fermé
    const h = p.joie ? -20 : 16;
    let s = `<path d="M${cx - 36},${cy + 8} Q${cx},${cy + 8 + h * 1.5} ${cx + 36},${cy + 8}" fill="none" stroke="${N}" stroke-width="10" stroke-linecap="round"/>`;
    if (q.cils) s += `<path d="M${cx + cote * 32},${cy + 10} l${cote * 16},${p.joie ? 2 : 8}" stroke="${N}" stroke-width="7" stroke-linecap="round"/>`;
    return s;
  }
  const gx = cx + (p.dx || 0) * 15, gy = cy + 4 + (p.dy || 0) * 19, haut = cy - ry + (1 - Math.min(1, ouv)) * 2 * ry, R = 24 * (p.pupille || 1);
  let s = `<clipPath id="${k}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry * Math.max(1, ouv)}"/></clipPath>`;
  s += `<g clip-path="url(#${k})"><rect x="${cx - 50}" y="${cy - 60}" width="100" height="120" fill="#FBF8F2"/><ellipse cx="${cx}" cy="${cy - 40}" rx="44" ry="24" fill="#1B1233" opacity=".16"/>`;
  s += `<circle cx="${gx}" cy="${gy}" r="${R}" fill="#5B3420"/><circle cx="${gx}" cy="${gy}" r="${R}" fill="none" stroke="#2A1510" stroke-width="4"/><circle cx="${gx}" cy="${gy}" r="${R * .58}" fill="#140A12"/>`;
  s += `<circle cx="${gx - 8}" cy="${gy - 10}" r="${8.5 * (p.pupille || 1)}" fill="#fff"/><circle cx="${gx + 9}" cy="${gy + 9}" r="4" fill="#fff" opacity=".85"/>`;
  if (p.etoiles) s += etoile(gx, gy, 23 * (1 + .12 * Math.sin(p.t * 9)), '#FFE58A') ;
  if (p.larme) s += `<rect x="${cx - 50}" y="${cy + ry - 20}" width="100" height="30" fill="#BFE4FF" opacity=".75"/>`;
  s += `<rect x="${cx - 50}" y="${cy - 70}" width="100" height="${haut - cy + 70}" fill="${q.peau[1]}"/></g>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry * Math.max(1, ouv)}" fill="none" stroke="${N}" stroke-width="8"/>`;
  if (ouv < .97) { const u = (haut - cy) / ry, w = rx * Math.sqrt(Math.max(0, 1 - u * u)); s += `<path d="M${cx - w - 3},${haut} L${cx + w + 3},${haut}" stroke="${N}" stroke-width="10" stroke-linecap="round"/>`; }
  if (q.cils) s += `<path d="M${cx + cote * 32},${cy - 26} l${cote * 17},-11 M${cx + cote * 37},${cy - 10} l${cote * 17},-4" stroke="${N}" stroke-width="7" stroke-linecap="round"/>`;
  return s;
}
function etoile(x, y, r, c) {
  let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * q) + ',' + r1(y + Math.sin(a) * q); }
  return `<path d="${d}Z" fill="${c}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>`;
}
/* ---------- bouche ---------- */
function bouche(x, y, m, o, q) {
  const S = `fill="none" stroke="${N}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"`;
  switch (m) {
    case 'sourire': return `<path d="M${x - 30},${y - 5} Q${x},${y + 24} ${x + 30},${y - 5}" ${S}/>`;
    case 'triste': return `<path d="M${x - 24},${y + 9} Q${x},${y - 13} ${x + 24},${y + 9}" ${S}/>`;
    case 'vague': return `<path d="M${x - 32},${y + 3} q8,-13 16,0 t16,0 t16,0 t16,0" ${S}/>`;
    case 'dents': return `<path d="M${x - 38},${y - 14} h76 q8,0 8,8 v14 q0,8 -8,8 h-76 q-8,0 -8,-8 v-14 q0,-8 8,-8z" fill="#FBF8F2" stroke="${N}" stroke-width="8"/><path d="M${x - 24},${y - 14} v30 M${x},${y - 14} v30 M${x + 24},${y - 14} v30 M${x - 46},${y + 1} h92" stroke="${N}" stroke-width="4"/>`;
    case 'grand': return `<path d="M${x - 44},${y - 12} Q${x},${y - 2} ${x + 44},${y - 12} Q${x + 34},${y + 36} ${x},${y + 38} Q${x - 34},${y + 36} ${x - 44},${y - 12}Z" fill="#5A1525" stroke="${N}" stroke-width="8" stroke-linejoin="round"/><path d="M${x - 36},${y - 7} Q${x},${y + 2} ${x + 36},${y - 7} L${x + 31},${y + 5} Q${x},${y + 12} ${x - 31},${y + 5}Z" fill="#fff"/><path d="M${x - 19},${y + 30} Q${x},${y + 14} ${x + 19},${y + 30} Q${x},${y + 38} ${x - 19},${y + 30}Z" fill="#E8707A"/>`;
    case 'o': { const h = 10 + 22 * (o ?? .6); return `<ellipse cx="${x}" cy="${y + 4}" rx="${15 + 6 * (o ?? .6)}" ry="${h}" fill="#5A1525" stroke="${N}" stroke-width="8"/>`; }
    case 'parle': { const h = 3 + 27 * clamp(o || 0); return `<path d="M${x - 27},${y} Q${x},${y - 9 - h * .15} ${x + 27},${y} Q${x},${y + h * 1.55} ${x - 27},${y}Z" fill="#5A1525" stroke="${N}" stroke-width="8" stroke-linejoin="round"/>`; }
    default: return `<path d="M${x - 20},${y} Q${x},${y + 4} ${x + 20},${y}" ${S}/>`;
  }
}
/* ---------- cheveux ---------- */
const CAP = 'M-181,-116 C-198,-338 198,-338 181,-116 C166,-176 118,-226 40,-236 C10,-240 -14,-238 -40,-233 C-116,-222 -166,-176 -181,-116Z';
function tresse(x0, y0, x1, y1, bal, q) {
  const cx = (x0 + x1) / 2 + bal * .5 + (x1 > 0 ? 14 : -14), cy = (y0 + y1) / 2, X = x1 + bal, d = `M${x0},${y0} Q${r1(cx)},${cy} ${r1(X)},${y1}`;
  return `<path d="${d}" stroke="${N}" stroke-width="42" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${q.cheveux}" stroke-width="25" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${q.reflet}" stroke-width="17" fill="none" stroke-dasharray="4 15" /><circle cx="${r1(X)}" cy="${y1 + 4}" r="17" fill="#F08A2E" stroke="${N}" stroke-width="8"/>`;
}
function cheveuxArriere(who, q, p) {
  const b = Math.sin(p.t * 1.7 + 1) * 5 + (p.bal || 0);
  if (who === 'awa') return tresse(-150, -150, -168, 92, b, q) + tresse(150, -150, 168, 92, b, q) + tresse(-128, -120, -122, 128, b * .8, q) + tresse(128, -120, 122, 128, b * .8, q);
  if (who === 'koffi') { let s = ''; for (let i = 0; i < 15; i++) { const a = Math.PI * (1.09 - i / 14 * 1.18); s += `<circle cx="${r1(Math.cos(a) * 176)}" cy="${r1(-165 - Math.sin(a) * 158)}" r="50" fill="${q.cheveux}" stroke="${N}" stroke-width="12"/>`; } return s + `<ellipse cx="0" cy="-172" rx="186" ry="168" fill="${q.cheveux}"/>`; }
  if (who === 'mariam') return `<circle cx="-176" cy="-62" r="17" fill="none" stroke="${N}" stroke-width="17"/><circle cx="176" cy="-62" r="17" fill="none" stroke="${N}" stroke-width="17"/><circle cx="-176" cy="-62" r="17" fill="none" stroke="#F0C040" stroke-width="8"/><circle cx="176" cy="-62" r="17" fill="none" stroke="#F0C040" stroke-width="8"/>`;
  return '';
}
function cheveuxAvant(who, q, p) {
  const S = `stroke="${N}" stroke-width="12" stroke-linejoin="round"`, tx = (p.turn || 0) * 10;
  if (who === 'awa') return `<path d="${CAP}" fill="${q.cheveux}" ${S}/><path d="M${tx},-238 L${tx * .5},-292 M-58,-228 Q-78,-262 -70,-280 M-112,-200 Q-142,-232 -128,-250 M58,-228 Q78,-262 70,-280 M112,-200 Q142,-232 128,-250" stroke="${q.reflet}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (who === 'junior') { let s = ''; for (let i = 0; i < 9; i++) { const a = Math.PI * (.9 - i / 8 * .8), x = Math.cos(a) * 150, y = -176 - Math.sin(a) * 124; s += `<g transform="translate(${r1(x)},${r1(y)}) rotate(${r1(90 - a * 180 / Math.PI)})"><rect x="-23" y="-34" width="46" height="66" rx="22" fill="${q.cheveux}" ${S}/><path d="M-9,-14 q9,7 18,0 M-9,2 q9,7 18,0" stroke="${q.reflet}" stroke-width="5" fill="none"/></g>`; }
    return s + `<path d="M-174,-138 C-184,-316 184,-316 174,-138 C160,-196 112,-222 0,-224 C-112,-222 -160,-196 -174,-138Z" fill="${q.cheveux}" ${S}/>`; }
  if (who === 'koffi') return `<path d="M-174,-150 C-190,-352 190,-352 174,-150 C140,-214 90,-232 0,-232 C-90,-232 -140,-214 -172,-150Z" fill="${q.cheveux}"/><path d="M-168,-146 C-140,-214 -90,-232 0,-232 C90,-232 140,-214 168,-146" fill="none" stroke="${N}" stroke-width="8"/>`;
  if (who === 'serge') return `<path d="M-176,-196 C-196,-150 -192,-110 -170,-92 C-166,-130 -160,-160 -146,-196Z M176,-196 C196,-150 192,-110 170,-92 C166,-130 160,-160 146,-196Z" fill="${q.cheveux}" ${S}/><path d="M-60,-276 q22,-9 44,-8" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".4"/>`;
  if (who === 'mariam') return `<path d="M-182,-128 C-210,-330 -120,-398 6,-398 C140,-398 210,-320 182,-128 C160,-196 96,-222 0,-224 C-96,-222 -160,-196 -182,-128Z" fill="#E9B23C" ${S}/><path d="M-176,-190 C-90,-300 90,-300 178,-196 M-150,-290 C-60,-370 90,-360 156,-286" stroke="#B5402E" stroke-width="17" fill="none"/><g fill="#1F6E72" stroke="${N}" stroke-width="5"><circle cx="-92" cy="-318" r="17"/><circle cx="8" cy="-338" r="17"/><circle cx="104" cy="-312" r="17"/><circle cx="-122" cy="-222" r="13"/><circle cx="124" cy="-222" r="13"/><circle cx="0" cy="-252" r="14"/></g><path d="M40,-392 C70,-468 160,-460 150,-398 C190,-420 220,-360 160,-346 C120,-340 70,-360 40,-392Z" fill="#D9582E" ${S}/>`;
  return '';
}
/* ---------- bras ---------- */
function bras(id, who, q, cote, main, p) {
  const sx = cote * 76, sy = 44, [hx, hy, k = 34] = main, mx = (sx + hx) / 2 + cote * k, my = (sy + hy) / 2 + Math.abs(k) * .3;
  const d = `M${sx},${sy} Q${r1(mx)},${r1(my)} ${r1(hx)},${r1(hy)}`, a = Math.atan2(hy - my, hx - mx) * 180 / Math.PI, court = who === 'mariam';
  let s = `<path d="${d}" stroke="${N}" stroke-width="64" fill="none" stroke-linecap="round"/>`;
  s += `<g transform="translate(${r1(hx)},${r1(hy)}) rotate(${r1(a)})">`;
  if (p.pouce) s += `<path d="M6,-14 q4,-34 16,-40" stroke="${N}" stroke-width="32" fill="none" stroke-linecap="round"/><path d="M6,-14 q4,-34 16,-40" stroke="${q.peau[0]}" stroke-width="13" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="13" cy="0" r="31" fill="${q.peau[1]}" stroke="${N}" stroke-width="11"/><path d="M26,-9 h12 M28,5 h12" stroke="${N}" stroke-width="5" stroke-linecap="round"/></g>`;
  s += `<path d="${d}" stroke="${court ? q.peau[1] : q.haut[1]}" stroke-width="41" fill="none" stroke-linecap="butt"/><path d="${d}" stroke="${court ? q.peau[0] : q.haut[0]}" stroke-width="15" fill="none" opacity=".55"/>`;
  s += `<circle cx="${sx}" cy="${sy}" r="20.5" fill="${court ? q.peau[1] : q.haut[1]}"/>`;
  return s;
}
/* ---------- corps ---------- */
function corps(id, who, q, p) {
  const S = `stroke="${N}" stroke-width="12" stroke-linejoin="round"`, v = who === 'serge' ? 26 : 0;
  let s = '';
  if (p.jambes !== 0) {
    const m = p.marche !== undefined ? Math.sin(p.marche) * 24 : 0;
    for (const c of [-1, 1]) s += `<g transform="translate(${c * 42},${238 - Math.max(0, c * m) * .7}) rotate(${r1(c * m * .35)})"><path d="M-29,0 L-25,104 L25,104 L29,0Z" fill="${q.bas}" ${S}/><path d="M-32,102 h58 q16,2 16,22 v10 h-74z" fill="${q.pied}" ${S}/></g>`;
  }
  s += `<path d="M-60,2 C-104,6 -112,40 -${108 + v},120 L-${104 + v},236 Q0,268 ${104 + v},236 L${108 + v},120 C112,40 104,6 60,2 Q0,30 -60,2Z" fill="url(#${id}h${who})" ${S}/>`;
  if (who === 'awa') s += `<path d="M-44,8 Q0,44 44,8" fill="none" stroke="${N}" stroke-width="8"/><path d="M-96,196 Q0,226 96,196" stroke="${q.haut[2]}" stroke-width="9" fill="none"/><text x="0" y="158" text-anchor="middle" font-family="Menlo,monospace" font-weight="700" font-size="54" fill="#F6F3EC" opacity=".92">&lt;/&gt;</text>`;
  if (who === 'junior') s += `<path d="M-66,4 Q0,74 66,4 Q0,34 -66,4Z" fill="${q.haut[2]}" stroke="${N}" stroke-width="8"/><path d="M-24,34 v40 M24,34 v40" stroke="#F6F3EC" stroke-width="8" stroke-linecap="round"/><path d="M-60,178 h120 l12,54 h-144z" fill="${q.haut[1]}" stroke="${N}" stroke-width="8" stroke-linejoin="round"/>`;
  if (who === 'junior' && !p.dos) s += `<path d="M-52,10 L4,122 M52,10 L12,122" stroke="#E8742C" stroke-width="9"/><rect x="-44" y="118" width="104" height="66" rx="9" fill="#FBF8F2" stroke="${N}" stroke-width="8"/><rect x="-36" y="126" width="88" height="15" fill="#E8742C"/><path d="M-26,156 h68 M-26,170 h44" stroke="${N}" stroke-width="6" stroke-linecap="round"/>`;
  if (who === 'koffi') s += `<path d="M-46,8 L0,66 L46,8" fill="#F6F3EC" stroke="${N}" stroke-width="8" stroke-linejoin="round"/><path d="M0,66 V246" stroke="${q.haut[2]}" stroke-width="7"/><circle cx="0" cy="112" r="7" fill="#F6F3EC"/><circle cx="0" cy="164" r="7" fill="#F6F3EC"/>`;
  if (who === 'serge') s += `<path d="M-46,8 L-4,54 L-40,74 L-70,14Z M46,8 L4,54 L40,74 L70,14Z" fill="#FBF8F2" stroke="${N}" stroke-width="7" stroke-linejoin="round"/><path d="M-15,46 h30 l-6,26 l16,104 l-25,32 l-25,-32 l16,-104z" fill="#D8632C" stroke="${N}" stroke-width="8" stroke-linejoin="round"/>`;
  if (who === 'mariam') s += `<path d="M-50,8 Q0,66 50,8" fill="${q.peau[1]}" stroke="${N}" stroke-width="8"/><g fill="#F0C060" opacity=".9"><circle cx="-62" cy="120" r="9"/><circle cx="0" cy="104" r="9"/><circle cx="62" cy="120" r="9"/><circle cx="-34" cy="170" r="9"/><circle cx="34" cy="170" r="9"/><circle cx="0" cy="212" r="9"/></g>`;
  s += `<ellipse cx="0" cy="22" rx="92" ry="26" fill="#0B0618" opacity=".22"/>`;
  return s;
}
/** câble orange porté autour du cou */
function collier(pend = 1, t = 0) {
  const b = Math.sin(t * 2) * 5, d = `M-66,18 C-88,96 -30,122 4,112 C48,100 88,84 66,18`, e = `M4,112 C-14,150 ${-30 + b},158 ${-34 + b},196`;
  let s = `<path d="${d}" stroke="${N}" stroke-width="29" fill="none"/>`;
  if (pend) s += `<path d="${e}" stroke="${N}" stroke-width="29" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${d}" stroke="#F0812A" stroke-width="14" fill="none"/>`;
  if (pend) s += `<path d="${e}" stroke="#F0812A" stroke-width="14" fill="none"/>` + prise(-34 + b, 196, 90, .62, '#F0812A');
  return s;
}
function prise(x, y, rot, s = 1, c = '#F0812A') {
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${r1(rot)}) scale(${s})"><path d="M52,-15 h30 M52,15 h30" stroke="${N}" stroke-width="20" stroke-linecap="round"/><path d="M52,-15 h30 M52,15 h30" stroke="#E9E4D8" stroke-width="8" stroke-linecap="round"/><path d="M-8,-20 h20 q4,-14 18,-14 h22 q8,0 8,8 v52 q0,8 -8,8 h-22 q-14,0 -18,-14 h-20z" fill="${c}" stroke="${N}" stroke-width="12" stroke-linejoin="round"/><path d="M26,-20 h20" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/></g>`;
}
/**
 * perso(id, who, p) — repère : base du cou en (x,y), échelle s.
 * p : t, dx/dy regard, lid paupières, bouche, ouv, sourcil (incline), sh (hauteur), turn, tete (rotation), corps (rotation), mg/md mains [x,y,courbure], jambes, dos, larme, etoiles, collier
 */
let COMPTE = 0;
export function perso(id, who, p) {
  const q = QUI[who]; p = { t: 0, turn: 0, ...p, n: ++COMPTE };
  const t = p.t, g = who.length * 1.7 + (p.graine || 0), resp = Math.sin(t * 2.1 + g) * (p.souffle ?? 1);
  if (p.lid === undefined) p.lid = 1;
  if (!p.fixe && p.lid > .3) { const per = 2.7 + alea(g) * 1.4, u = (t + g) % per; if (u < .16) p.lid *= Math.abs(u / .08 - 1); }   // clignement
  const tx = p.turn * 24, ty = (p.hoche || 0) * 12, sb = p.sourcil ?? 0, sh = p.sh ?? 0;
  let s = `<g transform="translate(${r1(p.x)},${r1(p.y)}) scale(${p.s * (p.miroir ? -1 : 1)},${p.s})">`;
  if (p.jambes !== 0 && p.ombre !== 0) s += `<ellipse cx="0" cy="374" rx="160" ry="26" fill="url(#${id}om)"/>`;
  s += `<g transform="rotate(${p.corps || 0},0,370)">`;
  const tete = `rotate(${r1((p.tete || 0) + resp * .7)},0,-6) translate(0,${r1(resp * 2.4 + (p.ecrase || 0))})`;
  if (!p.sansTete) s += `<g transform="${tete}">${cheveuxArriere(who, q, p)}</g>`;
  if (!p.sansCorps) s += `<g transform="scale(1,${1 + resp * .008})">` + `<path d="M-34,-20 h68 v40 q-34,22 -68,0z" fill="${q.peau[2]}" stroke="${N}" stroke-width="12"/>` + corps(id, who, q, p) + '</g>';
  if (p.collier) s += collier(p.collier > 1 ? 0 : 1, t);
  if (p.derriere) { if (p.mg) s += bras(id, who, q, -1, p.mg, p); if (p.md) s += bras(id, who, q, 1, p.md, p); }
  if (p.sansTete) return s + '</g></g>';
  s += `<g transform="${tete}">`;
  if (!p.dos) for (const c of [-1, 1]) s += `<ellipse cx="${c * 172 - tx * .4}" cy="-118" rx="24" ry="33" fill="${q.peau[1]}" stroke="${N}" stroke-width="12"/>`;
  s += `<ellipse cx="0" cy="-140" rx="174" ry="160" fill="url(#${id}t${who})" stroke="${N}" stroke-width="13"/>`;
  if (p.dos) {
    s += `<path d="M-174,-150 C-186,-330 186,-330 174,-150 C172,-60 90,-2 0,-2 C-90,-2 -172,-60 -174,-150Z" fill="${q.cheveux}" stroke="${N}" stroke-width="13"/>`;
    if (who === 'awa') for (let i = 0; i < 5; i++) s += tresse(-104 + i * 52, -250, -112 + i * 56, 96 + (i % 2) * 24, Math.sin(t * 1.7) * 5, q);
  } else {
    const ex = 66, ey = -128 + ty;
    s += `<ellipse cx="${-108 + tx}" cy="-78" rx="31" ry="21" fill="#E2543F" opacity="${.3 + (p.rouge || 0)}"/><ellipse cx="${108 + tx}" cy="-78" rx="31" ry="21" fill="#E2543F" opacity="${.3 + (p.rouge || 0)}"/>`;
    if (p.cernes) for (const c of [-1, 1]) s += `<path d="M${c * ex + tx - 32},${ey + 44} q32,27 64,0" stroke="#3A1B33" stroke-width="13" fill="none" opacity="${.42 * p.cernes}" stroke-linecap="round"/>`;
    s += oeil(id, q, -ex + tx, ey, p, -1) + oeil(id, q, ex + tx, ey, p, 1);
    for (const c of [-1, 1]) s += `<path d="M${c * (ex - 34) + tx},${ey - 66 - sb * 15 + sh} Q${c * ex + tx},${ey - 82 + sh + (sb < 0 ? -5 : 0)} ${c * (ex + 38) + tx},${ey - 60 + sb * 11 + sh}" stroke="${q.sourcil}" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    if (who === 'koffi') s += `<g fill="none" stroke="${N}" stroke-width="10"><circle cx="${-ex + tx}" cy="${ey}" r="58"/><circle cx="${ex + tx}" cy="${ey}" r="58"/><path d="M${tx - 9},${ey - 6} q9,-9 18,0"/></g><g fill="none" stroke="#F0B040" stroke-width="4"><circle cx="${-ex + tx}" cy="${ey}" r="58"/><circle cx="${ex + tx}" cy="${ey}" r="58"/></g>`;
    s += `<path d="M${tx * 1.3 - 12},-76 q12,14 24,0" stroke="${q.peau[2]}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    if (who === 'koffi') s += `<path d="M${tx * 1.15 - 30},-10 Q${tx * 1.15},-26 ${tx * 1.15 + 30},-10 Q${tx * 1.15 + 22},22 ${tx * 1.15},22 Q${tx * 1.15 - 22},22 ${tx * 1.15 - 30},-10Z" fill="${q.cheveux}" stroke="${N}" stroke-width="7"/>`;
    s += bouche(tx * 1.15, -38, p.bouche, p.ouv, q);
    if (who === 'serge') s += `<path d="M${tx * 1.2},-64 C${tx * 1.2 - 22},-72 ${tx * 1.2 - 58},-60 ${tx * 1.2 - 62},-40 C${tx * 1.2 - 40},-48 ${tx * 1.2 - 16},-46 ${tx * 1.2},-52 C${tx * 1.2 + 16},-46 ${tx * 1.2 + 40},-48 ${tx * 1.2 + 62},-40 C${tx * 1.2 + 58},-60 ${tx * 1.2 + 22},-72 ${tx * 1.2},-64Z" fill="${q.cheveux}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>`;
    if (p.larme) { const u = p.larme; for (const c of [-1, 1]) { const y = ey + 44 + u * (c > 0 ? 74 : 52); s += `<path d="M${c * (ex + 12) + tx},${ey + 38} Q${c * (ex + 20) + tx},${(ey + 38 + y) / 2} ${c * (ex + 22) + tx},${y}" stroke="#BFE4FF" stroke-width="9" fill="none" opacity=".75" stroke-linecap="round"/><path d="M${c * (ex + 22) + tx},${y - 14} q15,21 0,31 q-15,-10 0,-31z" fill="#D8F0FF" stroke="${N}" stroke-width="5"/>`; } }
    if (p.sueur) s += `<path d="M${-138 + tx},${-216 + (t * 46 % 46)} q17,26 0,37 q-17,-11 0,-37z" fill="#CBEAFF" stroke="${N}" stroke-width="6"/>`;
  }
  s += cheveuxAvant(who, q, p) + '</g>';
  if (!p.derriere) { if (p.mg) s += bras(id, who, q, -1, p.mg, p); if (p.md) s += bras(id, who, q, 1, p.md, p); }
  return s + (p.plus || '') + '</g></g>';
}

/* ---------- batterie ---------- */
const FONT = `font-family="Poppins" font-weight="900"`;
const teinte = v => v > 45 ? 'v' : v > 19 ? 'o' : 'r';
function gros(txt, x, y, t, c = '#fff', w = .3, extra = '') {
  return `<text x="${x}" y="${y}" text-anchor="middle" ${FONT} font-size="${t}" fill="${N}" stroke="${N}" stroke-width="${t * w}" stroke-linejoin="round" ${extra}>${txt}</text><text x="${x}" y="${y}" text-anchor="middle" ${FONT} font-size="${t}" fill="${c}" stroke="${c}" stroke-width="${t * .045}" ${extra}>${txt}</text>`;
}
/** batterie(id, v, {x,y,s,t,rot,o,flotte,signe,sans}) ; v = 0..100, ou '?' */
export function batterie(id, v, p = {}) {
  p = { t: 0, s: 1, rot: 0, o: 1, ...p }; const t = p.t, inc = v === '?', n = inc ? 0 : clamp(v, 0, 100), k = teinte(n), bas = !inc && n < 20;
  const fl = p.flotte === 0 ? 0 : Math.sin(t * 2.3 + (p.ph || 0)) * 9, tr = bas && p.flotte !== 0 ? Math.sin(t * 41) * 1.6 : 0;
  const cl = bas ? .62 + .38 * (Math.sin(t * 9) > -.2 ? 1 : 0) : 1;
  let s = `<g transform="translate(${r1(p.x + tr)},${r1(p.y + fl)}) rotate(${r1(p.rot + (p.flotte === 0 ? 0 : Math.sin(t * 1.6 + (p.ph || 0)) * 1.8))}) scale(${p.s})" opacity="${p.o}">`;
  if (p.lueur !== 0) s += `<ellipse cx="0" cy="0" rx="235" ry="150" fill="url(#${id}g${inc ? 'j' : k})" opacity="${(p.lueur ?? .8) * cl}"/>`;
  s += `<path d="M124,-26 h18 q12,0 12,12 v28 q0,12 -12,12 h-18z" fill="#8D93AE" stroke="${N}" stroke-width="12" stroke-linejoin="round"/><rect x="-130" y="-66" width="260" height="132" rx="32" fill="url(#${id}bf)" stroke="${N}" stroke-width="13"/>`;
  const w = 222 * n / 100; if (n > 0 && p.txt !== '') s += `<clipPath id="${id}cb${++COMPTE}"><rect x="-111" y="-47" width="222" height="94" rx="17"/></clipPath><rect x="-111" y="-47" width="${Math.max(9, w)}" height="94" fill="url(#${id}b${k})" clip-path="url(#${id}cb${COMPTE})" opacity="${cl}"/>`;
  s += `<path d="M-98,-36 Q-96,-44 -86,-44 H86 Q98,-44 98,-34 Q40,-24 -98,-22Z" fill="#fff" opacity=".28"/>`;
  if (p.txt !== '') s += gros(inc ? '? %' : Math.round(n) + ' %', 0, n >= 99.5 ? 23 : 25, n >= 99.5 ? 64 : 72);
  if (bas && p.txt !== '') for (let i = 0; i < 2; i++) { const u = (t * 1.3 + i * .5) % 1; s += `<path d="M${i ? 150 : -146},${-58 - u * 26} l${i ? 12 : -12},-16 l-2,14 l${i ? 14 : -14},-15" stroke="#FFD25A" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${1 - u}"/>`; }
  return s + '</g>';
}
export function horloge(x, y, s, h, m, sec) {
  let g = `<g transform="translate(${x},${y}) scale(${s})"><circle r="104" fill="#F4F0E6" stroke="${N}" stroke-width="16"/><circle r="104" fill="none" stroke="#E8742C" stroke-width="5"/>`;
  for (let i = 0; i < 12; i++) g += `<path d="M0,-84 v${i % 3 ? 10 : 20}" transform="rotate(${i * 30})" stroke="${N}" stroke-width="${i % 3 ? 5 : 9}" stroke-linecap="round"/>`;
  return g + `<path d="M0,10 V-48" transform="rotate(${(h % 12) * 30 + m / 2})" stroke="${N}" stroke-width="14" stroke-linecap="round"/><path d="M0,14 V-74" transform="rotate(${m * 6})" stroke="${N}" stroke-width="9" stroke-linecap="round"/><path d="M0,20 V-78" transform="rotate(${sec * 6})" stroke="#D8432E" stroke-width="4" stroke-linecap="round"/><circle r="10" fill="${N}"/></g>`;
}

// ---- sur la toile
let base; const lesDefs = () => { if (!base) { base = {}; for (const e of arbre(defs('p')).firstChild.children) base[e.id] = e; } return base; };
export const jouer = (c, dessin) => dessinerSvg(c, dessin, lesDefs());
/// Les humeurs que l'IA peut choisir : visage, mains et petits gestes
export const HUMEURS = {
  content: t => ({ bouche: 'sourire', sourcil: 0.2, sh: -4, mg: [-118, 196, 30], md: [118, 196, 30], hoche: Math.sin(t * 2.4) * 0.12 }),
  parle: t => ({ bouche: 'parle', ouv: Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3) * 0.5), sourcil: 0.15, mg: [-120, 190, 30], md: [150 + Math.sin(t * 3) * 14, 70 + Math.cos(t * 3.4) * 16, 40], tete: Math.sin(t * 1.9) * 2.4 }),
  triste: t => ({ bouche: 'triste', sourcil: -1, lid: 0.66, dy: 0.5, tete: 4, mg: [-96, 220, 20], md: [96, 220, 20], larme: (t * 0.5) % 1 }),
  choque: t => ({ bouche: 'o', ouv: 0.8 + 0.1 * Math.sin(t * 9), pupille: 0.7, sourcil: -0.2, sh: -20, lid: 1.1, mg: [-150, -40, 66], md: [150, -40, 66], sueur: 1 }),
  fatigue: t => ({ bouche: 'vague', lid: 0.42 + 0.06 * Math.sin(t * 1.4), cernes: 1, sourcil: -0.6, dy: 0.4, tete: 6 + Math.sin(t * 0.9) * 2, mg: [-90, 226, 16], md: [90, 226, 16] }),
  fete: t => ({ bouche: 'grand', lid: 0, joie: 1, fixe: 1, sourcil: 0.3, sh: -12, mg: [-176, -150 + Math.sin(t * 8) * 20, 40], md: [176, -150 - Math.sin(t * 8) * 20, 40], corps: Math.sin(t * 8) * 2.4, pouce: 1 }),
  reflechit: t => ({ bouche: 'neutre', dx: 0.6, dy: -0.7, sourcil: 0.5, turn: 0.35, tete: -4, mg: [-104, 200, 24], md: [52, 20, 74] }),
  colere: t => ({ bouche: 'dents', sourcil: 1.5, sh: 8, rouge: 0.25, mg: [-140, 150, 44], md: [140, 150, 44], tete: Math.sin(t * 21) * 0.9 }),
};
