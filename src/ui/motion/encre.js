// Un monde en volume dessiné à l'encre : des formes, une caméra à l'œil rond, des aplats de couleur, puis le trait noir par-dessus.
// Rien n'est téléchargé : tout est calculé ici, et l'image d'un instant est toujours la même, à la lecture comme à l'export.

// ---- un peu de géométrie
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k], vers = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
export const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/// Un repère : une origine et trois axes. L'avant est du côté de -Z : lacet > 0 le tourne vers la droite, tangage > 0 vers le haut ; roulis > 0 penche la tête à gauche. En radians
export function repere(o = [0, 0, 0], lacet = 0, tangage = 0, roulis = 0, dans) {
  const [a, b, c, d, e, f] = [Math.cos(lacet), -Math.sin(lacet), Math.cos(tangage), Math.sin(tangage), Math.cos(roulis), Math.sin(roulis)];
  const X = [a * e + b * d * f, c * f, -b * e + a * d * f], Y = [-a * f + b * d * e, c * e, b * f + a * d * e], Z = [b * c, -d, a * c], r = { o, X, Y, Z }; return dans ? { o: au(dans, o), X: sens(dans, X), Y: sens(dans, Y), Z: sens(dans, Z) } : r;
}
export const sens = (r, v) => [0, 1, 2].map(i => r.X[i] * v[0] + r.Y[i] * v[1] + r.Z[i] * v[2]), au = (r, v) => plus(r.o, sens(r, v));
/// Un repère dont Y suit une direction, et dont l'avant (-Z) regarde au plus près de « avant » : pour poser un objet au bout d'un bras, une tête, un personnage
export const selon = (o, Y, avant) => { const y = unit(Y), c = croix(avant, y), x = unit(long(c) > 1e-6 ? c : croix(Math.abs(y[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0], y)), z = croix(x, y); return { o, X: x, Y: y, Z: z }; };
const teintes = new Map();
/// '#rrggbb', '#rgb' ou [r, v, b] de 0 à 1. Une couleur illisible devient un gris, jamais une panne
export const teinte = h => { if (Array.isArray(h)) return h; let t = teintes.get(h); if (!t) { const x = /^#[0-9a-f]{3}$/i.test(h) ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : /^#[0-9a-f]{6}/i.test(h) ? h : '#9a9a9a'; if (teintes.size > 4000) teintes.clear(); teintes.set(h, t = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255)); } return t; };
const bruit = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- la pâte : on y empile des formes, la carte graphique la dessine d'un coup
const PAS = 13; // place, sens, couleur, numéro, image (u, v, couche)
export class Pate {
  constructor(n = 24000) { this.S = new Float32Array(n * PAS); this.I = new Uint32Array(n * 6); this.vider(); }
  vider() { this.n = 0; this.m = 0; this.id = 1; return this; }
  /// Chaque objet a son numéro : le trait noir passe là où deux numéros se touchent
  objet() { this.id = this.id % 250 + 1; return this; }
  place(n, m) { if ((this.n + n) * PAS > this.S.length) { const S = new Float32Array(Math.max(this.S.length * 2, (this.n + n) * PAS)); S.set(this.S); this.S = S; } if (this.m + m > this.I.length) { const I = new Uint32Array(Math.max(this.I.length * 2, this.m + m)); I.set(this.I); this.I = I; } }
  pt(p, n, c, u = 0, v = 0, k = -1, plat = 0) { const S = this.S; let i = this.n * PAS; S[i++] = p[0]; S[i++] = p[1]; S[i++] = p[2]; S[i++] = n[0]; S[i++] = n[1]; S[i++] = n[2]; S[i++] = c[0]; S[i++] = c[1]; S[i++] = c[2]; S[i++] = this.id + plat; S[i++] = u; S[i++] = v; S[i] = k; return this.n++; }
  /// Une grille de points (i, j) : la base de presque tout
  grille(a, b, f) { this.place((a + 1) * (b + 1), a * b * 6); const d = this.n; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) f(i / a, j / b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = d + j * (a + 1) + i; this.I[this.m++] = q; this.I[this.m++] = q + 1; this.I[this.m++] = q + a + 1; this.I[this.m++] = q + 1; this.I[this.m++] = q + a + 2; this.I[this.m++] = q + a + 1; } return this; }
  /// Un panneau plat, coupé assez fin pour que l'œil rond le courbe. image : une couche ; coul peut dépendre de la place
  dalle(o, U, V, coul, { pas = 0.22, image = -1, plat = 0, uv = [0, 0, 1, 1] } = {}) { const n = unit(croix(U, V)), f = typeof coul === 'function' ? coul : null, c = f ? null : teinte(coul), a = Math.min(60, Math.max(1, Math.ceil(long(U) / pas))), b = Math.min(60, Math.max(1, Math.ceil(long(V) / pas))); return this.grille(a, b, (u, v) => this.pt([o[0] + U[0] * u + V[0] * v, o[1] + U[1] * u + V[1] * v, o[2] + U[2] * u + V[2] * v], n, f ? teinte(f(u, v)) : c, uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * (1 - v), image, plat)); }
  /// Des carreaux francs, chacun de sa couleur : un sol, un mur de faïence
  carreaux(o, U, V, nu, nv, coul, coupe = 2) { const n = unit(croix(U, V)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = teinte(coul(i, j)); this.grille(coupe, coupe, (u, v) => this.pt([0, 1, 2].map(k => o[k] + U[k] * (i + u) / nu + V[k] * (j + v) / nv), n, c)); } return this; }
  /// Une boîte. images : { avant, arriere, gauche, droite, haut, bas } → couche
  bloc(r, [w, h, d], coul, { images = {}, pas = 0.25, sans = '', plat = 0, teintes: T = {} } = {}) {
    const q = (x, y, z) => au(r, [x * w / 2, y * h / 2, z * d / 2]), F = { avant: [q(1, -1, -1), q(-1, -1, -1), q(1, 1, -1)], arriere: [q(-1, -1, 1), q(1, -1, 1), q(-1, 1, 1)], gauche: [q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, -1)], droite: [q(1, -1, 1), q(1, -1, -1), q(1, 1, 1)], haut: [q(-1, 1, 1), q(1, 1, 1), q(-1, 1, -1)], bas: [q(-1, -1, -1), q(1, -1, -1), q(-1, -1, 1)] };
    for (const [k, [a, b, c]] of Object.entries(F)) if (!sans.includes(k)) this.dalle(a, moins(b, a), moins(c, a), T[k] ?? coul, { pas, image: images[k] ?? -1, plat }); return this;
  }
  /// Une boule étirée
  boule(r, [a, b, c], coul, { n = 20, m = 14, de = 0, a: fin = 1, plat = 0, devant = -1 } = {}) { const k = teinte(coul), moitie = (t0, tour, image) => this.grille(n, m, (u, v) => { const t = t0 + u * tour, p = (de + (fin - de) * v) * 3.14159, x = Math.sin(p) * Math.cos(t), y = Math.cos(p), z = Math.sin(p) * Math.sin(t); this.pt(au(r, [x * a, y * b, z * c]), unit(sens(r, [x / a, y / b, z / c])), k, 0.5 - x / 2, 0.5 - y / 2, image, plat); }); if (devant < 0) return moitie(0, 6.28318, -1); moitie(3.14159, 3.14159, devant); return moitie(0, 3.14159, -1); } // devant : un visage, sur la moitié avant
  /// Un objet tourné : un profil [rayon, hauteur] qui fait le tour
  tour(r, profil, coul, { n = 24, image = -1, plat = 0 } = {}) { const f = typeof coul === 'function' ? coul : null, k = f ? null : teinte(coul), m = profil.length - 1; return this.grille(n, m, (u, v) => { const i = Math.round(v * m), t = u * 6.28318, [R, y] = profil[i], [R0, y0] = profil[Math.max(0, i - 1)], [R1, y1] = profil[Math.min(m, i + 1)], s = [(y1 - y0), -(R1 - R0)], c = Math.cos(t), d = Math.sin(t); this.pt(au(r, [R * c, y, R * d]), unit(sens(r, [s[0] * c, s[1], s[0] * d])), f ? f(u, v, i) : k, u, 1 - v, image, plat); }); }
  /// Un tuyau qui suit des points, avec son épaisseur à chacun : un bras, une jambe, un doigt, une lanière. pli : les plis du tissu
  tube(P, R, coul, { n = 12, k = 5, pli = 0, graine = 1, aplat = 1, bouts = true } = {}) {
    const Q = [], N = P.length - 1; for (let i = 0; i < N; i++) for (let j = 0; j < (i === N - 1 ? k + 1 : k); j++) { const t = j / k, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)], x = [0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)), e = t * t * (3 - 2 * t); Q.push([x, (R[i] + (R[i + 1] - R[i]) * e)]); }
    if (bouts) { const [a, ra] = Q[0], [b, rb] = Q.at(-1), da = unit(moins(Q[0][0], Q[1][0])), db = unit(moins(Q.at(-1)[0], Q.at(-2)[0])); Q.unshift([plus(a, fois(da, ra * 0.75)), ra * 0.02], [plus(a, fois(da, ra * 0.5)), ra * 0.72]); Q.push([plus(b, fois(db, rb * 0.5)), rb * 0.72], [plus(b, fois(db, rb * 0.75)), rb * 0.02]); }
    const c = teinte(coul), M = Q.length - 1; let X = null; const A = Q.map(([p], i) => { const d = unit(moins(Q[Math.min(M, i + 1)][0], Q[Math.max(0, i - 1)][0])); if (!X) X = unit(croix(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); X = unit(moins(X, fois(d, scal(X, d)))); return [X, croix(d, X), d]; });
    return this.grille(n, M, (u, v) => { const i = Math.round(v * M), t = u * 6.28318, [p, r] = Q[i], [x, y] = A[i], dr = (Q[Math.min(M, i + 1)][1] - Q[Math.max(0, i - 1)][1]) / (long(moins(Q[Math.min(M, i + 1)][0], Q[Math.max(0, i - 1)][0])) || 1), q = r * (1 + pli * (Math.sin(i * 1.9 + graine * 3 + Math.cos(t) * 1.4) * 0.6 + bruit(i + graine, Math.round(u * n) % n) * 0.8 - 0.4)), s = plus(fois(x, Math.cos(t)), fois(y, Math.sin(t) * aplat)); this.pt(plus(p, fois(s, q)), unit(moins(s, fois(A[i][2], dr))), c); });
  }
  /// Un corps fait d'anneaux ovales : [hauteur, largeur, épaisseur, avancée]. devant : l'image du vêtement, sur la moitié avant
  anneaux(r, L, coul, { n = 16, devant = -1, dos = -1, lisse = 5, carre = 0.92 } = {}) {
    const A = []; L.forEach((a, i) => { const b = L[i + 1]; if (!b) return A.push(a); for (let j = 0; j < lisse; j++) { const t = j / lisse, e = t * t * (3 - 2 * t); A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * e]); } });
    const c = teinte(coul), M = A.length - 1, W = Math.max(...A.map(a => a[1])), y0 = A[0][0], y1 = A[M][0], s = v => Math.sign(v) * Math.abs(v) ** carre;
    for (const [de, k] of [[Math.PI, devant], [0, dos]]) this.grille(n, M, (u, v) => { const i = Math.round(v * M), t = de + u * Math.PI, [y, a, b, z = 0] = A[i], [y_, a_] = A[Math.max(0, i - 1)], [y2, a2] = A[Math.min(M, i + 1)], x = s(Math.cos(t)), w = s(Math.sin(t)); this.pt(au(r, [x * a, y, z + w * b]), unit(sens(r, [Math.cos(t) / a, -(a2 - a_) / ((y2 - y_) || 1e-3) / W, Math.sin(t) / b])), c, 0.5 - x * a / W / 2, (y1 - y) / (y1 - y0), k); }); return this;
  }
}

