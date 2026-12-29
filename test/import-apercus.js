// Chaque style importé, tel que l'app l'applique : AQUI_ESSAI = un dossier où l'import a déjà été fait
export default async ({ js, dire, photo, attendre, dodo }) => {
  const l = await js('return (await studio.styles()).map(s => ({ id: s.id, nom: s.nom }))'); dire(l.length, 'styles');
  for (const [i, s] of l.entries()) { await js(`const s = (await studio.styles()).find(s => s.id === ${JSON.stringify(s.id)}); const { pages } = await import('/base.js'); await aqui.aller('ajuster', s)`); await dodo(1500); await photo('a' + i); await dodo(1700); await photo('b' + i); dire(i, s.nom); }
};
