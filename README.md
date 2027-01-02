# Aqui Studio

Filme ton écran et ton visage. L'aigle mange tes silences. Ton IA fait le montage.

Windows, Mac et Linux (en essai). Gratuit, sans filigrane. Un compte Google n'est demandé que pour partager. Tes vidéos restent sur ton ordinateur.

## Ce que fait la version 0.3

- Enregistre l'écran, le visage et la voix, avec pause. Chaque seconde part sur le disque : une coupure de courant ne fait pas perdre la prise.
- Importe une vidéo de téléphone ou de caméra.
- Coupe les silences, sans IA.
- Dicte au lieu d'écrire : un micro sur chaque champ de texte. Ta voix reste sur l'ordinateur.
- Écrit ce que tu dis avec Whisper, sur ton ordinateur (300 Mo à télécharger une fois).
- **Six styles** avec leurs effets sonores : Mots-clés, Éditorial, Podcast, Annonce, Cinétique, Karaoké.
- **Ton propre style** : à partir d'un lien, d'une vidéo ou d'une phrase. Il se règle, se garde et se partage en un fichier. Après une copie, sa fiche met l'original à côté : chaque son à écouter dans les deux versions, chaque réglage, et ce qui n'est pas repris. Ce relevé reste sur ton ordinateur.
- **Motion design** : une vidéo animée, sans te filmer. Tu racontes ton idée, ton IA écrit les scènes, tu changes tout à la main. Neuf styles, 22 sortes de scènes, ta voix phrase par phrase, une musique et des effets sonores composés par l'app. Tu peux aussi montrer une vidéo animée que tu aimes : l'app en refait le style, les sons et l'ambiance de la musique. L'IA est la tienne (Claude, ChatGPT ou Gemini) ou celle d'Aqui Studio.
- **Importer tes styles** : si ton Claude, ton ChatGPT ou ton Gemini sait déjà monter à ta façon, coche-le. L'app reprend les styles rangés sur ton ordinateur, avec tes propres vidéos pour les montrer. Seule une IA à toi lit tes règles et de petites images.
- **La communauté** : chacun garde son style pour lui ou le montre à tous, avec un extrait d'une de ses vidéos et son accord. Rien n'est public avant validation, et l'auteur peut tout retirer.
- **Mise à jour en un bouton** : l'app prend seule les quelques fichiers changés, puis redémarre d'un clic.
- Monte avec l'IA : phrases ratées, textes, plans, sons, miniature, légendes. Tu la regardes faire dans l'éditeur, en direct. Ensuite, tu lui dis ce que tu veux changer.
- Tout se corrige à la main : mots, images, plans, sons, avec annuler et refaire.
- Exporte en MP4, vertical ou horizontal.

## Installer

- **Windows :** https://studio.aquidev.com/telecharger/windows
- **Mac (puce M1 ou plus) :** https://studio.aquidev.com/telecharger/mac
- **Linux, en essai (Ubuntu, Debian, Mint) :** https://studio.aquidev.com/telecharger/linux
- **Autres Linux, en essai :** l'AppImage de la [dernière version](https://github.com/Dev-aquilas225/aqui-studio/releases/latest)

Les installateurs ne sont pas encore signés, donc l'ordinateur prévient la première fois.

