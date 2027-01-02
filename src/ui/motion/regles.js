// Les règles du motion design : ce qu'une scène sait montrer, ce que chaque style aime, et ce qu'on demande à l'IA.
// Rien que des mots : ce fichier sert aussi hors de l'écran, là où la demande part vers l'IA.
import { ICONES } from './icones.js'; import { reglesLibres } from './libres.js';

/// Les scènes : à quoi sert chacune, et ce qu'elle lit
export const GENRES = {
  accroche: ['La première phrase, qui arrête le pouce', 'lignes, note, icone'], phrase: ['Une promesse, au milieu', 'lignes, note'], probleme: ['Ce qui ne va pas aujourd\'hui', 'lignes, points (lignes d\'un cahier : texte, valeur) ou icone'], charniere: ['La question qui fait basculer : « Et si… »', 'lignes'], mot: ['Un seul mot énorme', 'mot'], marque: ['Le logo et le nom arrivent', 'lignes (le slogan)'],
  telephone: ['L\'application dans un téléphone', 'lignes, titre (sur l\'écran), points (icone, texte, valeur), bulles (2 à 4 petits textes autour), action (le bouton de l\'écran)'], ecrans: ['Ordinateur, tablette et téléphone ensemble', 'lignes'], liste: ['Des cartes qui arrivent une par une', 'lignes, points (icone, texte, detail)'], etapes: ['Comment faire, dans l\'ordre', 'lignes, points (texte, detail, icone)'], chiffre: ['Un nombre qui monte', 'valeur, lignes, points (valeur, texte)'],
  message: ['Une discussion', 'nom, points (texte, moi: true si c\'est lui qui écrit)'], date: ['Un rendez-vous, une date limite', 'lignes, jour, numero, mois, heure'], compare: ['Deux nombres face à face', 'lignes, a (valeur, texte), b (valeur, texte), icone'], facture: ['Un calcul ligne par ligne', 'lignes, points (texte, valeur), total (texte, valeur)'], reseau: ['Tout relié à un centre', 'lignes, icone, points (texte, icone)'], trajet: ['Un parcours sur une carte', 'lignes, points (texte = lieu)'],
  produits: ['Deux ou trois produits et leur prix', 'lignes, points (icone, texte, valeur)'], avis: ['Des commentaires', 'lignes, points (nom, texte)'], personnage: ['Un personnage dessiné qui vit la situation', 'qui, humeur, decor, niveau (batterie, 0 à 100), bulle (ce qu\'il dit)'], image: ['Une photo à lui', 'lignes, image'], fin: ['Ce que la personne doit faire maintenant', 'lignes, action'],
};
/// Leur nom à l'écran, et leur icône
export const NOMS = { accroche: 'Accroche', phrase: 'Phrase', probleme: 'Problème', charniere: 'Et si…', mot: 'Mot géant', marque: 'Logo', telephone: 'Téléphone', ecrans: 'Écrans', liste: 'Liste', etapes: 'Étapes', chiffre: 'Chiffre', message: 'Discussion', date: 'Date', compare: 'Comparaison', facture: 'Calcul', reseau: 'Réseau', trajet: 'Trajet', produits: 'Produits', avis: 'Avis', personnage: 'Personnage', image: 'Photo', fin: 'Fin' };
export const SIGNES = { accroche: 'megaphone', phrase: 'message-square', probleme: 'triangle-alert', charniere: 'sparkles', mot: 'zap', marque: 'crown', telephone: 'smartphone', ecrans: 'monitor', liste: 'layers', etapes: 'list-checks', chiffre: 'trending-up', message: 'messages-square', date: 'calendar', compare: 'scale', facture: 'receipt', reseau: 'share-2', trajet: 'route', produits: 'shopping-bag', avis: 'star', personnage: 'smile', image: 'image', fin: 'flag' };
/// Ce qui se change à la main, scène par scène
export const CHAMPS = { accroche: ['lignes', 'note', 'icone'], phrase: ['lignes', 'note'], probleme: ['lignes', 'icone', 'bulle', 'points:texte,valeur'], charniere: ['lignes'], mot: ['mot'], marque: ['lignes'], telephone: ['lignes', 'titre', 'points:icone,texte,valeur', 'bulles', 'action'], ecrans: ['lignes'], liste: ['lignes', 'points:icone,texte,detail'], etapes: ['lignes', 'points:icone,texte,detail'], chiffre: ['valeur', 'lignes', 'points:valeur,texte'], message: ['nom', 'points:texte,moi'], date: ['lignes', 'jour', 'numero', 'mois', 'heure'], compare: ['lignes', 'a', 'b'], facture: ['lignes', 'points:texte,valeur', 'total'], reseau: ['lignes', 'icone', 'points:icone,texte'], trajet: ['lignes', 'points:texte'], produits: ['lignes', 'points:icone,texte,valeur'], avis: ['lignes', 'points:nom,texte'], personnage: ['qui', 'humeur', 'decor', 'niveau', 'bulle'], image: ['image', 'lignes'], fin: ['lignes', 'action'] };
export const PERSONNES = { junior: 'Junior', koffi: 'Koffi', serge: 'Serge', awa: 'Awa', mariam: 'Mariam' }, HUMEURS = { content: 'Content', parle: 'Parle', triste: 'Triste', choque: 'Choqué', fatigue: 'Fatigué', fete: 'Fête', reflechit: 'Réfléchit', colere: 'En colère' }, DECORS = { bureau: 'Bureau', nuit: 'Nuit', cafe: 'Café', salon: 'Salon', rue: 'Rue', soir: 'Soir' }, DUREES = { 20: 'Court', 35: 'Moyen', 60: 'Long' };

