# Aider Aqui Studio

Merci d'être là. Il y a du travail pour tout le monde, même sans coder.

*English is welcome in issues and pull requests.*

## Sans coder

| Tu peux | Comment |
|---|---|
| Dire ce qui ne marche pas | [Ouvre un ticket](../../issues/new/choose), « Un souci » |
| Essayer sur ton ordinateur | Ticket « J'ai essayé ». Windows surtout |
| Proposer une idée | Ticket « Une idée » |
| Partager un style de montage | Dans l'app : Styles, puis « Partager » |
| Corriger un texte ou traduire | Le crayon en haut de chaque page, sur GitHub |

## Avec du code

Il te faut [Node](https://nodejs.org) 22 ou plus, et environ 1 Go libre.

```bash
npm install
```

```bash
npm start
```

L'app s'ouvre dans son propre dossier, « aqui-studio-atelier » : tes vraies vidéos et tes réglages ne bougent pas.

1. Choisis un ticket marqué **« facile »** et dis que tu le prends.
2. Fais ta copie du projet et une branche.
3. Change une seule chose à la fois.
4. Lance les essais :

```bash
npm test
```

```bash
npm run essai
```

5. Propose ton changement et coche la case de l'[accord](ACCORD.md).

Windows, Mac et Linux sont essayés tout seuls à chaque proposition. Ensuite Aquilas regarde et décide. S'il refuse, il dit pourquoi.

## Les essais

- `npm test` vérifie la logique, sans ouvrir l'app.
- `npm run essai` ouvre la vraie app, fenêtre cachée, avec une fausse caméra et un faux Claude. Un seul à la fois : `npm run essai -- pages`.
- Marchent tout de suite : `prise`, `pages`, `banque`, `bienvenue`, `confirmer`, `entete`, `editer`, `menu`, `aide`, `gemini`, `chatgpt`, `details`. Les autres demandent une vidéo ou le serveur, qui n'est pas dans ce projet.
- `npm run verifier` dit ce que ton ordinateur sait faire.

## La manière de la maison

- **Tout est en français** : textes, noms, commentaires.
- **Peu de mots à l'écran.** Une phrase courte, « tu », pas de mot technique.
- **Des icônes au trait**, jamais d'emoji. Des couleurs douces.
- **Aucun prix ni paiement** dans l'app.
- **Rien ne sort de l'ordinateur** sans que la personne le sache.
- **Pas de nouveau composant** sans en parler d'abord dans un ticket.
- **Jamais de musique, de vidéo ou de police** dont tu n'as pas les droits.

Le plan du code est dans le [README](README.md#où-est-quoi).

Ne change pas `src/depart.js`, `src/ouverture.js` ni les versions d'Electron sans prévenir : tout le monde devrait réinstaller l'app.

Une faille de sécurité ? Lis d'abord [SECURITY.md](SECURITY.md).