- **Windows :** « Informations complémentaires », puis « Exécuter quand même ».
- **Mac :** Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ». Ensuite, autorise la caméra, le micro et l'enregistrement de l'écran.
- **Linux :** essayé tout seul sur Ubuntu 22.04 et 24.04, avec une fausse caméra. Tu filmes pour de vrai ? [Dis-nous ce qui bloque](https://github.com/Dev-aquilas225/aqui-studio/issues/new/choose).

Un doute sur ton ordinateur ? L'app se vérifie sans rien montrer et écrit ce qu'il sait faire :

```bash
"Aqui Studio.exe" --verifier=resultat.json
```

## Aider

Avec ou sans code : [CONTRIBUTING.md](CONTRIBUTING.md). Les tickets marqués « facile » sont faits pour commencer.

## Lancer le code

Avec [Node](https://nodejs.org) 22 ou plus :

```bash
npm install
```

```bash
npm start
```

L'app s'ouvre dans son propre dossier, sans toucher à tes vraies vidéos.

## Fabriquer les installateurs

```bash
npm run mac
npm run windows
npm run linux
```

Ceux de Linux se fabriquent et s'ouvrent aussi sur GitHub : Actions, « Installateurs Linux ».

## Envoyer une mise à jour

La clé qui signe est sur l'ordinateur d'Aquilas Dev (`npm run cle-maj` l'a créée une fois pour toutes) ; sa partie publique est dans `src/ouverture.js`, avec l'adresse du serveur.

Monte `version` dans `package.json`, puis :

```bash
npm run publier -- "Ce qui est nouveau" "Autre chose"
```

Les apps ouvertes la voient dans la demi-heure. Chaque app vérifie la signature à la réception et à chaque démarrage. Si une version ne démarre pas, l'app revient seule à la précédente. Quand Electron, les moteurs ou `src/depart.js` changent, le bouton mène au nouvel installateur : ajoute `--installateurs`.

## L'IA

Cinq façons, dans « Mon IA ». Tu peux en brancher plusieurs à la fois, et choisir en un clic celle qui monte :

- **Claude Code** installé et connecté sur l'ordinateur. L'app le lance, elle ne voit ni mot de passe ni compte.
- Une **clé API Anthropic**, chiffrée par le système.
- **ChatGPT**, avec ton compte. L'app passe par [Codex](https://learn.chatgpt.com/docs/codex/cli), l'outil officiel d'OpenAI : celui de l'app ChatGPT pour Mac, ou celui que tu installes. Il répond depuis un dossier vide, sans aucun outil, et c'est lui qui garde ton compte. Un compte gratuit marche, dans la limite fixée par OpenAI.
- **Gemini**, avec une clé Google gratuite, chiffrée elle aussi. L'app l'essaie avant de la garder. Avec une clé gratuite, Google peut lire et garder ce qu'il reçoit : l'écran le dit. Google limite le nombre de demandes par jour, et réserve ses clés aux 18 ans et plus.
- **Son compte Aqui Studio**, pour ceux qui n'ont aucune des trois. L'app envoie la demande au serveur, qui n'est pas dans ce code. Pas encore ouvert.

L'IA reçoit le texte de ce que tu dis et de petites images. Jamais la vidéo, jamais le son.

Lire un lien demande [yt-dlp](https://github.com/yt-dlp/yt-dlp), un outil libre à installer soi-même. Sans lui, dépose la vidéo.

## Où est quoi

| Fichier | Rôle |
|---|---|
| `src/depart.js` | démarre la version la plus récente, après avoir vérifié sa signature |
| `src/ouverture.js` | l'adresse du serveur et la clé publique |
| `src/main.js` | fenêtres, fichiers, écran, souris |
| `src/maj.js` | trouver et prendre une mise à jour |
| `src/ia.js` | l'appel à l'IA |
| `src/codex.js` | la conversation avec ChatGPT |
| `src/ui/capteur.js` | l'enregistreur, une seule horloge pour tout |
| `src/ui/dictee.js`, `oreille.js` | la dictée, sur tous les champs de texte |
| `src/ui/recreer.js`, `effets.js` | retrouver les effets sonores d'une vidéo et en écrire la recette (des nombres, jamais un extrait) |
| `src/ui/fond.js` | composer un son de fond original, à la même vitesse que la vidéo |
| `src/ui/sons.js`, `atelier.js` | la page Sons : effets et fonds, les siens et ceux de la communauté |
| `src/ui/bienvenue.js` | la première ouverture, et « Mon profil » |
| `src/ui/silences.js` | trouver la voix, couper les silences |
| `src/ui/scene.js`, `textes.js` | la mise en page et les textes à l'écran |
| `src/ui/medias.js` | lire, mélanger le son, exporter |
| `src/ui/details.js`, `releve.js` | la fiche d'un style : l'original, la copie, et ce qui change |
| `src/ui/montage.js` | ce qu'on demande à l'IA et les garde-fous |
| `src/ui/transcrire.js` | Whisper |
| `src/ui/styles.js`, `effets.js`, `mots.js` | les styles, leurs sons, la mise en page des mots |
| `src/ui/monteur.js` | assemble coupes, plans, textes et sons |
| `src/ui/etude.js` | mesurer une vidéo pour en tirer un style |
| `src/trouver.js`, `src/ui/importer.js` | retrouver ses styles et ses vidéos finies, puis les reprendre |
| `src/ui/app.js`, `pages.js`, `editeur.js` | l'interface |
| `src/ui/edition.js`, `manier.js`, `ligne.js`, `places.js` | « Éditer » : prendre les éléments à la main, sur l'image et sur la piste |
| `src/ui/galerie.js` | la fenêtre pour choisir son style |
| `src/ui/motion/film.js`, `scenes.js`, `habit.js` | dessiner une vidéo animée, image par image |
| `src/ui/motion/styles.js`, `variante.js` | les neuf styles animés, et ceux qu'on en tire |
| `src/ui/motion/regles.js` | ce qu'on demande à l'IA pour écrire les scènes, et les garde-fous |
| `src/ui/motion/page.js`, `studio.js`, `mes-styles.js` | la page Motion design, son éditeur, ses styles |
| `src/ui/motion/dessin.js`, `copie.js`, `endirect.js` | quand aucun modèle ne ressemble à la vidéo : l'IA écoute la vidéo, dessine le style en code, compare plan par plan avec l'original, se corrige |
| `src/ui/ecoute.js` | écouter une voix sur l'ordinateur : chaque mot, avec son moment |
| `src/ui/motion/enclos.html`, `enclos.js`, `travail.js`, `libre.js` | l'enclos où ce code tourne : sans réseau, sans fichiers, sans accès à l'app |
| `src/ui/motion/encre.js` | le moteur 3D de ces dessins : formes, caméra à l'œil rond, trait d'encre |
| `src/service.js` | parler au serveur |

Essais : `npm test`, puis `npm run essai`.

## Licence

Le code est libre : [AGPL v3](LICENSE). Prends, modifie, partage, sous la même licence. Le nom, l'aigle et les vidéos restent à Aquilas Dev : [MARQUE.md](MARQUE.md). Composants : [LICENCES.md](LICENCES.md).
