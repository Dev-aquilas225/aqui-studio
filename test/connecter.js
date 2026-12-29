// Joue le navigateur : la page ouverte par l'app, le faux Google, puis le retour par la petite porte de l'ordinateur
/// Quelqu'un d'autre, sur un autre ordinateur : rend son jeton
export async function autre(A, qui = 'yao|Yao') {
  const c = await import('../../aqui-studio-serveur/test/entrer.js'); return (await c.entrer(A, qui)).jeton;
}
/// Celui qui valide : ses en-têtes pour parler au serveur d'essai
export async function valideur(A) {
  const c = await import('../../aqui-studio-serveur/test/entrer.js'); return { ...(await c.administrer(A, 'admin|Aquilas')).h, 'content-type': 'application/json' };
}
export async function navigateur(qui = 'awa|Awa Koné', gener) {
  for (let i = 0; i < 100 && !globalThis.pageOuverte; i++) await new Promise(r => setTimeout(r, 50)); const u = globalThis.pageOuverte; globalThis.pageOuverte = null; if (!u) throw new Error("le navigateur ne s'est pas ouvert");
  const a = await fetch(u, { redirect: 'manual' }), cookie = a.headers.get('set-cookie').split(';')[0], g = new URL(a.headers.get('location')), b = await fetch(new URL('/entrer/retour?' + new URLSearchParams({ state: g.searchParams.get('state'), ...qui ? { code: Buffer.from(qui).toString('base64url') } : {} }), u), { redirect: 'manual', headers: { cookie } }), porte = b.headers.get('location');
  if (gener) await gener(porte); const c = await fetch(porte, { redirect: 'manual' }), fin = await fetch(c.headers.get('location')); return { statut: c.status, fin: await fin.text(), porte };
}
