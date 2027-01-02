// Quand aucun modèle ne ressemble à la vidéo, l'IA dessine le style elle-même : elle écrit son code, l'app le montre à côté de l'original, et elle se corrige.
// Ce fichier, c'est ce qu'on lui demande et la lecture de ses réponses. Rien que des mots : il sert aussi hors de l'écran.
import { ICONES } from './icones.js'; import { BRUITS, SCENES_MAX, txt } from './libres.js';

export const SYSTEME_DESSIN = "Tu es à la fois directeur artistique et développeur graphique. Tu recrées des styles d'animation par le code, avec un œil très exigeant. Tu réponds exactement dans la forme demandée, sans rien autour.";

const OUTILS = `LE CONTRAT
Tu écris le corps d'une fonction JavaScript. Il déclare ce qu'il veut, puis finit par :
return { dessiner(c, S) { /* peint toute l'image */ } };
"c" est un contexte Canvas 2D ordinaire, déjà à l'échelle : tu dessines de (0,0) à (S.W,S.H), soit 1080×1920 en vertical et 1920×1080 en horizontal. Les deux formats doivent marcher.
dessiner est appelée pour n'importe quel instant, dans n'importe quel ordre : tout se calcule depuis S.T ou S.t. Aucun état gardé d'une image à l'autre, pas de hasard (utilise hasard(i), de 0 à 1, toujours le même), pas de minuterie, pas de fetch, pas de DOM. Une image doit se dessiner en moins de 60 ms.

S, l'instant à dessiner
- S.T : secondes depuis le début du film ; S.duree : durée du film ; S.t : secondes depuis le début de la scène ; S.d : durée de la scène ; S.i : son rang ; S.n : nombre de scènes ; S.v : true en vertical
- S.s : la scène, un objet JSON dont TU inventes les champs ; S.avant et S.apres : la scène d'avant et celle d'après (ou null) ; S.scenes : toutes, [{ s, a (début, en secondes de film), d }]. Elles servent à enchaîner sans coupure : pars de l'état de S.avant et va vers celui de S.s.
- S.dit : null, ou { texte, mots: [{ mot, a, b }] en secondes de scène, k : le mot en cours, parle : de 0 (bouche fermée) à 1 (grande ouverte) }
- S.groupe : null, ou les quelques mots à écrire maintenant comme sous-titre { mots: [{ mot, a, b }] en secondes de film, k, texte, a, fin }. N'écris des sous-titres que si S.legendes est vrai et que la vidéo en a.
- S.marque : { nom, lien, logo (image ou null) } ; S.images : ses photos par nom (à dessiner avec c.drawImage) ; S.couleur : null, ou la couleur d'accent voulue par la personne

BOÎTE À OUTILS (déjà disponible, ne la redéfinis pas, n'importe rien)
- borne(x, a=0, b=1) ; L(a, b, p) : entre a et b ; P(t, début, durée, courbe=E.expo) : où en est un geste, de 0 à 1 ; E : { lin, sort, entre, deux, expo, file, rebond, ressort } ; hasard(i) ; flotte(t, amplitude, période, décalage)
- couleurs en '#rrggbb' : melange(a, b, p), voile(couleur, opacité) ; lisible(couleur, fond)
- rond(c, x, y, w, h, r) : prépare un rectangle arrondi (puis c.fill ou c.stroke) ; ombre(c, opacité, flou, y) et sansOmbre(c) ; halo(c, x, y, r, couleur, o) ; dans(c, () => {…}) : save et restore ; poser(c, { x, y, s, r (degrés), o }, () => {…})
- police(nom, graisse, { serre, italique }) ; serre : -0.03 rapproche les lettres, 0.03 les écarte (à faire quand un gros contour les colle) ; avec Poppins (600, 700, 900), Bricolage (200 à 800), Archivo (100 à 900), Manrope (200 à 800), Fraunces (100 à 900), Caveat (400 à 700, écrit à la main), Satisfy (400, pinceau)
- mot(c, texte, x, y, { police, taille, couleur, align: 'gauche'|'centre'|'droite', max, contour: { ep, couleur } }) : une ligne, avec un contour propre si tu le demandes ; largeur(texte, police, taille)
- mettre([lignes], { w, h, taille, police, serre, align: 'gauche'|'centre'|'droite' }) → mise (.h, .taille, .lignes) puis ecrire(c, mise, x, y, { t, quand: (ligne, mot) => seconde, facon: 'rien'|'masque'|'mots'|'glisse'|'tampon'|'plume', police, couleur, fort, contour, surligne }). *mot* entre étoiles prend la couleur "fort". Pour un texte immobile : facon 'rien' et t 99.
- icone(c, nom, x, y, taille, couleur, { ep, p }) : icône au trait, parmi ${Object.keys(ICONES).join(' ')}

LA 3D : V (pour tout ce qui a du volume : pièce, objet, personnage, caméra qui tourne). Ne t'en sers que si la vidéo est en volume ; pour du dessin à plat, Canvas suffit.
Repère : X à droite, Y en haut, Z vers l'arrière de celui qui regarde (l'avant est -Z). Unités : mètres. Angles : radians.
- V.peindre(c, S, { lieu, mobiles: p => {…}, camera, ambiance, ep, lisse, brille, papier, bord, paupiere }) : peint toute l'image 3D. Ensuite, dessine par-dessus en 2D (sous-titres…).
  lieu = V.decor('clé', p => {…}) : ce qui ne bouge pas, construit une seule fois. Si son contenu dépend de la scène, mets-le dans la clé. Place-y tout le décor.
  mobiles : reconstruit à chaque image, pour ce qui bouge (personnages, mains, objets). Reste sous 60 000 points.
  camera : { o: [x,y,z], vers: [x,y,z] (ou lacet, tangage), roulis, champ: demi-hauteur vue (0.3 serré, 0.55 normal, 0.95 très large), courbe: 0 objectif normal, 1 œil rond (fisheye) }
  ambiance : { soleil: [direction vers le soleil], lumiere: [r,v,b] du soleil (0 à 0.8), haut et bas: [r,v,b] lumière du plafond et du sol (0.5 à 1). Au soleil, une surface a exactement sa couleur quand haut + lumiere = 1 ; lampe: [x,y,z] d'une lampe qui modèle les volumes, encre: '#rrggbb', ciel: '#rrggbb', centre: [x,y,z] et rayon : la zone où tombent les ombres, direct: 0 pour couper les ombres }
  ep : épaisseur du trait d'encre autour des formes (0 : aucun trait ; 2.5 normal ; 5 épais). lisse : 0 = aplats de dessin animé, 1 = volumes doux (3D, pâte à modeler). brille : 0 mat, 1 plastique. papier : grain. bord : assombrir les coins (0 à 0.6). paupiere : 0 ouvert, 1 yeux fermés.
- p, la pâte où l'on pose des formes. "r" est un repère : V.repere([x,y,z], lacet, tangage, roulis, dansUnAutreRepere) ou V.selon(origine, axeY, avant). V.au(r, [x,y,z]) donne le point dans le monde.
  Dans un repère, l'avant est -Z et la droite +X. Avec V.repere (et pour la caméra), un lacet a tourne l'avant vers [sin a, 0, -cos a] : positif = vers la droite ; un tangage positif lève l'avant ; un roulis positif penche à gauche. V.viser(de, vers) donne { lacet, tangage }. Avec V.selon, tu donnes toi-même la direction du haut et celle de l'avant : c'est le plus simple pour un personnage, une tête ou une main.
  p.objet() : commence un nouvel objet ; le trait d'encre sépare deux objets. Appelle-la avant chaque chose distincte.
  p.bloc(r, [largeur, hauteur, profondeur], couleur, { images: { avant, arriere, gauche, droite, haut, bas }, teintes: { haut: couleur… }, sans: 'bas' }) : boîte centrée sur r ; sa face "avant" regarde -Z
  p.dalle(coin, [U], [V], couleur, { image, pas }) : panneau plat de coin à coin+U+V. Vu de face, U va vers la droite et V vers le haut
  p.carreaux(coin, [U], [V], nbU, nbV, (i, j) => couleur) : carrelage
  p.boule(r, [rx, ry, rz], couleur, { de, a, devant: image }) : ellipsoïde, ou une partie (de 0 en haut à 1 en bas) ; "devant" est le côté -Z
  p.tour(r, [[rayon, y], …], couleur, { n }) : objet tourné autour de Y (bouteille, tasse, hublot, chapeau, disque)
  p.tube([points], [rayons], couleur, { pli: 0 à 0.15 plis de tissu, aplat }) : bras, jambe, doigt, câble, mèche
  p.anneaux(r, [[y, demiLargeur, demiEpaisseur, avancée], …], couleur, { devant: image, dos: image }) : torse, tête, vêtement, sac ; "devant" est le côté -Z
- images posées sur les formes, dessinées en Canvas 2D sur un carré de 512 : V.image('clé', (c, n) => {…}) pour une pancarte, un écran, un motif, un vêtement (la clé change si le contenu change ; 40 au plus) ; V.vive(rang 0 à 7, 'clé', (c, n) => {…}) sur un carré de 320, redessiné à chaque image, pour ce qui change sans cesse, comme un visage qui parle (rang = une place fixe par personnage). Laisse transparent ce qui doit garder la couleur de la forme.
- V.plus, V.moins, V.fois, V.vers(a, b, p), V.unit, V.croix, V.long : calculs sur les points
Exemple d'un personnage : tête = p.anneaux ou p.boule avec un visage V.vive posé devant ; cheveux, oreilles et nez en volumes ; torse en p.anneaux ; bras en p.tube avec coude ; mains = une paume (p.boule) et cinq p.tube.`;

