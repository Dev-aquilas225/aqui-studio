// ChatGPT, avec le compte de la personne. On parle à Codex, l'outil officiel d'OpenAI, par sa porte prévue pour les autres apps : « codex app-server », une ligne de JSON par message.
// Comme pour Claude : du texte et de petites images, un dossier vide, aucun outil. L'app ne voit ni mot de passe ni jeton, et ne garde pas l'adresse e-mail.
import { spawn, execFile } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin', NOM = { clientInfo: { name: 'aqui_studio', title: 'Aqui Studio', version: '1' } };
const avec = (bin, args) => bin.endsWith('.mjs') ? ['node', [bin, ...args]] : [bin, args]; // le faux Codex des essais

// Tout ce qui lui permettrait de sortir de la question est fermé. Écrit en « -c » : une version qui ne connaît pas un de ces noms le laisse passer au lieu de s'arrêter
const FERME = ['shell_tool', 'unified_exec', 'shell_snapshot', 'code_mode', 'code_mode_only', 'code_mode_host', 'view_image', 'image_generation', 'apps', 'plugins', 'remote_plugin', 'hooks', 'multi_agent', 'multi_agent_v2', 'goals', 'browser_use', 'browser_use_external', 'in_app_browser', 'computer_use', 'skill_search', 'skill_mcp_dependency_install', 'tool_suggest', 'workspace_dependencies', 'sleep_tool'];
const REGLES = [...FERME.map(f => `features.${f}=false`), 'web_search="disabled"', 'project_doc_max_bytes=0', 'notify=[]', 'skills.include_instructions=false', 'skills.bundled.enabled=false'].flatMap(x => ['-c', x]);
const PERMIS = ['userMessage', 'reasoning', 'agentMessage', 'plan', 'contextCompaction']; // le reste serait un outil : on arrête tout

