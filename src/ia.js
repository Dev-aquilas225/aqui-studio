// Les décisions de montage, en un seul appel. L'IA reçoit du texte et de petites images, jamais la vidéo ni le son.
import { spawn, execFile } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const module_ = createRequire(path.join(globalThis.depart?.base ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), 'package.json'))('@anthropic-ai/sdk'), Anthropic = module_.default ?? module_; // toujours celui de l'installateur, même après une mise à jour

export const MODELE = 'claude-sonnet-5-6';
const SYSTEME = 'Tu es monteur vidéo. Tu réponds en JSON valide, sans texte autour.';
const WIN = process.platform === 'win32';

let bin0;
const avec = (bin, args) => bin.endsWith('.mjs') ? ['node', [bin, ...args]] : [bin, args]; // le faux Claude des essais : Windows ne sait pas ouvrir un .mjs tout seul
export async function trouverClaude() { if (globalThis.depart?.ESSAI && process.env.AQUI_CLAUDE) return process.env.AQUI_CLAUDE; return bin0 && fs.existsSync(bin0) ? bin0 : bin0 = await chercher(); }
async function chercher() {
  const h = os.homedir(), l = WIN
    ? [path.join(h, '.local', 'bin', 'claude.exe'), path.join(process.env.APPDATA ?? h, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')]
    : [path.join(h, '.local/bin/claude'), '/opt/homebrew/bin/claude', '/usr/local/bin/claude', path.join(h, '.claude/local/claude'), path.join(h, '.npm-global/bin/claude')];
  for (const f of l) if (fs.existsSync(f)) return f;
  // une app ouverte depuis le bureau n'a pas toujours le chemin du terminal : on le lui demande. Sous Windows, « $PATH: » ne cherche que là, jamais dans le dossier courant
  return new Promise(r => execFile(WIN ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'where.exe') : process.env.SHELL || (process.platform === 'linux' ? '/bin/sh' : '/bin/zsh'), WIN ? ['$PATH:claude.exe'] : ['-lc', 'command -v claude'], { timeout: 6000 }, (e, s) => { const f = (s ?? '').trim().split(/\r?\n/).pop(); r(!e && f && fs.existsSync(f) ? f : null); }));
}

/// Installé ? connecté ? On le demande à Claude Code. L'app ne voit ni mot de passe ni clé, et ne garde pas l'adresse e-mail.
export async function statut() {
  const bin = await trouverClaude(); if (!bin) return { installe: false, connecte: false };
  return new Promise(r => execFile(...avec(bin, ['auth', 'status']), { timeout: 20000, windowsHide: true }, (e, s) => { let d = {}; try { d = JSON.parse(s); } catch {} r({ installe: true, connecte: d.loggedIn ?? !e, methode: d.authMethod, abonnement: d.subscriptionType }); })).catch(() => ({ installe: true, connecte: false })); // un fichier abîmé ou bloqué ne fige pas la page
}
const enClair = t => /not logged in|\/login|authenticat|invalid api key|oauth/i.test(t) ? "Claude Code n'est pas connecté. Va dans « Mon IA »." : /limit|quota/i.test(t) ? 'Ton Claude a atteint sa limite pour le moment. Réessaie plus tard.' : /credit balance/i.test(t) ? "Ton compte Anthropic n'a plus de crédit." : t;

const image = b64 => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });

let sansDirect = false; // un Claude Code trop ancien ne sait pas écrire au fil de l'eau : le montage marche quand même, tout arrive à la fin
async function parClaudeCode(texte, images, vide, suivre, arret) {
  const flux = suivre && !sansDirect; try { return await unAppel(texte, images, vide, flux ? suivre : null, arret); } catch (e) { if (!flux || !/include-partial-messages/.test(e.message)) throw e; sansDirect = true; return unAppel(texte, images, vide, null, arret); }
}
async function unAppel(texte, images, vide, suivre, arret) {
  const bin = await trouverClaude(); if (!bin) throw new Error("Claude Code n'est pas installé sur cet ordinateur.");
  const cwd = fs.mkdtempSync(path.join(vide, 'aqui-ia-')); // dossier vide : Claude ne voit aucun autre fichier
  try {
    return await new Promise((ok, non) => {
      const p = spawn(...avec(bin, ['-p', '--model', MODELE, '--effort', 'medium', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence',
        '--system-prompt', SYSTEME, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', ...suivre ? ['--include-partial-messages'] : []]), { cwd, windowsHide: true });
      let reste = '', ecrit = '', r, err = ''; const ligne = l => { if (l[0] !== '{') return; let d; try { d = JSON.parse(l); } catch { return; } if (d.type === 'result') r = d; const e = d.type === 'stream_event' ? d.event : null; if (e?.type === 'message_start') ecrit = ''; else if (e?.delta?.type === 'text_delta') suivre?.(ecrit += e.delta.text); };
      const t = setTimeout(() => { p.kill(); non(new Error("L'IA n'a pas répondu en 5 minutes.")); }, 300000); if (arret?.aborted) p.kill(); arret?.addEventListener('abort', () => p.kill());
      p.stdout.setEncoding('utf8').on('data', d => { const l = (reste + d).split('\n'); reste = l.pop(); l.forEach(ligne); }); p.stderr.on('data', d => err += d);
      p.on('error', e => { clearTimeout(t); non(e); });
      p.on('close', () => {
        clearTimeout(t); if (arret?.aborted) return non(new Error('Arrêté.')); ligne(reste);
        r?.subtype === 'success' && !r.is_error ? ok({ texte: r.result, dollars: r.total_cost_usd }) : non(new Error(enClair(r?.result || err.slice(-300) || "Claude Code s'est arrêté.")));
      });
      p.stdin.on('error', () => {}); p.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content: [...images.map(image), { type: 'text', text: texte }] } }) + '\n');
    });
  } finally { try { fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }); } catch {} }
}

async function parCle(texte, images, cle, options = {}, suivre, arret) {
  if (!cle) throw new Error('Ajoute ta clé API dans « Mon IA ».');
  const client = new Anthropic({ apiKey: cle, ...options });
  let r;
  try {
    let ecrit = ''; const flux = client.beta.messages.stream({ model: MODELE, max_tokens: 16000, system: SYSTEME, output_config: { effort: 'medium' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: [...images.map(image), { type: 'text', text: texte }] }] }, { signal: arret }); if (suivre) flux.on('text', d => suivre(ecrit += d)); r = await flux.finalMessage();
  } catch (e) {
    if (arret?.aborted) throw new Error('Arrêté.');
    if (e instanceof Anthropic.AuthenticationError) throw new Error('La clé API est refusée. Vérifie-la dans « Mon IA ».');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Trop de demandes en ce moment. Réessaie dans une minute.');
    if (/credit balance/i.test(e?.message ?? '')) throw new Error("Ton compte Anthropic n'a plus de crédit.");
    throw e;
  }
  if (r.stop_reason === 'refusal') throw new Error("L'IA a refusé cette demande.");
  if (r.stop_reason === 'max_tokens') throw new Error("La réponse de l'IA est trop longue. Essaie avec une vidéo plus courte.");
  const u = r.usage, e = u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
  return { texte: r.content.filter(b => b.type === 'text').map(b => b.text).join(''), dollars: (e * 2 + u.output_tokens * 10) / 1e6 };
}

export const decider = ({ moyen, texte, images, cle, vide, options, suivre, arret }) => moyen === 'cle' ? parCle(texte, images, cle, options, suivre, arret) : parClaudeCode(texte, images, vide, suivre, arret);