const COPIE = `CE QUI COMPTE, DANS L'ORDRE
1. Le premier regard : mis côte à côte, l'original et ta copie doivent sembler sortir du même film. Même point de vue, même cadrage, même lumière, mêmes couleurs, même trait, mêmes proportions des personnages, même densité de détails.
2. Le déroulé : à chaque instant, la copie montre la même chose que l'original. Même plan, même personnage, même objet, même geste, mêmes mots, au même moment. Tout ce qui passe à l'écran dans le déroulé doit exister dans ton code, même ce qu'on ne voit qu'une fois.
3. Le mouvement : caméra, gestes, regards, bouches, entrées et sorties, rythme. Rien n'est figé : ça respire, ça cligne, ça bouge un peu même à l'arrêt.
4. Les textes : lettres, contour, couleur, place, taille, façon d'entrer.
5. La richesse : remplis le cadre comme l'original. Un décor presque vide, des formes simplistes ou un personnage sans mains sont des échecs. Écris des fonctions réutilisables (objets, personnages, lieux) et soigne-les.
Regarde vraiment les images : relève les couleurs exactes, l'épaisseur du trait, la hauteur des yeux, la place de l'horizon, ce qui dépasse du cadre.

UN STYLE, PAS UNE SEULE VIDÉO
Ce code servira à raconter d'autres histoires : tout ce qui change d'une vidéo à l'autre (mots, lieux, personnages, gestes, objets, humeurs) vient des champs de S.s, avec plusieurs choix pour chacun et une valeur par défaut. S'il y a des personnages, leur couleur de peau se choisit aussi (claire, mate, brune, noire), avec les cheveux qui vont avec. Une valeur inconnue ne doit jamais faire planter. Dans le code, aucun mot, nom, logo ni marque de la vidéo d'origine : ils ne sont que dans TEMOIN. N'imite pas un vrai personnage connu ni une vraie personne : garde la façon de dessiner, pas l'identité.`;

