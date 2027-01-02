// Un court scénario par style : c'est lui qui joue dans l'aperçu, et c'est un bon point de départ quand on travaille sans IA.
export const EXEMPLES = {
  cahier: { titre: 'L\'idée d\'Awa', style: 'cahier', scenes: [
    { type: 'accroche', nom: 'Awa', note: 'personnage imaginaire', lignes: ['Elle a une *idée*.'], dit: 'Awa a une idée d\'application.' },
    { type: 'probleme', points: [{ texte: 'Riz', valeur: '12 500' }, { texte: 'Taxi', valeur: '3 000' }, { texte: 'Crédit', valeur: '2 000' }, { texte: 'Loyer ???' }], lignes: ['Ça se perd.'], icone: 'wallet', dit: 'Riz, taxi, crédit : tout est dans un cahier. Et ça se perd.' },
    { type: 'telephone', lignes: ['Alors elle la *crée*.'], titre: 'Mes dépenses', points: [{ icone: 'utensils', texte: 'Repas', valeur: '12 500' }, { icone: 'car', texte: 'Transport', valeur: '3 000' }, { icone: 'phone', texte: 'Crédit', valeur: '2 000' }], action: 'Ajouter', dit: 'Alors, avec l\'IA, elle crée la sienne.' },
    { type: 'chiffre', valeur: '27', lignes: ['leçons', 'en français'], points: [{ valeur: '3', texte: 'modules' }, { valeur: '4,9/5', texte: 'note' }, { valeur: '0', texte: 'code au départ' }], dit: 'Vingt-sept leçons en français, et rien à savoir au départ.' },
    { type: 'etapes', points: [{ texte: 'Comprendre', icone: 'lightbulb' }, { texte: 'Créer', icone: 'hammer' }, { texte: 'Mettre en ligne', icone: 'rocket' }], dit: 'Tu vas comprendre, créer, puis mettre en ligne.' },
    { type: 'fin', lignes: ['Et *toi* ?'], action: 'Lien en bio', dit: 'Et toi, tu commences quand ?' } ] },
  spot: { titre: 'La pub de ton application', style: 'spot', scenes: [
    { type: 'probleme', lignes: ['Votre stock', 'dans un *cahier* ?'], points: [{ texte: 'Riz 5 kg', valeur: '12' }, { texte: 'Huile', valeur: '4 ?' }, { texte: 'Sucre', valeur: '…' }] },
    { type: 'probleme', qui: 'lui', lignes: ['Des *ruptures*', 'sans prévenir ?'], icone: 'triangle-alert', titre: 'Rupture de stock', bulle: 'Il n\'y a plus d\'huile ?' },
    { type: 'charniere', lignes: ['Et si tout', 'devenait…'] },
    { type: 'mot', mot: 'Simple.' },
    { type: 'marque', lignes: ['La gestion de ta boutique, dans ta poche.'] },
    { type: 'telephone', lignes: ['Le stock,', '*toujours à jour*.'], titre: 'Stock', points: [{ icone: 'package', texte: 'Riz 5 kg', valeur: '24' }, { icone: 'droplet', texte: 'Huile 1 L', valeur: '4' }, { icone: 'cup-soda', texte: 'Eau 1,5 L', valeur: '58' }, { icone: 'cookie', texte: 'Sucre', valeur: '31' }], bulles: ['Alerte avant la rupture', 'Vente : 2 × riz'], action: 'Encaisser' },
    { type: 'ecrans', lignes: ['Sur tous', '*vos écrans*.'] },
    { type: 'fin', lignes: ['Gérez.', 'Vendez.', '*Développez.*'], action: 'Créez votre compte gratuit.' } ] },
  demo: { titre: 'Ta démo en 30 secondes', style: 'demo', scenes: [
    { type: 'probleme', lignes: ['Vous gérez encore votre boutique dans un cahier ?'], points: [{ texte: 'Riz 5 kg', valeur: '3 500' }, { texte: 'Aïcha doit', valeur: '8 500 ?' }, { texte: 'Huile × 2', valeur: '3 000' }, { texte: 'Total', valeur: '…' }], dit: 'Vous gérez encore votre boutique dans un cahier ?' },
    { type: 'marque', lignes: ['La caisse de votre boutique, dans votre téléphone.'], dit: 'Voici votre nouvelle caisse.' },
    { type: 'telephone', note: 'Encaisser', lignes: ['Encaissez en quelques touches.'], titre: 'Caisse', points: [{ icone: 'package', texte: 'Riz parfumé', valeur: '2 900' }, { icone: 'droplet', texte: 'Huile', valeur: '1 500' }, { icone: 'cup-soda', texte: 'Eau', valeur: '400' }], bulles: ['Espèces', 'Par téléphone'], action: 'Valider la vente', dit: 'Encaissez en quelques touches, en espèces ou en téléphone.' },
    { type: 'liste', note: 'Suivre le stock', lignes: ['Le stock se met à jour tout seul.'], points: [{ icone: 'package', texte: 'Riz parfumé 5 kg', valeur: '24' }, { icone: 'droplet', texte: 'Huile végétale', valeur: '3' }, { icone: 'cup-soda', texte: 'Eau minérale', valeur: '58' }, { icone: 'coffee', texte: 'Lait en poudre', valeur: '12' }], dit: 'Votre stock se met à jour tout seul, article par article.' },
    { type: 'facture', note: 'Votre vrai bénéfice', lignes: ['Vos dépenses déduites.'], points: [{ texte: 'Ventes du jour', valeur: '+ 412 800 F' }, { texte: 'Articles vendus', valeur: '− 251 000 F' }, { texte: 'Dépenses', valeur: '− 36 800 F' }], total: { texte: 'Bénéfice net', valeur: '125 000 F' }, dit: 'Et le soir, vous voyez votre vrai bénéfice.' },
    { type: 'fin', lignes: ['Créez votre caisse *gratuite*.'], action: 'Je commence', dit: 'Créez votre caisse gratuite.' } ] },
  elegance: { titre: 'Une offre en beauté', style: 'elegance', scenes: [
    { type: 'chiffre', valeur: '−30 %', lignes: ['sur toute', 'la *boutique* !'] },
    { type: 'date', lignes: ['Jusqu\'au', '*16 décembre*'], mois: 'Décembre', numero: '16', jour: 'mercredi' },
    { type: 'charniere', lignes: ['Et pour commander,', 'c\'est…'] },
    { type: 'mot', mot: 'Simple.' },
    { type: 'marque', lignes: ['la douceur d\'abord', 'La boutique officielle'] },
    { type: 'produits', lignes: ['Choisissez', 'vos *soins*…'], points: [{ icone: 'droplets', texte: 'Huile', valeur: '35 000 F' }, { icone: 'flower', texte: 'Crème', valeur: '105 000 F' }, { icone: 'gem', texte: 'Coffret', valeur: '140 000 F' }] },
    { type: 'trajet', lignes: ['Livrée en *24 h*,', 'et *partout* ailleurs.'], points: [{ texte: 'Abidjan' }, { texte: 'Paris' }, { texte: 'Montréal' }, { texte: 'Dakar' }] },
    { type: 'fin', lignes: ['Profitez-en', '*vite !*'], action: '−30 % sur toute la boutique.' } ] },
  sprint: { titre: 'On court ensemble', style: 'sprint', scenes: [
    { type: 'accroche', note: 'Ce samedi', lignes: ['On court *ensemble* ?'], dit: 'Ce samedi, on court ensemble ?' },
    { type: 'probleme', note: 'Le problème', lignes: ['Courir *seul*, c\'est long.'], dit: 'Parce que courir seul, c\'est long.' },
    { type: 'reseau', lignes: ['Ils sont *près de toi*.'], points: [{ texte: 'Awa' }, { texte: 'Moussa' }, { texte: 'Inès' }, { texte: 'Karim' }, { texte: 'Léa' }, { texte: 'Yao' }], dit: 'Il y a déjà des coureurs près de toi.' },
    { type: 'etapes', lignes: ['Trois *infos*'], points: [{ texte: 'Point de départ', icone: 'map-pin' }, { texte: 'Point d\'arrivée', icone: 'flag' }, { texte: 'L\'heure', detail: '07:00', icone: 'alarm-clock' }], dit: 'Tu mets le départ, l\'arrivée et l\'heure.' },
    { type: 'date', jour: 'Samedi', heure: '07:00', titre: 'La sortie du samedi', dit: 'Ta sortie est en ligne.' },
    { type: 'mot', mot: 'ensemble.', dit: 'Et vous courez ensemble.' },
    { type: 'chiffre', valeur: '0 F', lignes: ['Juste pour le *fun*'], dit: 'Zéro franc, juste pour le fun.' },
    { type: 'fin', lignes: ['On se voit *samedi*.'], action: 'Je m\'inscris', dit: 'On se voit samedi !' } ] },
  concours: { titre: 'Le grand concours', style: 'concours', scenes: [
    { type: 'accroche', lignes: ['*3 places* à gagner !'], dit: 'J\'ai trois places à vous faire gagner.' },
    { type: 'produits', lignes: ['Les *lots*'], points: [{ texte: 'CONCERT', valeur: '15 000 F' }, { texte: 'CONCERT', valeur: '15 000 F' }, { texte: 'CONCERT', valeur: '15 000 F' }], dit: 'Trois tickets de concert, à quinze mille francs chacun.' },
    { type: 'etapes', lignes: ['Comment *jouer* ?'], points: [{ texte: 'Abonne-toi', icone: 'user-plus' }, { texte: 'Aime la vidéo', icone: 'heart' }, { texte: 'Écris un commentaire', icone: 'message-circle' }], dit: 'Abonne-toi, aime la vidéo, et écris un commentaire.' },
    { type: 'chiffre', valeur: '100 000', lignes: ['abonnés'], points: [{ texte: 'CONCERT' }, { texte: 'CONCERT' }, { texte: 'CONCERT' }], dit: 'Tirage au sort à cent mille abonnés.' },
    { type: 'avis', lignes: ['Les *gagnants*'], points: [{ nom: 'Fatou', texte: 'Je viens avec ma sœur !' }, { nom: 'Ismaël', texte: 'Le 26 décembre, c\'est bon.' }, { nom: 'Grâce', texte: 'Ok, allons-y' }], dit: 'Les gagnants sont choisis dans les commentaires.' },
    { type: 'fin', lignes: ['À *toi* de jouer'], action: 'Écris-moi', dit: 'À toi de jouer !' } ] },
  annonce: { titre: 'Ton prochain live', style: 'annonce', scenes: [
    { type: 'accroche', icone: 'sparkles', lignes: ['L\'IA peut faire', '*tes vidéos ?*'], dit: 'Est-ce que l\'IA peut faire tes vidéos ?' },
    { type: 'phrase', lignes: ['On va créer'], points: [{ texte: 'Motion design', icone: 'sparkles' }, { texte: 'Des vidéos', icone: 'video' }, { texte: 'Des personnages', icone: 'users' }], dit: 'On va créer du motion design, des vidéos et des personnages.' },
    { type: 'date', jour: 'Vendredi', note: 'EN LIVE', heure: '20h30', dit: 'Ça se passe vendredi, en live, à vingt heures trente.' },
    { type: 'liste', lignes: ['Les prérequis'], points: [{ texte: 'Viens au live', icone: 'radio' }, { texte: 'Inscris-toi', icone: 'user-plus' }, { texte: 'Ton ordinateur', icone: 'laptop' }], dit: 'Viens au live, inscris-toi, et garde ton ordinateur à côté.' },
    { type: 'fin', lignes: ['On va *suivre* ça !'], action: 'Vendredi · 20h30', dit: 'On va suivre ça !' } ] },
  conte: { titre: 'Et si ta batterie se voyait ?', style: 'conte', scenes: [
    { type: 'personnage', qui: 'koffi', humeur: 'fatigue', decor: 'bureau', niveau: 8, dit: 'Et si la fatigue se voyait ?' },
    { type: 'personnage', qui: 'mariam', humeur: 'choque', decor: 'cafe', niveau: 52, dit: 'Après un bug, tu perds quarante pour cent.' },
    { type: 'personnage', qui: 'awa', humeur: 'triste', decor: 'nuit', niveau: 1, dit: 'Awa disait toujours : ça va. Elle était à un pour cent.' },
    { type: 'message', nom: 'Awa', decor: 'soir', points: [{ texte: 'Tu es à combien, vraiment ?', moi: true }, { texte: '1 %…' }, { texte: 'J\'arrive.', moi: true }], dit: 'Alors le stagiaire a juste posé la question.' },
    { type: 'personnage', qui: 'junior', humeur: 'fete', decor: 'bureau', niveau: 78, dit: 'Et la batterie est remontée.' },
    { type: 'chiffre', valeur: '? %', lignes: ['Et toi, tu es', 'à *combien* ?'], dit: '' } ] },
  schema: { titre: 'Comprendre en 20 secondes', style: 'schema', scenes: [
    { type: 'accroche', icone: 'wifi', lignes: ['Pourquoi ta connexion est *lente* ?'], dit: 'Pourquoi ta connexion est lente le soir ?' },
    { type: 'chiffre', valeur: '32', titre: 'foyers', icone: 'house', lignes: ['Une seule fibre', 'pour *tout ce monde*'], dit: 'Une seule fibre est partagée entre trente-deux foyers.' },
    { type: 'compare', lignes: ['Moins de monde =', '*plus rapide*'], icone: 'house', a: { valeur: '32', texte: 'foyers', detail: 'Plus de débit par foyer' }, b: { valeur: '64', texte: 'foyers', detail: '2 × plus de monde' }, dit: 'Moins de monde sur la même fibre, et tout va plus vite.' },
    { type: 'etapes', lignes: ['Le chemin d\'une *vidéo*'], points: [{ texte: 'Le serveur', icone: 'server' }, { texte: 'La fibre', icone: 'cable' }, { texte: 'Ta box', icone: 'router' }, { texte: 'Ton téléphone', icone: 'smartphone' }], dit: 'Le serveur, la fibre, ta box, puis ton téléphone.' },
    { type: 'fin', lignes: ['Tu as *compris* ?'], action: 'Enregistre la vidéo', dit: 'Enregistre, tu en auras besoin.' } ] },
};

