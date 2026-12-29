// La voie « clé API » contre un faux serveur : ce qu'on envoie, ce qu'on comprend, les erreurs dites en clair
import http from 'node:http'; import assert from 'node:assert/strict'; import { decider } from '../src/ia.js';
let recu, mode = 'bon'; const ev = (r, t, d) => r.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`);
const s = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => {
  recu = { corps: JSON.parse(b), cle: q.headers['x-api-key'], porteur: q.headers.authorization === 'Bearer essai', beta: q.headers['anthropic-beta'] };
  if (mode === '401') { r.writeHead(401, { 'content-type': 'application/json' }); return r.end('{"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}'); }
  r.writeHead(200, { 'content-type': 'text/event-stream' }); ev(r, 'message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-6', content: [], stop_reason: null, usage: { input_tokens: 10000, output_tokens: 1 } } });
  ev(r, 'content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); for (const text of ['{"plans"', ':[]}']) ev(r, 'content_block_delta', { index: 0, delta: { type: 'text_delta', text } }); if (mode === 'lent') return; ev(r, 'content_block_stop', { index: 0 });
  ev(r, 'message_delta', { delta: { stop_reason: mode === 'refus' ? 'refusal' : 'end_turn' }, usage: { output_tokens: 5000 } }); ev(r, 'message_stop', {}); r.end(); }); }).listen(0, '127.0.0.1', async () => {
  const f = (cle = 'essai', plus = {}) => decider({ ...plus, moyen: 'cle', texte: 'bonjour', images: ['QUJD'], cle, options: { baseURL: `http://127.0.0.1:${s.address().port}`, maxRetries: 0 } });
  const r = await f(); assert.equal(r.texte, '{"plans":[]}'); assert.ok(Math.abs(r.dollars - 0.07) < 0.001); assert.ok(recu.porteur || recu.cle === 'essai', 'la clé est envoyée'); assert.equal(recu.corps.model, 'claude-sonnet-5-6'); assert.equal(recu.corps.messages[0].content[0].source.data, 'QUJD'); assert.ok(!('thinking' in recu.corps) && !('temperature' in recu.corps));
  const vus = []; await f('essai', { suivre: t => vus.push(t) }); assert.deepEqual(vus, ['{"plans"', '{"plans":[]}'], 'au fil de l\'eau'); mode = 'lent'; const a = new AbortController(); setTimeout(() => a.abort(), 300); await assert.rejects(f('essai', { arret: a.signal }), /Arrêté/);
  mode = 'refus'; await assert.rejects(f(), /refusé/); mode = '401'; await assert.rejects(f(), /clé API est refusée/); await assert.rejects(f(null), /Ajoute ta clé/); console.log('clé API : bon ;', recu.beta, recu.corps.fallbacks, recu.corps.output_config); s.closeAllConnections(); s.close();
});