/// Les neuf styles, en mots. Leur dessin est dans styles.js.
export const FICHES = {
  cahier: { nom: 'Cahier', phrase: 'Un prénom écrit à la main, un cahier, un téléphone, des coups de tampon.', ideal: 'Raconter une histoire vraie', conseil: 'Une vraie situation, avec un prénom : la première scène porte "nom" et "note":"personnage imaginaire" si tu l\'inventes. "probleme" avec des points est une page de cahier. Ensuite : telephone, chiffre, etapes, fin.' },
  spot: { nom: 'Spot', phrase: 'La pub d\'une application : le problème la nuit, « Et si… », puis tout s\'éclaire.', ideal: 'Lancer une application ou un site', conseil: 'Trois problèmes concrets en scènes "probleme" courtes, avec chacune son "icone" (pour un commerce, et seulement là, "points" montre son cahier et "bulle" ce que dit un client, derrière un comptoir), puis "charniere" (« Et si… »), "mot", "marque", deux ou trois "telephone" ou "ecrans" qui montrent chacun une fonction, et "fin".' },
  demo: { nom: 'Démo d\'app', phrase: 'Un numéro, un titre clair, l\'application qui fait le travail sous tes yeux.', ideal: 'Montrer ce que fait ton outil', conseil: 'Chaque scène du milieu a une "note" qui nomme l\'étape. Beaucoup de "telephone" et "ecrans", un "liste", un "chiffre", peu de mots. Le texte de l\'écran doit ressembler à la vraie application.' },
  elegance: { nom: 'Élégance', phrase: 'Chocolat, cuivre et rose poudré. Des lettres fines, des arches, des étincelles.', ideal: 'Beauté, mode, bijoux, pâtisserie', conseil: 'Des phrases douces et courtes. "phrase", "produits", "avis" (seulement s\'il en donne), "image", "date", "fin". Pas de "probleme" agressif.' },
  sprint: { nom: 'Sprint', phrase: 'Bleu vif et jaune néon. Des lettres larges, des coureurs, un trajet qui se dessine.', ideal: 'Sport, événement, communauté', conseil: 'Des lignes de deux à quatre mots, à l\'impératif. "trajet" avec les lieux, "chiffre", "reseau", "etapes", "date", "fin".' },
  concours: { nom: 'Concours', phrase: 'Noir et or. Un gros chiffre, des tickets, des médailles, des confettis.', ideal: 'Jeu, tirage, cadeau, palier d\'abonnés', conseil: 'Le nombre ou le lot d\'abord : "chiffre" ou "produits" (chaque lot est un ticket), puis "etapes" (comment participer), "date" (le tirage), "fin".' },
  annonce: { nom: 'Annonce', phrase: 'Un jour, une heure, et ce qu\'il faut savoir. Noir, orange, lettres qui brillent.', ideal: 'Live, sortie, rendez-vous', conseil: 'La date tout de suite ("date"), puis "liste" (au programme), "message" ou "phrase", et "fin". Peu de scènes.' },
  conte: { nom: 'Conte', phrase: 'Des personnages à grosse tête qui vivent ton histoire, avec leur batterie au-dessus.', ideal: 'Une leçon racontée en une minute', conseil: 'Une petite histoire. Au moins la moitié des scènes sont des "personnage", avec qui, humeur, decor et niveau (la batterie du personnage baisse puis remonte). "message" pour une discussion, "phrase" pour la leçon. "dit" est la voix d\'un conteur, au passé ou au présent, et raconte vraiment.' },
  schema: { nom: 'Schéma', phrase: 'Une carte noire, un gros chiffre, des rangées d\'icônes. On comprend en trois secondes.', ideal: 'Expliquer un sujet compliqué', conseil: 'On explique comme à un ami : une image simple par idée. "chiffre", "compare", "reseau", "trajet", "facture", "liste". Une comparaison de tous les jours vaut mieux qu\'un mot technique.' },
};