const FORME = `RÉPONDS DANS CETTE FORME EXACTE, sans \`\`\` ni commentaire autour :
=== CODE
(le JavaScript, 90 000 caractères au plus)
=== TEMOIN
(la vidéo d'origine racontée avec tes champs, pour la comparer sur cet ordinateur : un tableau JSON [{"a": seconde où la scène commence, "duree": secondes, "dit": "ce qui est dit, s'il y a une voix ou des sous-titres", "bruits": [{"a": seconde dans la scène, "son": "…"}], …tes champs}], dans l'ordre, ${SCENES_MAX} scènes au plus, une par plan, calé sur le déroulé et sur les changements de plan)
=== EXEMPLE
(le même style avec une toute autre petite histoire que tu inventes, 3 à 5 scènes, 12 à 20 secondes, même forme, sans "a")
=== CHAMPS
(tes champs, pour que la personne les change à la main : un tableau JSON [{"nom": "lieu", "titre": "Le lieu", "choix": {"bureau": "Un bureau"}}, {"nom": "ecran", "titre": "Texte du téléphone"}], "choix" seulement si c'est une liste fermée, 14 au plus)
=== GUIDE
(pour l'IA qui écrira les prochaines vidéos dans ce style : comment ça se raconte, puis chaque champ, ses valeurs possibles et quand s'en servir. 3 500 caractères au plus. Elle ne verra que ce texte.)`;

