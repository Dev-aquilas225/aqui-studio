// Chaque champ où l'on écrit a son micro, posé dedans, même après un défilement ou en petite fenêtre
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { BrowserWindow } from 'electron';
export default async ({ js, dire, photo, attendre, dodo, DOSSIER, w }) => {
  const id = 'vraie-prise', f = path.join(DOSSIER, id, 'projet.json'), p = JSON.parse(fs.readFileSync(f)); Object.assign(p, { style: 'editorial', ia: { doute: [], echanges: [] }, legendes: { tiktok: 'Une légende #tech', youtube: { titre: 'Titre', description: 'Texte' } }, animations: [2, 6, 9, 13, 17, 21, 25, 28].map(t => ({ type: 'mot_cle', debut: t, fin: t + 1.8, texte: 'Texte à ' + t })) }); delete p.styleLocal; fs.writeFileSync(f, JSON.stringify(p));
  await js(`await studio.regler({ modele: true, ia: 'claude' })`); w.reload(); await dodo(1200); await attendre('window.aqui && document.querySelector("#neuf")'); const total = new Set(), fen = BrowserWindow.fromWebContents(w);
  const voir = async (nom, image) => {
    await dodo(500); const l = await js(`
      const vu = c => { const r = c.getBoundingClientRect(), z = c.closest('.volet,#page').getBoundingClientRect(); return r.width && r.bottom <= z.bottom + 1 && r.top >= z.top - 1; }, haut = c => c.closest('#haut'), r = [];
      for (const c of document.querySelectorAll('textarea,input:not([type]),input[type=text],input[type=url],input[type=password]')) { const b = c.nextElementSibling?.classList.contains('dicter') ? c.nextElementSibling : null; if (b && !haut(c)) { c.scrollIntoView({ block: 'nearest' }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
        const a = c.getBoundingClientRect(), m = b?.getBoundingClientRect(), sur = b && !haut(c) && vu(c) ? document.elementFromPoint(m.x + m.width / 2, m.y + m.height / 2)?.closest('button') === b : true;
        r.push({ nom: c.getAttribute('aria-label') || c.placeholder || c.id || c.closest('label')?.textContent.slice(0, 20), tape: c.hasAttribute('data-tape') || c.readOnly || ['url', 'password'].includes(c.type), micro: !!b, dedans: !b || m.left >= a.left && m.right <= a.right + 1 && m.top >= a.top - 1 && m.bottom <= a.bottom + 1, touche: sur }); }
      return r;`);
    for (const c of l) { assert.equal(c.micro, !c.tape, `${nom} : ${c.nom} ${c.tape ? 'se tape' : 'sans micro'}`); assert.ok(c.dedans, `${nom} : micro hors du champ ${c.nom}`); assert.ok(c.touche, `${nom} : micro caché, ${c.nom}`); if (c.micro) total.add(nom + ' / ' + c.nom); } dire(nom.padEnd(14), l.map(c => (c.micro ? '[micro] ' : '[clavier] ') + c.nom).join(', ')); if (image) await photo(image);
  };
  for (const petit of [false, true]) {
    if (petit) { fen.setSize(940, 660); await dodo(500); } const s = petit ? ' (petit)' : '', k = petit ? 'p' : 'g';
    await js(`await aqui.aller('profil')`); await voir('profil' + s, k + '1'); await js(`await aqui.aller('ajouter')`); await voir('ajouter' + s, k + '2'); await js(`document.querySelector('[data-k=mots]').click()`); await voir('mes mots' + s); await js(`await aqui.aller('claude')`); await voir('claude' + s); await js(`await aqui.aller('styles')`); await dodo(500);
    await js(`document.querySelector('[data-a=regler]').click()`); await voir('un style' + s, k + '3');
    await js(`window.essai = {}; await aqui.montage('${id}')`); await attendre('window.essai?.p'); await voir('montage' + s, k + '4'); await js(`essai.montrer('textes')`); await dodo(300); await js(`document.querySelector('.phrase.mots button:last-child').click()`); await voir('textes' + s, k + '5'); await js(`essai.montrer('cadre')`); await voir('cadre' + s); await js(`essai.montrer('sortie')`); await voir('vidéo' + s, k + '6');
  }
  dire(total.size, 'champs avec micro'); assert.ok(total.size > 36 && [...total].some(x => x.includes('Conseils')));
};