/// Une scène de chaque genre, déjà remplie : ce qu'on ajoute à la main n'arrive jamais vide
export const MODELES = {
  accroche: { lignes: ['Tu perds du temps', 'chaque *jour* ?'] }, phrase: { lignes: ['Une idée simple,', 'dite *clairement*.'] }, probleme: { lignes: ['Rien ne colle.'], icone: 'triangle-alert' }, charniere: { lignes: ['Et si tout devenait', '*simple* ?'] }, mot: { mot: 'Simple' }, marque: { lignes: ['Ton slogan ici.'] },
  telephone: { lignes: ['Tout dans ton *téléphone*'], titre: 'Accueil', points: [{ icone: 'calendar', texte: 'Aujourd\'hui', valeur: '3' }, { icone: 'users', texte: 'Clients', valeur: '12' }, { icone: 'bell', texte: 'Rappels', valeur: '2' }], action: 'Ajouter' }, ecrans: { lignes: ['Sur tous tes *écrans*'] },
  liste: { lignes: ['Ce que tu *gagnes*'], points: [{ icone: 'clock', texte: 'Du temps' }, { icone: 'shield-check', texte: 'La paix' }, { icone: 'smile', texte: 'Le sourire' }] }, etapes: { lignes: ['En *trois* étapes'], points: [{ texte: 'Tu choisis', icone: 'pointer' }, { texte: 'Tu confirmes', icone: 'circle-check' }, { texte: 'Tu profites', icone: 'party-popper' }] },
  chiffre: { valeur: '100', lignes: ['Ton grand chiffre'] }, message: { nom: 'Awa', points: [{ texte: 'Bonjour, c\'est encore ouvert ?' }, { texte: 'Oui, viens quand tu veux !', moi: true }] }, date: { lignes: ['On se *retrouve*'], jour: 'Samedi', numero: '15', mois: 'Mars', heure: '20 h' },
  compare: { lignes: ['Avant, *après*'], a: { valeur: '3 h', texte: 'Avant' }, b: { valeur: '10 min', texte: 'Après' } }, facture: { lignes: ['Le *calcul*'], points: [{ texte: 'Premier', valeur: '10' }, { texte: 'Deuxième', valeur: '20' }], total: { texte: 'Total', valeur: '30' } },
  reseau: { lignes: ['Tout est *relié*'], icone: 'smartphone', points: [{ texte: 'Ventes', icone: 'shopping-cart' }, { texte: 'Stock', icone: 'package' }, { texte: 'Clients', icone: 'users' }, { texte: 'Argent', icone: 'wallet' }] }, trajet: { lignes: ['Ton *parcours*'], points: [{ texte: 'Départ' }, { texte: 'Étape' }, { texte: 'Arrivée' }] },
  produits: { lignes: ['Nos *favoris*'], points: [{ icone: 'shirt', texte: 'Premier', valeur: '1' }, { icone: 'watch', texte: 'Deuxième', valeur: '2' }] }, avis: { lignes: ['Ils en *parlent*'], points: [{ nom: 'Prénom', texte: 'Écris ici un vrai avis.' }] }, personnage: { qui: 'junior', humeur: 'parle', decor: 'bureau', bulle: 'J\'ai une idée !' }, image: { lignes: ['Ta *photo* ici'] }, fin: { lignes: ['On *commence* ?'], action: 'Écris-moi' },
};