const virgule = (x, n) => Number(x).toFixed(n).replace('.', ',');
const contexte = d => `${txt(d.mesures, 2500) ? `Mesures de l'app sur la vidéo : ${txt(d.mesures, 2500)}\n` : ''}${txt(d.aime, 600) ? `Ce que le créateur en dit : « ${txt(d.aime, 600)} »\n` : ''}${txt(d.vu, 1500) ? `Ce qu'un premier regard a relevé : ${txt(d.vu, 1500)}\n` : ''}${d.coupes?.length ? `Changements de plan repérés par l'app, en secondes : ${d.coupes.slice(0, 60).map(t => virgule(t, 1)).join(' ; ')}.\n` : ''}${d.paroles?.length ? `Ce que dit la voix, écouté automatiquement (un mot peut être faux, les sous-titres à l'image ont raison) :\n${d.paroles.map(x => `${virgule(x.a, 1)} à ${virgule(x.b, 1)} s : ${txt(x.texte, 200)}`).join('\n').slice(0, 3500)}\n` : ''}`;

export const CONSIGNES_DESSIN = {
  /// La première fois : il regarde, puis écrit tout
  dessin: d => `Un créateur aime le style d'une vidéo animée. Tu vas le recréer en code, pour qu'il puisse faire ses propres vidéos dans ce style.

Images jointes : d'abord ${d.grandes ?? 6} grandes images de la vidéo (le temps est écrit dessus), puis une planche qui montre le mouvement, image après image, sur deux courts passages, et enfin LE DÉROULÉ : ${d.plans ?? 24} vignettes numérotées, toute la vidéo plan par plan. Ton TEMOIN suit ce déroulé case par case, sans rien inventer et sans rien sauter.
${contexte(d)}Bruits possibles dans "bruits" : ${Object.entries(BRUITS).map(([k, v]) => `${k} (${v})`).join(', ')}.

${COPIE}

${OUTILS}

${FORME}`,
  /// Ensuite : l'original et sa copie côte à côte
  dessin_suite: d => `Tu recrées en code le style d'une vidéo animée. Voici ton travail, et ce qu'il donne vraiment.

${txt(d.erreur, 1500) ? `TON CODE NE MARCHE PAS ENCORE. ${txt(d.erreur, 1500)}\nCorrige d'abord ça.` : `Images jointes : à gauche l'ORIGINAL, à droite TA COPIE, au même instant (le temps est écrit dessus).${d.mouvement ? ` Après les ${d.grandes ?? 6} paires vient le mouvement : en haut l'original, en bas ta copie. Puis LE DÉROULÉ, plan par plan, sur plusieurs planches : l'original, et juste en dessous ta copie, avec le même numéro. La dernière image montre ton EXEMPLE : une autre histoire, avec le même code.` : ''}`}
${contexte(d)}${txt(d.remarque, 600) ? `LE CRÉATEUR A REGARDÉ TA COPIE ET DEMANDE : « ${txt(d.remarque, 600)} »\nC'est ta première priorité : corrige ça d'abord, en regardant l'original.\n` : ''}
Le nom et le logo de l'original sont remplacés exprès par ceux du créateur (ici « Ta marque ») : ce n'est pas un écart.
Sois sévère. Pour chaque paire, cherche ce qui trahit la copie au premier coup d'œil : cadrage, échelle, perspective, lumière, couleurs, trait, proportions, visages, mains, objets qui flottent ou se traversent, zones vides, textes mal placés. Corrige les écarts les plus visibles d'abord, tous ceux que tu peux, en gardant ce qui est déjà juste.
Passe ensuite LE DÉROULÉ case par case : si la copie ne montre pas le même plan, le même personnage, le même objet ou les mêmes mots que l'original au-dessus, c'est une faute grave. Ajoute au code ce qui lui manque et corrige TEMOIN, temps compris.
Regarde enfin ton EXEMPLE, sans original pour t'aider : c'est à ça que le style servira vraiment. Cheveux ou vêtements qui passent à travers la peau, objet caché ou mal tenu, texte coupé, personnage mal tourné, scène vide, autre format mal rempli : corrige-les aussi, pour tous les choix possibles et pas seulement ceux que tu vois.

${COPIE}

${OUTILS}

TON CODE ACTUEL
${String(d.code ?? '').slice(0, 120000)}

TON TÉMOIN ACTUEL
${JSON.stringify(d.temoin ?? []).slice(0, 24000)}

RÉPONDS DANS CETTE FORME EXACTE, sans \`\`\` ni commentaire autour :
=== NOTE
(un seul nombre de 0 à 10 : à quel point la copie montrée ressemble à l'original, avant tes corrections. 10 = on les confond)
=== RESTE
(ce qui différera encore après tes corrections, en une ou deux phrases simples pour le créateur, sans mot technique et sans parler de toi ni de ton travail. Vide s'il ne reste rien)
=== CORRECTIONS
(autant de blocs que nécessaire. Chaque bloc remplace un passage du code ; le passage cherché est recopié exactement et n'existe qu'une seule fois)
<<<<<<<
passage exact du code actuel
=======
nouveau passage
>>>>>>>
=== TEMOIN
(seulement s'il change : le tableau JSON complet)
=== CHAMPS
(seulement s'ils changent : le tableau JSON complet)
=== GUIDE
(seulement s'il change : le texte complet)
Si presque tout est à refaire, remplace === CORRECTIONS par === CODE avec le code entier.`,
  /// À la fin : ce qui est repris, ce qui ne l'est pas. Le créateur lit ça pour juger la copie
  dessin_bilan: d => `Un logiciel a recopié le style d'une vidéo animée. Images jointes : à gauche l'ORIGINAL, à droite LA COPIE, au même instant ; puis une planche montre le mouvement, et les dernières le déroulé plan par plan, l'original au-dessus de la copie.
Le créateur va lire ton bilan pour savoir s'il peut se servir de cette copie. Sois précis et sévère : une ressemblance de loin n'est pas "pareil". Le nom et le logo de l'original sont remplacés exprès par « Ta marque » : n'en parle pas.
${contexte(d)}
"lignes" : de 7 à 11, le plus frappant d'abord, chacune sur une seule chose : "quoi" = son nom en un ou deux mots simples (Point de vue, Dessin, Personnages, Mains, Décor, Couleurs, Lumière, Textes, Mouvement…) ; "vu" = ce qu'il y a dans l'original, concret, 70 caractères au plus ; "fait" = ce que fait la copie, 70 caractères au plus ; "note" = "pareil", "proche" ou "absent".
"ressemblance" = de 0 à 10 : 10, on les confond ; 7, on reconnaît le style du premier coup d'œil ; 4, seulement l'idée.
"reste" = ce que la copie ne reprend pas, en une ou deux phrases simples, ou "".
"phrase" = ce qu'on voit dans ce style, en une phrase simple, 110 caractères au plus. "ideal" = pour quelles vidéos, 40 caractères au plus. Le style, pas le sujet.
Des mots de tous les jours, sans mot technique, en français.
Réponds uniquement par un objet JSON, sans rien autour : {"lignes":[{"quoi":"","vu":"","fait":"","note":""}],"ressemblance":0,"reste":"","phrase":"","ideal":""}`,
};

