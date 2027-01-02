# Le code est libre, la marque non

Tu peux prendre, modifier et partager le code, selon la [licence AGPL v3](LICENSE).

Ceci n'en fait pas partie et reste à Aquilas Dev :

- les noms « Aqui Studio » et « Aquilas Dev » ;
- l'aigle, le logo et les icônes de l'app (dossier `build` et dessins dans l'interface) ;
- les petites vidéos de `src/ui/films-fixes`, où l'on voit Aquilas Dev.

Les logos de Claude (Anthropic), ChatGPT (OpenAI) et Gemini (Google), dans `src/ui/logos`, appartiennent à leurs propriétaires. Ils servent seulement à montrer quelle IA tu branches. Aqui Studio n'est ni fait ni approuvé par eux.

L'article 7 (e) de la licence permet cette réserve pour les noms et les logos.

## Tu publies ta propre version ?

1. Change le nom, le logo et `appId` dans `electron-builder.yml`.
2. Retire les vidéos de `src/ui/films-fixes`.
3. Dans `src/ouverture.js`, mets ton serveur et ta clé, ou laisse `ADRESSE` vide. Sinon, ton app recevrait les mises à jour d'Aqui Studio à la place des tiennes.
4. Partage ton code sous la même licence.

Tu peux écrire « basé sur Aqui Studio ». Tu ne peux pas laisser croire que ta version vient d'Aquilas Dev.