// ---- le dessin
const SOMMET = `#version 300 es
precision highp float; layout(location=0) in vec3 a; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec3 u;
uniform mat3 vue; uniform vec3 oeil; uniform vec2 champ; uniform float loin, courbe; uniform mat4 jour; out vec3 vn, vw, vc, vu, vj; out float angle; flat out float num;
void main(){ vec3 q=vue*(a-oeil); float d=max(length(q),1e-4), t=acos(clamp(-q.z/d,-1.,1.)), m=length(q.xy); vec2 r=m>1e-6?q.xy/m*mix(tan(min(t,1.45)),t,courbe):vec2(0.); gl_Position=vec4(r*champ,d/loin*2.-1.,1.); angle=t; vn=n; vw=a; vc=c.rgb; num=c.w; vu=u; vj=(jour*vec4(a,1.)).xyz*.5+.5; }`;
const COULEUR = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec3 vn, vw, vc, vu, vj; in float angle; flat in float num; layout(location=0) out vec4 o; layout(location=1) out vec4 info;
uniform sampler2DArray fixe, vif; uniform sampler2D ombres; uniform mat3 vue; uniform vec3 oeil, soleil, haut, bas, lumiere, lampe; uniform float force, limite, lisse, brille;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float br(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float ombre(float nl){ if(vj.x<0.||vj.x>1.||vj.y<0.||vj.y>1.||vj.z>1.) return 1.; float s=0., b=.0016+.003*(1.-nl); vec2 p=1./vec2(textureSize(ombres,0)); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=step(vj.z-b,texture(ombres,vj.xy+vec2(i,j)*p*1.1).r); return smoothstep(.3,.7,s/9.); }
void main(){ if(angle>limite) discard; vec3 V=normalize(oeil-vw), N=normalize(vn); if(dot(N,V)<0.) N=-N; vec3 b=vc; if(vu.z>=0.){ vec4 t=vu.z>99.5?texture(vif,vec3(vu.xy,vu.z-100.)):texture(fixe,vu); b=mix(b,t.rgb/max(t.a,1e-3),t.a); }
  float plat=fract(num); info=vec4((vue*N).xy*.5+.5,floor(num)/255.,plat>.2?.45:1.); if(plat>.3){ o=vec4(b*(plat>.6?vec3(1.):force<.5?vec3(.42,.46,.62):vec3(1.)),1.); return; }
  float g=br(vw.xz*7.+vw.y*5.3)*.6+br(vw.zy*17.+vw.x*9.)*.4, nl=dot(N,soleil), s=smoothstep(.0,.05,nl-.04)*(nl>0.?ombre(nl):0.); vec3 a=mix(bas,haut,.5+.5*N.y); float cle=dot(N,normalize(lampe-vw)); a*=mix(.8,1.,smoothstep(-.12,.02,cle+(g-.5)*.34)); a*=mix(.93,1.,smoothstep(.34,.4,cle+(g-.5)*.5));
  vec3 plats=b*(a+lumiere*s*(1.-.1*step(nl,.35))); float d=max(0.,nl)*(nl>0.?ombre(nl):0.), c2=max(0.,cle)*.35; vec3 R=reflect(-V,N); float f=pow(1.-max(0.,dot(N,V)),3.); vec3 doux=b*(mix(bas,haut,.5+.5*N.y)*(.72+c2)+lumiere*d*1.15)+brille*(pow(max(0.,dot(R,soleil)),40.)*step(.01,d)*.8+f*.16)*(lumiere+.35);
  o=vec4(min(mix(plats,doux,lisse),vec3(1.)),1.); }`;
const PLEIN = `#version 300 es
precision highp float; out vec2 p; void main(){ p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const TRAIT = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D image, info, fond; uniform vec2 taille; uniform float ep, loin, bord, paupiere, papier; uniform vec3 encre;
float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); } float br(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 px=1./taille; float U=taille.y/1920.; vec2 j=vec2(br(p*vec2(46.,82.))-.5,br(p*vec2(46.,82.)+37.)-.5)*3.2*U*px, q=p+j; vec4 a=texture(info,q); float da=texture(fond,q).r*loin, e=0.; float pres=clamp(1.25/(da+.35),.42,1.25), R=ep*U*pres*(.62+.85*br(p*vec2(13.,23.)+a.b*9.)); vec3 na=vec3(a.xy*2.-1.,0.); na.z=sqrt(max(0.,1.-dot(na.xy,na.xy)));
  for(int i=0;i<12;i++){ float t=float(i)*.5236+.2; vec2 s=q+vec2(cos(t),sin(t))*R*(i%2==0?1.:.55)*px; vec4 b=texture(info,s); float db=texture(fond,s).r*loin; vec3 nb=vec3(b.xy*2.-1.,0.); nb.z=sqrt(max(0.,1.-dot(nb.xy,nb.xy))); float m=min(a.a,b.a), x=max(step(.002,abs(a.b-b.b)),max(step(.05+.14*min(da,db),abs(da-db)),step(dot(na,nb),.55))); e=max(e,x*(i%2==0?.82:1.)*mix(.5,1.,step(.9,m))); }
  vec3 c=texture(image,p).rgb; if(ep>0.) c=mix(c,encre,e*.96); float g=h(floor(p*taille/max(1.,U*1.6)))-.5; c+=g*.022*papier; vec2 v=(p-.5)*vec2(1.,1.06); c*=1.-bord*smoothstep(.2,.62,dot(v,v)*1.55);
  if(paupiere>0.){ float y=abs(p.y-.5+.05*(1.-4.*(p.x-.5)*(p.x-.5)))*2., k=1.-paupiere*1.12; c*=1.-smoothstep(k-.03,k+.03,y)*.985; c*=1.-.5*paupiere*paupiere; } o=vec4(c,1.); }`;

let E; const COTE = 512, COUCHES = 44, VISAGE = 320, VIVES = 8, OMBRE = 2048;
function ouvrir() {
  if (E !== undefined) return E; const toile = new OffscreenCanvas(64, 64), g = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) { console.warn('pas de dessin en volume sur cet ordinateur'); return E = null; }
  const prog = (a, b) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error('dessin : ' + g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('dessin : ' + g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const { name } = g.getActiveUniform(p, i); u[name] = g.getUniformLocation(p, name); } return { p, u }; };
  const couches = (cote, n, mips) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, mips ? Math.log2(cote) + 1 : 1, g.RGBA8, cote, cote, n); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D_ARRAY, k, g.CLAMP_TO_EDGE); return t; };
  const ot = g.createTexture(), of = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, ot); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, OMBRE, OMBRE); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, of); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, ot, 0); g.drawBuffers([g.NONE]);
  toile.addEventListener('webglcontextlost', e => { e.preventDefault(); E = undefined; decors.clear(); });
  const fixes = couches(COTE, COUCHES, true); g.getExtension('EXT_texture_filter_anisotropic') && g.texParameterf(g.TEXTURE_2D_ARRAY, 0x84FE, 4);
  return E = { g, toile, scene: prog(SOMMET, COULEUR), ombre: prog(`#version 300 es\nlayout(location=0) in vec3 a; layout(location=2) in vec4 c; uniform mat4 jour; flat out float num; void main(){ gl_Position=jour*vec4(a,1.); num=c.w; }`, '#version 300 es\nprecision highp float; flat in float num; void main(){ if(fract(num)>.3) discard; }'), trait: prog(PLEIN, TRAIT), fixes, vives: couches(VISAGE, VIVES, false), ot, of, cibles: new Map(), rangs: new Map(), sale: false, vide: g.createVertexArray() };
}
export const sait = () => { try { return !!ouvrir(); } catch (e) { console.warn(e.message); E = null; return false; } };
/// Sans carte graphique, une phrase que la personne comprend, et que l'IA lit pour redessiner à plat
const moteur = () => { if (!sait()) throw new Error('Cet ordinateur ne sait pas dessiner en volume (V) : il faut tout dessiner à plat.'); return E; };