// ---- lire ses réponses
const parties = t => { const o = {}, l = String(t ?? '').replace(/\r/g, '').split(/^===[ \t]*([A-ZÉ]+)[ \t]*$/m); for (let i = 1; i < l.length; i += 2) o[l[i].replace('É', 'E')] = l[i + 1].replace(/^\s*```[a-z]*\n/, '').replace(/\n```\s*$/, '').trim(); return o; };
const json = t => { if (!t) return null; const a = t.indexOf('['), b = t.lastIndexOf(']'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch { try { return JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1').replace(/\/\/[^\n"]*$/gm, '')); } catch { return null; } } };
/// Applique ses corrections. Un passage introuvable est compté : on le lui dira
export function corriger(code, t) {
  const blocs = [...String(t ?? '').matchAll(/^<{5,}[^\n]*\n([\s\S]*?)\n?^={5,}[^\n]*\n([\s\S]*?)\n?^>{5,}[^\n]*$/gm)], perdus = []; let n = 0;
  for (const [, avant, apres] of blocs) { let a = avant, i = code.indexOf(a); if (i < 0) { a = avant.trim(); i = a ? code.indexOf(a) : -1; } if (i < 0 || !a) { perdus.push(avant.trim().slice(0, 160)); continue; } code = code.slice(0, i) + apres + code.slice(i + a.length); n++; }
  return { code, n, perdus };
}
export function lireDessin(texte, avant) {
  const o = parties(texte), n = parseFloat((o.NOTE ?? '').replace(',', '.')); let code = o.CODE || '', perdus = [], faites = 0; if (!code && avant) ({ code, perdus, n: faites } = corriger(avant.code, o.CORRECTIONS)); if (!code) return null;
  return { code: code.slice(0, 120000), temoin: json(o.TEMOIN) ?? avant?.temoin ?? null, exemple: json(o.EXEMPLE) ?? avant?.exemple ?? null, champs: json(o.CHAMPS) ?? avant?.champs ?? [], guide: txt(o.GUIDE, 4000) || avant?.guide || '', note: Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : null, reste: txt(o.RESTE, 300).replace(/^\(?(rien|vide)\)?\.?$/i, ''), perdus, faites, entier: !!o.CODE };
}

export function lireBilan(t) { const a = String(t ?? '').indexOf('{'), b = String(t ?? '').lastIndexOf('}'); let d; try { d = JSON.parse(t.slice(a, b + 1)); } catch { return null; } const n = parseFloat(d?.ressemblance); return { vus: (Array.isArray(d?.lignes) ? d.lignes : []).map(x => ({ reglage: 'autre', quoi: txt(x?.quoi, 24), vu: txt(x?.vu, 90), fait: txt(x?.fait, 90), note: ['pareil', 'proche', 'absent'].includes(x?.note) ? x.note : 'proche' })).filter(x => x.vu && x.quoi).slice(0, 12), note: Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : null, manque: txt(d?.reste, 260), phrase: txt(d?.phrase, 130), ideal: txt(d?.ideal, 60) }; }
