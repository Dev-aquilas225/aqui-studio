// L'enclos : une page sans origine, sans Internet et sans fichiers (règle « ENCLOS » dans main.js). Elle ne fait qu'ouvrir un ouvrier, lui passer le fil, et le remplacer s'il se bloque.
let ouvrier; const base = new URL('travail.js', import.meta.url).href;
addEventListener('message', e => {
  if (e.source !== parent || e.data?.quoi !== 'ouvrier' || !e.ports[0]) return; ouvrier?.terminate();
  const u = URL.createObjectURL(new Blob([`const fil = new Promise(ok => { self.onmessage = e => { self.onmessage = null; ok(e.ports[0]); }; }); import(${JSON.stringify(base)}).then(async m => m.partir(await fil)).catch(e => { throw e; });`], { type: 'text/javascript' })); ouvrier = new Worker(u); ouvrier.addEventListener('message', () => URL.revokeObjectURL(u), { once: true }); ouvrier.onerror = x => parent.postMessage({ enclos: 'panne', texte: String(x.message ?? '').slice(0, 200) }, '*');
  ouvrier.postMessage(0, [e.ports[0]]);
}); parent.postMessage({ enclos: 'pret' }, '*');