// ---- où est Codex ? On prend le plus récent : l'app ChatGPT pour Mac en contient un, et les vieux connaissent moins de modèles
/// Installé avec npm, « codex » est un petit script qui cherche Node, introuvable depuis le bureau : on va droit au vrai programme
function natif(f) {
  let v; try { v = fs.realpathSync(f); } catch { return null; } if (!/codex\.js$/.test(v)) return v;
  const nom = `codex-${WIN ? 'win32' : process.platform}-${process.arch}`, paquet = path.join(path.dirname(v), '..'), exe = WIN ? 'codex.exe' : 'codex';
  for (const p of [path.join(paquet, 'node_modules', '@openai', nom), path.join(paquet, '..', nom), paquet]) { const la = path.join(p, 'vendor'); let l = []; try { l = fs.readdirSync(la); } catch { continue; } for (const t of l) for (const d of ['bin', 'codex']) { const x = path.join(la, t, d, exe); if (fs.existsSync(x)) return x; } }
  return null;
}
const demander = (bin, args, ms) => new Promise(r => execFile(bin, args, { timeout: ms, windowsHide: true }, (e, s) => r(e ? '' : String(s).trim())));
const numero = s => (/(\d+)\.(\d+)\.(\d+)/.exec(s) ?? []).slice(1).reduce((n, x) => n * 1e5 + +x, 0);
let bin0;
export async function trouverCodex() { const x = globalThis.depart?.ESSAI && process.env.AQUI_CODEX; if (x) return x === 'non' ? null : x; return bin0 && fs.existsSync(bin0) ? bin0 : bin0 = await chercher(); }
async function chercher() {
  const h = os.homedir(), app = d => path.join(d, 'ChatGPT.app/Contents/Resources/codex-cli/bin/codex'), l = WIN
    ? [path.join(process.env.LOCALAPPDATA ?? h, 'Programs', 'OpenAI', 'Codex', 'bin', 'codex.exe'), path.join(process.env.APPDATA ?? h, 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js')]
    : [path.join(h, '.local/bin/codex'), '/opt/homebrew/bin/codex', '/usr/local/bin/codex', '/usr/bin/codex', path.join(h, '.npm-global/bin/codex'), ...MAC ? [app('/Applications'), app(path.join(h, 'Applications'))] : []];
  let la = [...new Set(l.filter(f => fs.existsSync(f)).map(natif).filter(Boolean))];
  if (!la.length) { const s = WIN ? await demander(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'where.exe'), ['$PATH:codex.exe'], 6000) : await demander(process.env.SHELL || (MAC ? '/bin/zsh' : '/bin/sh'), ['-lc', 'command -v codex'], 6000), f = s.split(/\r?\n/).pop(); la = [f && fs.existsSync(f) ? natif(f) : null].filter(Boolean); }
  const v = await Promise.all(la.map(async f => [f, numero(await demander(f, ['--version'], 8000))])); return v.filter(x => x[1]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

// ---- une conversation avec Codex : on demande, il répond, et il raconte au fur et à mesure
async function ouvrir(cwd, surNote) {
  const bin = await trouverCodex(); if (!bin) throw new Error("ChatGPT n'est pas installé sur cet ordinateur.");
  const p = spawn(...avec(bin, ['app-server', ...REGLES]), { cwd, windowsHide: true }), attend = new Map(); let n = 0, reste = '', err = '', mort;
  const tomber = e => { mort ??= e; for (const f of attend.values()) f({ error: e }); attend.clear(); surNote?.({ method: 'mort' }); }, ecrire = m => p.stdin.write(JSON.stringify(m) + '\n');
  const ligne = l => {
    let m; try { m = JSON.parse(l); } catch { return; } if (m.method && m.id != null) return ecrire({ id: m.id, error: { code: -32601, message: 'refusé' } }); // il demande une permission : jamais
    if (m.method) return surNote?.(m); attend.get(m.id)?.(m); attend.delete(m.id);
  };
  p.stdout.setEncoding('utf8').on('data', d => { const l = (reste + d).split('\n'); reste = l.pop(); l.forEach(ligne); }); p.stderr.on('data', d => { err = (err + d).slice(-600); });
  p.on('error', tomber); p.on('close', () => tomber(new Error(err || 'Codex est fermé.'))); p.stdin.on('error', () => {});
  const dem = (method, params = {}, ms = 30000) => new Promise((ok, non) => { if (mort) return non(mort); const id = n++, t = setTimeout(() => { attend.delete(id); non(new Error('Codex ne répond pas.')); }, ms); attend.set(id, m => { clearTimeout(t); m.error ? non(Object.assign(new Error(m.error.message ?? 'Codex a refusé.'), { code: m.error.code })) : ok(m.result ?? {}); }); ecrire({ method, id, params }); });
  const fermer = () => { mort ??= new Error('Codex est fermé.'); p.kill(); };
  try { await dem('initialize', NOM); ecrire({ method: 'initialized' }); } catch (e) { fermer(); throw e; } return { dem, fermer };
}

/// Installé ? connecté ? On le demande à Codex, et on ne retient que ça
export async function statut() {
  if (!await trouverCodex()) return { installe: false, connecte: false }; let c;
  try { c = await ouvrir(os.tmpdir()); const r = await c.dem('account/read', { refreshToken: false }); return { installe: true, connecte: !!r.account || r.requiresOpenaiAuth === false }; } catch (e) { console.error('ChatGPT :', e.message.slice(0, 200)); return { installe: true, connecte: false }; } finally { c?.fermer(); }
}

/// Se connecter : la page d'OpenAI s'ouvre dans le navigateur, et c'est Codex qui garde le compte
let entree; export const annuler = () => entree?.();
export async function entrer(ouvrirPage) {
  annuler(); let finir, c, t; const fin = new Promise(ok => { finir = ok; }), moi = () => finir(null); entree = moi;
  try {
    c = await ouvrir(os.tmpdir(), m => { if (m.method === 'account/login/completed') finir(m.params); else if (m.method === 'mort') finir({ success: false }); });
    const r = await c.dem('account/login/start', { type: 'chatgpt' }), u = new URL(r.authUrl); if (u.protocol !== 'https:' || !/(^|\.)(openai|chatgpt)\.com$/.test(u.hostname)) throw new Error("Cette page n'est pas celle d'OpenAI.");
    await ouvrirPage(u.href); t = setTimeout(moi, 600000); const x = await fin; if (!x) { await c.dem('account/login/cancel', { loginId: r.loginId }, 3000).catch(() => {}); return false; } if (!x.success) throw new Error("La connexion à ChatGPT n'a pas marché. Réessaie."); return true;
  } finally { clearTimeout(t); c?.fermer(); if (entree === moi) entree = null; }
}

// ---- le montage
const jour = s => new Date(s * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
/// Ce que Codex répond quand ça ne va pas, dit simplement
function faute(e, retour) {
  const i = e?.codexErrorInfo, k = typeof i === 'string' ? i : Object.keys(i ?? {})[0] ?? '', m = `${e?.message ?? ''} ${e?.additionalDetails ?? ''}`, code = i?.[k]?.httpStatusCode;
  if (/usageLimit|sessionBudget/.test(k) || /usage limit/i.test(m)) return `Ton ChatGPT a atteint sa limite.${retour ? ` Il revient le ${jour(retour)}.` : ' Réessaie plus tard.'}`;
  if (k === 'unauthorized' || code === 401 || /not logged in|unauthorized|sign in again|refresh token/i.test(m)) return "ChatGPT n'est plus connecté. Va dans « Mon IA ».";
  if (/Policy/.test(k)) return "L'IA a refusé cette demande."; if (k === 'contextWindowExceeded') return 'Ta vidéo est trop longue pour ChatGPT. Essaie avec une plus courte.';
  if (/rateLimit|overloaded|internalServer/i.test(k) || code === 429 || code >= 500) return 'ChatGPT est débordé. Réessaie dans un moment.';
  if (/newer version|not supported|upgrade/i.test(m)) return 'Ton ChatGPT est trop ancien. Mets-le à jour, puis réessaie.'; if (/onnection|Stream|FailedAttempts/.test(k) || /error sending request|dns|network/i.test(m)) return "Je n'arrive pas à joindre ChatGPT. Regarde ta connexion.";
  console.error('ChatGPT :', k, m.slice(0, 300)); return "ChatGPT n'a pas fini sa réponse. Réessaie.";
}

export async function parChatGPT({ texte, images, systeme, vide, suivre, arret, minutes = 5, effort = 'medium' }) {
  const cwd = fs.mkdtempSync(path.join(vide, 'aqui-ia-')); let c, t, stop; // dossier vide : il ne voit aucun autre fichier
  try {
    let finir, ecrit = '', bon = '', panne, retour; const fin = new Promise(ok => { finir = ok; }), coupe = new Promise((_, non) => { stop = () => non(new Error('Arrêté.')); t = setTimeout(() => non(new Error(`L'IA n'a pas répondu en ${minutes} minutes.`)), minutes * 60000); }); coupe.catch(() => {});
    if (arret?.aborted) stop(); arret?.addEventListener('abort', stop); const vite = f => Promise.race([f, coupe]);
    c = await vite(ouvrir(cwd, ({ method, params: p }) => {
      if (method === 'item/started') { if (!PERMIS.includes(p.item.type)) { console.error('ChatGPT : outil refusé,', p.item.type); finir({ status: 'outil' }); } else if (p.item.type === 'agentMessage') ecrit = ''; } else if (method === 'item/agentMessage/delta') suivre?.(ecrit += p.delta);
      else if (method === 'item/completed' && p.item.type === 'agentMessage' && p.item.phase !== 'commentary') bon = p.item.text; else if (method === 'account/rateLimits/updated') retour = p.rateLimits?.primary?.resetsAt ?? retour; else if (method === 'error' && !p.willRetry) panne = p.error; else if (method === 'turn/completed') finir(p.turn); else if (method === 'mort') finir({ status: 'mort' });
    }));
    const modeles = (await vite(c.dem('model/list', { limit: 50 }))).data ?? [], voit = modeles.filter(m => !m.hidden && (m.inputModalities ?? ['image']).includes('image')), m = voit.find(x => x.isDefault) ?? voit[0]; if (!m) throw new Error("Ton compte ChatGPT n'ouvre aucun modèle ici. Mets ChatGPT à jour, puis réessaie.");
    const siens = Object.keys((await vite(c.dem('config/read', { includeLayers: false }).catch(() => ({})))).config?.mcp_servers ?? {}); // ses propres outils restent éteints pendant le montage
    const fil = await vite(c.dem('thread/start', { model: m.model, cwd, ephemeral: true, approvalPolicy: 'never', sandbox: 'read-only', baseInstructions: systeme, config: { mcp_servers: Object.fromEntries(siens.map(k => [k, { enabled: false }])) } }).catch(e => { throw new Error(faute({ message: e.message })); }));
    await vite(c.dem('turn/start', { threadId: fil.thread.id, model: m.model, effort, input: [...images.map(x => ({ type: 'image', url: `data:image/jpeg;base64,${x}` })), { type: 'text', text: texte }] }, 60000).catch(e => { throw new Error(faute({ message: e.message })); }));
    const r = await vite(fin); if (r.status === 'completed' && (bon || ecrit).trim()) return { texte: bon || ecrit }; if (r.status === 'outil') throw new Error("ChatGPT a voulu faire autre chose que ton montage. Réessaie.");
    const e = r.error ?? panne; if (e && !retour && /usage/i.test(JSON.stringify(e))) retour = (await c.dem('account/rateLimits/read', {}, 5000).catch(() => null))?.rateLimits?.primary?.resetsAt; throw new Error(faute(e, retour));
  } finally { clearTimeout(t); arret?.removeEventListener('abort', stop); c?.fermer(); try { fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }); } catch {} }
}
