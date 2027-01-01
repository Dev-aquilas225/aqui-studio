#!/usr/bin/env node
// Un faux Claude Code pour les essais : il écrit une réponse gardée, au fil de l'eau. AQUI_REPONSE=<réponse.json>, et à côté mode.txt : normal, ancien, panne
import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2), F = process.env.AQUI_REPONSE, dodo = ms => new Promise(r => setTimeout(r, ms)), sortir = d => process.stdout.write(JSON.stringify(d) + '\n');
if (args[0] === 'auth') { console.log(JSON.stringify({ loggedIn: true, authMethod: 'essai', subscriptionType: 'max' })); process.exit(0); }
let mode = 'normal'; try { mode = fs.readFileSync(path.join(path.dirname(F), 'mode.txt'), 'utf8').trim(); } catch {}
const direct = args.includes('--include-partial-messages'); if (mode === 'ancien' && direct) { console.error("error: unknown option '--include-partial-messages'"); process.exit(1); }
let q = ''; for await (const m of process.stdin) q += m; const d = JSON.parse(fs.readFileSync(F, 'utf8'));
if (/Il demande ce changement : « [^»]*(bruits? de fond|flou|remets)/i.test(q)) { // les deux outils : le montage recopié, et deux interrupteurs
  const x = JSON.parse(JSON.parse(q).message.content.at(-1).text.split('décisions actuelles :\n')[1].split('\n\nIl demande')[0]), non = /« [^»]*remets/i.test(q.split('Il demande')[1]); for (const k in d) delete d[k]; Object.assign(d, x, { reponse: non ? 'Je remets tout comme avant.' : 'Je lance le nettoyage de ta voix et le flou des passants.', style: {}, voix_nette: !non, flouter_passants: !non });
} else if (q.includes('Il demande ce changement')) { // une retouche : un texte en moins, un texte changé, le reste recopié
  const a = JSON.parse(JSON.parse(q).message.content.at(-1).text.split('décisions actuelles :\n')[1].split('\n\nIl demande')[0]); a.animations.splice(3, 1); a.animations.find(x => x.type === 'mot_cle').texte = 'Tout neuf'; Object.assign(d, a, { reponse: 'Un texte en moins, un autre changé.', style: {} });
}
if (q.includes('Trouve celles qui décrivent un style de montage')) { // l'import : on trie, puis on traduit
  const x = JSON.parse(q).message.content.at(-1).text, l = [...x.split('\nVidéos finies')[0].matchAll(/^- (\w{12}) \| ([^|]+) \|/gm)], v = [...x.split('\nVidéos finies')[1].matchAll(/^- (\d+) \| ([^|]+) \|/gm)];
  if (process.env.AQUI_JOURNAL) fs.appendFileSync(process.env.AQUI_JOURNAL, x + '\n=====\n'); for (const k in d) delete d[k]; d.styles = l.filter(m => !/bizarre/.test(m[2])).map((m, i) => ({ cle: m[1], nom: 'Style ' + m[2].trim(), quoi: 'De gros mots jaunes.', video: +(v[i]?.[1] ?? 0), autres: [] })).concat({ cle: 'inconnu00000', nom: 'Pirate', video: 999 });
} else if (q.includes('<regles>')) { const x = JSON.parse(q).message.content.at(-1).text; if (process.env.AQUI_JOURNAL) fs.appendFileSync(process.env.AQUI_JOURNAL, x + '\n=====\n'); for (const k in d) delete d[k]; Object.assign(d, x.includes('PANNE') ? { rien: 1 } : { nom: 'Autre nom', phrase: 'De gros mots jaunes qui sautent.', ideal: 'Les tutos', textes: 'karaoke', police: 'impact', majuscules: true, taille: 1.1, couleurs: { texte: '#ffffff', accent: '#ffd400', fond: '#101010' }, moments: [], coupes: 'zoom', alterne: 1.12, rythme: 3, sons: { texte: 'pop', coupe: 'boum', moment: 'aucun', titre: 'aucun', volume: 0.6 }, manque: 'Les logos.', colle: !x.includes('AILLEURS') }); }
const t = JSON.stringify(d); await dodo(1500);
if (direct) { sortir({ type: 'stream_event', event: { type: 'message_start' } }); for (let i = 0; i < t.length; i += 14) { if (mode === 'panne' && i > t.length * 0.45) { sortir({ type: 'result', subtype: 'error_during_execution', is_error: true, result: 'La connexion est tombée.' }); process.exit(1); } sortir({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: t.slice(i, i + 14) } } }); await dodo(24); } }
sortir({ type: 'result', subtype: 'success', is_error: false, result: t, total_cost_usd: 0.05 });
