// La vidéo finale dans un style qui parle : effets sonores audibles mais sous la voix. À lancer après « vraie-ia »
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
export default async ({ js, dire, attendre, DOSSIER, S }) => {
  const id = process.env.AQUI_ID ?? 'ia-prise', st = process.env.AQUI_STYLE; await js(`await aqui.montage('${id}')`); await attendre('window.essai?.p'); if (st) await js(`essai.p().style = '${st}'; delete essai.p().styleLocal; essai.change()`);
  const m = await js('const m = essai.mt(); return { duree: m.duree, sons: m.sons, blocs: m.blocs.map(b => [b.debut, b.fin, b.mots.map(x => x.mot).join(" "), b.mots.slice(...b.gros).map(x => x.mot).join(" ")]), titre: m.titre, moments: m.moments, anims: m.anims.map(a => [a.type, a.debut, a.fin]), coupes: m.coupes }'); fs.writeFileSync(path.join(S, `montage-${st ?? 'garde'}.json`), JSON.stringify(m));
  const t = Date.now(), nom = `sortie-${st ?? 'garde'}.mp4`; await js(`return await essai.exporter({ nom: '${nom}', avance: () => {} })`); dire('export', m.duree.toFixed(1), 's de vidéo en', ((Date.now() - t) / 1000).toFixed(1), 's ;', m.sons.length, 'sons,', m.blocs.length, 'blocs'); assert.ok(fs.statSync(path.join(DOSSIER, id, nom)).size > 1e6);
};
