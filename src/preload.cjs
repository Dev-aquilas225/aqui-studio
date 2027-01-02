const { contextBridge, ipcRenderer, webUtils } = require('electron');
const noms = ['systeme', 'lister', 'creer', 'lire', 'garder', 'jeter', 'montrer', 'effacer', 'valider', 'ouvrir', 'ecrire', 'fermer', 'importer', 'sources', 'choisir', 'acces', 'reglagesSysteme', 'souris', 'barre', 'commande', 'etatBarre', 'reglages', 'regler', 'cle', 'gemini', 'claude', 'chatgpt', 'entrerChatGPT', 'annulerChatGPT', 'decider', 'arreterIA', 'prevenir',
  'importerImage', 'musiques', 'ajouterMusique', 'jeterMusique', 'sons', 'relireSons', 'garderSons', 'garderFond', 'styles', 'films', 'garderFilm', 'communaute', 'filmPublic', 'partages', 'partager', 'retirer', 'pret', 'chercherMaj', 'installerMaj', 'garderStyle', 'jeterStyle', 'sortirStyle', 'entrerStyle', 'etudier', 'finEtude', 'tenirEtude', 'finDessin', 'dessine', 'dessinsOuverts', 'finirDessin', 'releve', 'garderReleve', 'stylesIA', 'videosFinies', 'trierStyles', 'traduireStyle', 'videoPourStyle', 'arreterImport', 'ouvrirClaude', 'site', 'dossierVideos', 'compteur', 'compte', 'entrer', 'annulerEntree', 'sortir', 'supprimerCompte'];
contextBridge.exposeInMainWorld('studio', {
  ...Object.fromEntries(noms.map(n => [n, (...a) => ipcRenderer.invoke(n, ...a)])),
  chemin: f => webUtils.getPathForFile(f), // un fichier déposé dans l'app
  quand: (canal, f) => { if (['souris', 'commande', 'etat', 'maj', 'ia', 'dessin'].includes(canal)) ipcRenderer.on(canal, (e, x) => f(x)); },
});