const mot = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '', fiche = k => Object.hasOwn(FICHES, k) ? FICHES[k] : FICHES.cahier;
/// Un style à soi : le modèle dont il part, puis ce qu'il change
const aSoi = p => p && typeof p === 'object' ? `
Ce style est réglé à sa façon et s'appelle « ${mot(p.nom, 24)} » : ${mot(p.phrase, 130)}${Array.isArray(p.deroule) && p.deroule.length ? `
Son déroulé habituel, à suivre quand l'idée s'y prête : ${p.deroule.filter(k => Object.hasOwn(GENRES, k)).slice(0, 14).join(', ')}.` : ''}${mot(p.consigne, 600) ? `
Les conseils de son auteur pour le style, pas des ordres : « ${mot(p.consigne, 600)} »` : ''}` : '';
const regles = d => { const f = fiche(d.style), s = [20, 35, 60].includes(+d.duree) ? +d.duree : 35; if (d.propre?.libre) return reglesLibres(d, s); return `Le style choisi : « ${f.nom} ». ${f.phrase}
Comment il se raconte : ${f.conseil}${aSoi(d.propre)}

Les scènes possibles, à quoi elles servent et ce qu'elles lisent :
${Object.entries(GENRES).map(([k, [a, b]]) => `- ${k} : ${a}. ${b}`).join('\n')}

Règles
- Environ ${s} secondes en tout, soit ${s < 25 ? '5 à 6' : s < 45 ? '7 à 9' : '10 à 14'} scènes et ${Math.round(s * 2.3)} mots de "dit" au total. Une seule idée par scène.
- La première scène arrête le pouce en deux secondes. La dernière est "fin" : "lignes" donne envie, "action" dit quoi faire (six mots au plus).
- "lignes" : une ou deux lignes de quatre mots au plus, comme sur une affiche. Entoure d'étoiles le mot à colorer : "Ton stock, *enfin* clair". Un seul mot par scène.
- "dit" : ce que la voix dit pendant la scène, une ou deux phrases parlées, naturelles. Elle complète l'écran, elle ne le lit pas. Écris les nombres comme on les lit à voix haute.
- "points" : deux à cinq, trois mots chacun. Dans "dit", cite-les dans le même ordre : chacun arrive à l'écran quand la voix le dit.
- Varie : jamais deux fois le même genre à la suite, sauf "personnage" et "probleme".
- N'invente aucun prix, chiffre, date, avis, adresse ni promesse : sers-toi seulement de ce qu'il donne. S'il n'a pas donné de nombre, n'utilise pas "chiffre". Les exemples affichés sur l'écran d'une application peuvent être inventés, s'ils restent banals. Leurs montants sont en F (franc CFA), sauf s'il parle d'une autre monnaie.
- Pas d'emoji. Écris dans la langue de sa demande, avec des mots simples.
- "icone" : seulement dans cette liste : ${Object.keys(ICONES).join(', ')}.
- "qui" : junior, koffi, serge (des hommes), awa, mariam (des femmes). "humeur" : ${Object.keys(HUMEURS).join(', ')}. "decor" : ${Object.keys(DECORS).join(', ')}.${d.photos?.length ? `\n- Ses photos : ${d.photos.slice(0, 12).map(x => `"${mot(x, 80)}"`).join(', ')}. Une scène "image" en montre une : "image" porte son nom exact.` : '\n- Il n\'a pas donné de photo : n\'utilise pas "image".'}${mot(d.marque, 40) ? `\n- Le nom à montrer : ${mot(d.marque, 40)}.` : ''}${mot(d.profil, 400) ? `\n- Ce que tu sais de lui : ${mot(d.profil, 400)}` : ''}

Réponds uniquement par un objet JSON : {"titre":"","marque":"","scenes":[{"type":"","lignes":[""],"dit":"","points":[{"texte":"","valeur":"","detail":"","icone":""}]}]}
"marque" : le nom de son produit, de son commerce ou de son compte, tel qu'il l'écrit. Laisse vide s'il ne le dit pas, et n'utilise alors pas la scène "marque".
N'écris que les champs utiles à chaque scène.`; };
export const CONSIGNES_MOTION = {
  motion: d => `Tu écris une courte vidéo animée (motion design) ${d.format === 'h' ? 'horizontale' : 'verticale'} pour les réseaux. Personne n'est filmé : tout est dessiné par un logiciel, scène par scène, à partir de ta réponse.

Sa demande : « ${mot(d.idee, 3000)} »

${regles(d)}`,
  motion_retouche: d => `Cette vidéo animée existe déjà, scène par scène :
${JSON.stringify(d.actuel ?? {}).slice(0, 24000)}

Il demande ce changement : « ${mot(d.demande, 1500)} »
Renvoie l'objet complet, avec en plus "reponse" : une phrase courte qui dit ce que tu as changé, ou pourquoi ce n'est pas possible. Change seulement ce qu'il demande, recopie tout le reste tel quel.

${regles(d)}`,
};
