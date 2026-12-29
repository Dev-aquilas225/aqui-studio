// L'import avec le vrai Claude de cet ordinateur : AQUI_MAISON=<dossier personnel>. On lit, on n'écrit que dans le dossier d'essai
import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, photo, attendre, dodo, S }) => {
  await js(`await aqui.E.claude ?? await studio.claude(); await studio.regler({ importOk: true }); aqui.E.reg.importOk = true; await aqui.aller('importer')`); await attendre(`document.querySelector('.importer .style')`, 150); dire('trouvés', await js(`return [...document.querySelectorAll('.importer .style b')].map(b => b.textContent).join(' ; ')`)); await dodo(4000); await photo('v1-recopie');
  await attendre(`document.querySelector('.tete-import.fini')`, 400); await dodo(2500); await photo('v2-fini'); const st = await js('return { s: await studio.styles(), r: (await studio.reglages()).importes, rate: [...document.querySelectorAll(".style.rate b")].map(b => b.textContent), sons: (await studio.sons()).miens.length }'); fs.writeFileSync(path.join(S, 'styles-importes.json'), JSON.stringify(st, null, 1)); dire(st.s.length, 'styles, ratés :', st.rate.join(', ') || 'aucun', '| sons recréés', st.sons);
};