// ---- les images posées sur les formes : pancartes, écrans, vêtements, visages
const feuille = (w, h = w) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); let grande, petite;
/// Une image qui ne bouge pas, gardée par son nom. dessin(c, 512)
export function couche(cle, dessin) {
  const e = moteur(); let r = e.rangs.get(cle); if (r != null) { e.rangs.delete(cle); e.rangs.set(cle, r); return r; } if (e.rangs.size >= COUCHES) { const [k, v] = e.rangs.entries().next().value; e.rangs.delete(k); r = v; decors.clear(); } else r = e.rangs.size;
  const c = grande ??= feuille(COTE); c.reset(); dessin(c, COTE); envoyer(e.fixes, c, COTE, r); e.rangs.set(cle, r); e.sale = true; return r;
}
const envoyer = (t, c, n, r) => { const { g } = moteur(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, r, n, n, 1, g.RGBA, g.UNSIGNED_BYTE, c.canvas); };
/// Une image qui change sans cesse, à une place fixe : un visage qui parle
export function vive(rang, cle, dessin) { moteur(); const c = petite ??= feuille(VISAGE); c.reset(); dessin(c, VISAGE); envoyer(E.vives, c, VISAGE, rang); return 100 + rang; } // redessinée à chaque image : une bouche ou un clignement ne se garde pas en mémoire

