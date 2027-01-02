// Un dossier personnel inventé, pour essayer l'import : des styles de montage rangés chez Claude, et des vidéos finies
import fs from 'node:fs'; import path from 'node:path'; import { app } from 'electron';
export const M = process.env.AQUI_MAISON ??= path.join(process.env.AQUI_ESSAI, 'maison');
export const ecrire = (f, t) => { const p = path.join(M, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); }, fiche = (nom, quoi, corps = `Textes jaunes, règle de ${nom}.`) => `---\nname: ${nom}\ndescription: ${quoi}\n---\n\n${corps}\n`, film = (f, modele = 'karaoke') => { const p = path.join(M, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.copyFileSync(path.join(app.getAppPath(), `src/ui/films-fixes/${modele}.mp4`), p); };
/// Cinq fiches de montage, dont une qui rate (PANNE), une dont la vidéo ne colle pas (AILLEURS) et une que l'IA écarte ; une fiche étrangère, une autre dans un dossier protégé
export function remplir() {
  const c = '.claude/skills/'; ecrire(c + 'punch/SKILL.md', fiche('punch', 'Monte mes vidéos avec de gros mots')); ecrire(c + 'panne/SKILL.md', fiche('panne', 'Montage de vidéos', 'PANNE')); ecrire(c + 'ailleurs/SKILL.md', fiche('ailleurs', 'Montage de vidéos', 'AILLEURS')); ecrire(c + 'bizarre/SKILL.md', fiche('bizarre', 'Télécharge des vidéos')); ecrire(c + 'devis/SKILL.md', fiche('devis', 'Fait un devis', 'Pas une vidéo'));
  ecrire('projets/tuto/' + c + 'calme/SKILL.md', fiche('calme', 'Montage de reels lents')); ecrire('Documents/prive/' + c + 'cache/SKILL.md', fiche('cache', 'Sous-titres de mes vidéos')); ecrire('.claude.json', JSON.stringify({ projects: { [path.join(M, 'projets/tuto')]: {}, [path.join(M, 'Documents/prive')]: {} } }));
  ['karaoke', 'editorial', 'podcast', 'annonce'].forEach((x, i) => film(`projets/tuto/montages/${'abcd'[i]}/final.mp4`, x));
}