// ---- une image
const decors = new Map(), mobile = { pate: new Pate(30000) };
const charger = (d, fixe) => { const { g } = moteur(), p = d.pate; if (!d.vao) { d.vao = g.createVertexArray(); d.v = g.createBuffer(); d.i = g.createBuffer(); g.bindVertexArray(d.vao); g.bindBuffer(g.ARRAY_BUFFER, d.v); [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 3, 10]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, PAS * 4, o * 4); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, d.i); } g.bindVertexArray(d.vao); g.bindBuffer(g.ARRAY_BUFFER, d.v); g.bufferData(g.ARRAY_BUFFER, p.S.subarray(0, p.n * PAS), fixe ? g.STATIC_DRAW : g.STREAM_DRAW); g.bufferData(g.ELEMENT_ARRAY_BUFFER, p.I.subarray(0, p.m), fixe ? g.STATIC_DRAW : g.STREAM_DRAW); d.m = p.m; };
/// Un lieu ne se construit qu'une fois ; bati(pate) remplit la pâte
export function decor(cle, bati) { let d = decors.get(cle); if (!d) { if (decors.size > 5) decors.clear(); d = { pate: new Pate(40000) }; d.infos = bati(d.pate); if (!decors.has(cle)) decors.set(cle, d); charger(d, true); d.pate = { n: 0 }; } return d; }
const cible = (w, h) => { const { g, cibles } = moteur(), k = w + 'x' + h; let c = cibles.get(k); if (c) return c; if (cibles.size > 3) { for (const x of cibles.values()) { for (const t of x.t) g.deleteTexture(t); g.deleteFramebuffer(x.f); } cibles.clear(); } const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.activeTexture(g.TEXTURE0); const t = [[g.RGBA8, g.COLOR_ATTACHMENT0, g.LINEAR], [g.RGBA8, g.COLOR_ATTACHMENT1, g.NEAREST], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT, g.NEAREST]].map(([q, a, l]) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, q, w, h); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, l); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.framebufferTexture2D(g.FRAMEBUFFER, a, g.TEXTURE_2D, t, 0); return t; }); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); cibles.set(k, c = { f, t }); return c; };
/// Le soleil regarde la pièce tout droit : une boîte de lumière autour d'elle
const matriceJour = (s, [x, y, z], R) => { const r = selon([0, 0, 0], s, Math.abs(s[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]), A = r.X, B = r.Z, C = r.Y, o = [x, y, z], k = 1 / R; return new Float32Array([A[0] * k, B[0] * k, -C[0] * k * 0.5, 0, A[1] * k, B[1] * k, -C[1] * k * 0.5, 0, A[2] * k, B[2] * k, -C[2] * k * 0.5, 0, -scal(A, o) * k, -scal(B, o) * k, scal(C, o) * k * 0.5, 1]); };
/// Les angles pour regarder un point depuis un autre
export const viser = (o, v) => { const d = moins(v, o); return { lacet: Math.atan2(d[0], -d[2]), tangage: Math.atan2(d[1], Math.hypot(d[0], d[2])) }; };
/// Peint l'image sur une toile ordinaire. mobiles(pate) y met ce qui bouge. camera : { o, vers ou lacet et tangage, roulis, champ (demi-hauteur vue, en radians), courbe (0 : objectif normal, 1 : œil rond) }
export function peindre(c, W, H, { lieu, mobiles, camera, ambiance: A, ep = 2.5, bord = 0.34, paupiere = 0, papier = 1, lisse = 0, brille = 0, finesse = 1.5 }) {
  const { g, toile, scene, ombre, trait } = moteur(), m = c.getTransform(), k = Math.min(1, Math.hypot(m.a, m.b) || 1) * finesse, w = Math.max(64, Math.min(4096, Math.round(W * k / 8) * 8)), h = Math.max(64, Math.min(4096, Math.round(H * k / 8) * 8));
  if (toile.width < w || toile.height < h) { toile.width = Math.max(w, toile.width); toile.height = Math.max(h, toile.height); } mobile.pate.vider().id = 120; mobiles(mobile.pate); charger(mobile);
  const t = cible(w, h), jour = matriceJour(A.soleil, A.centre ?? [0, 1, -1], A.rayon ?? 7), deux = lieu ? [lieu, mobile] : [mobile], ou = camera.vers ? viser(camera.o, camera.vers) : camera, courbe = camera.courbe ?? 0, r = repere([0, 0, 0], ou.lacet ?? 0, ou.tangage ?? 0, camera.roulis ?? 0), vue = new Float32Array([r.X[0], r.Y[0], r.Z[0], r.X[1], r.Y[1], r.Z[1], r.X[2], r.Y[2], r.Z[2]]), LOIN = A.loin ?? 40, demi = camera.champ ?? 0.5, v = Math.tan(demi) * (1 - courbe) + demi * courbe;
  g.disable(g.BLEND); g.disable(g.CULL_FACE); g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.depthMask(true); const tout = () => { for (const d of deux) if (d.m) { g.bindVertexArray(d.vao); g.drawElements(g.TRIANGLES, d.m, g.UNSIGNED_INT, 0); } }, lier = (i, q, x) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(q, x); };
  lier(0, g.TEXTURE_2D_ARRAY, null); g.bindFramebuffer(g.FRAMEBUFFER, E.of); g.viewport(0, 0, OMBRE, OMBRE); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(ombre.p); g.uniformMatrix4fv(ombre.u.jour, false, jour); if (A.direct !== 0) tout();
  g.bindFramebuffer(g.FRAMEBUFFER, t.f); g.viewport(0, 0, w, h); g.clearBufferfv(g.COLOR, 0, [...teinte(A.ciel ?? '#cfd6d2'), 1]); g.clearBufferfv(g.COLOR, 1, [0.5, 0.5, 0, 0.4]); g.clearBufferfv(g.DEPTH, 0, [1]); g.useProgram(scene.p); const u = scene.u;
  lier(0, g.TEXTURE_2D_ARRAY, E.fixes); if (E.sale) { g.generateMipmap(g.TEXTURE_2D_ARRAY); E.sale = false; } lier(1, g.TEXTURE_2D_ARRAY, E.vives); lier(2, g.TEXTURE_2D, E.ot); g.uniform1i(u.fixe, 0); g.uniform1i(u.vif, 1); g.uniform1i(u.ombres, 2);
  g.uniformMatrix3fv(u.vue, false, vue); g.uniform3fv(u.oeil, camera.o); g.uniform2f(u.champ, H / W / v, 1 / v); g.uniform1f(u.loin, LOIN); g.uniform1f(u.courbe, courbe); g.uniform1f(u.limite, 1.4 + 0.75 * courbe); g.uniform1f(u.lisse, lisse); g.uniform1f(u.brille, brille); g.uniformMatrix4fv(u.jour, false, jour); g.uniform3fv(u.soleil, unit(A.soleil)); for (const q of ['haut', 'bas', 'lumiere', 'lampe']) g.uniform3fv(u[q], A[q]); g.uniform1f(u.force, A.nuit ? 0 : 1); tout();
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, toile.height - h, w, h); g.disable(g.DEPTH_TEST); g.useProgram(trait.p); lier(0, g.TEXTURE_2D, t.t[0]); lier(1, g.TEXTURE_2D, t.t[1]); lier(2, g.TEXTURE_2D, t.t[2]); g.uniform1i(trait.u.image, 0); g.uniform1i(trait.u.info, 1); g.uniform1i(trait.u.fond, 2); g.uniform2f(trait.u.taille, w, h); g.uniform1f(trait.u.ep, ep); g.uniform1f(trait.u.loin, LOIN); g.uniform1f(trait.u.bord, bord); g.uniform1f(trait.u.paupiere, paupiere); g.uniform1f(trait.u.papier, papier); g.uniform3fv(trait.u.encre, teinte(A.encre ?? '#15120f')); g.bindVertexArray(E.vide); g.drawArrays(g.TRIANGLES, 0, 3);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(toile, 0, 0, w, h, 0, 0, W, H); c.restore();
}
