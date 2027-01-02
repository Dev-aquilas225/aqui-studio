// Les décisions de montage, en un seul appel. L'IA reçoit du texte et de petites images, jamais la vidéo ni le son.
import { spawn, execFile } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { parChatGPT } from './codex.js'; import { SYSTEME_DESSIN } from './ui/motion/dessin.js';
const module_ = createRequire(path.join(globalThis.depart?.base ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), 'package.json'))('@anthropic-ai/sdk'), Anthropic = module_.default ?? module_; // toujours celui de l'installateur, même après une mise à jour

export const MODELE = 'claude-sonnet-5-6';
const SYSTEME = 'Tu es monteur vidéo. Tu réponds en JSON valide, sans texte autour.', COURT = { modele: MODELE, systeme: SYSTEME, effort: 'medium', minutes: 5, jetons: 16000 };
/// Dessiner un style de zéro demande le meilleur modèle, et du temps
export const LONG = { modele: 'claude-opus-5-6', systeme: SYSTEME_DESSIN, effort: 'high', minutes: 25, jetons: 128000 }, longue = tache => ({ ...LONG, ...globalThis.depart?.ESSAI && process.env.AQUI_LONG ? JSON.parse(process.env.AQUI_LONG)[tache] : {} }); // AQUI_LONG : comparer des réglages, dans un essai seulement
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
async function parClaudeCode(texte, images, vide, suivre, arret, F) {
  const flux = suivre && !sansDirect; try { return await unAppel(texte, images, vide, flux ? suivre : null, arret, F); } catch (e) { if (F.modele !== MODELE && /model/i.test(e.message) && !/limit/i.test(e.message)) return parClaudeCode(texte, images, vide, suivre, arret, { ...F, modele: MODELE }); /* cet abonnement n'ouvre pas le grand modèle */ if (!flux || !/include-partial-messages/.test(e.message)) throw e; sansDirect = true; return unAppel(texte, images, vide, null, arret, F); }
}
async function unAppel(texte, images, vide, suivre, arret, F) {
  const bin = await trouverClaude(); if (!bin) throw new Error("Claude Code n'est pas installé sur cet ordinateur.");
  const cwd = fs.mkdtempSync(path.join(vide, 'aqui-ia-')); // dossier vide : Claude ne voit aucun autre fichier
  try {
    return await new Promise((ok, non) => {
      const p = spawn(...avec(bin, ['-p', '--model', F.modele, '--effort', F.effort, '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence',
        '--system-prompt', F.systeme, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', ...suivre ? ['--include-partial-messages'] : []]), { cwd, windowsHide: true });
      let reste = '', ecrit = '', r, err = ''; const ligne = l => { if (l[0] !== '{') return; let d; try { d = JSON.parse(l); } catch { return; } if (d.type === 'result') r = d; const e = d.type === 'stream_event' ? d.event : null; if (e?.type === 'message_start') ecrit = ''; else if (e?.delta?.type === 'text_delta') suivre?.(ecrit += e.delta.text); };
      const t = setTimeout(() => { p.kill(); non(new Error(`L'IA n'a pas répondu en ${F.minutes} minutes.`)); }, F.minutes * 60000); if (arret?.aborted) p.kill(); arret?.addEventListener('abort', () => p.kill());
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

async function parCle(texte, images, cle, options = {}, suivre, arret, F) {
  if (!cle) throw new Error('Ajoute ta clé API dans « Mon IA ».');
  const client = new Anthropic({ apiKey: cle, ...options });
  let r;
  try {
    let ecrit = ''; const flux = client.beta.messages.stream({ model: F.modele, max_tokens: F.jetons, system: F.systeme, output_config: { effort: F.effort }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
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
  return { texte: r.content.filter(b => b.type === 'text').map(b => b.text).join(''), dollars: (e * 2 + u.output_tokens * 10) * (F.modele === MODELE ? 1 : 2) / 1e6 };
}

// ---- Gemini, avec la clé de la personne. La même question, les mêmes petites images ; « store: false » : Google ne garde pas l'échange pour le relire plus tard avec l'app
export const GEMINI = 'gemini-helium'; // le meilleur modèle ouvert aux clés gratuites
const chezGoogle = o => o?.adresse ?? (globalThis.depart?.ESSAI && process.env.AQUI_GEMINI || 'https://generativelanguage.googleapis.com');
const ATTENTES = [2000, 6000]; // Google est souvent débordé quelques secondes : on redemande deux fois, seulement si rien n'est encore écrit

/// Ce que Google répond, dit simplement. Il a deux façons d'écrire ses erreurs, et les met parfois dans une liste.
function fauteGemini(statut, d) {
  const e = (Array.isArray(d) ? d[0] : d)?.error ?? {}, m = [e.code, e.status, e.message, JSON.stringify(e.details ?? '')].join(' '), dit = (t, encore) => Object.assign(new Error(t), { encore });
  if (statut === 401 || /API_KEY_INVALID|api key not valid|unauthenticated|\bauthentication\b/i.test(m)) return dit('Google refuse cette clé. Si elle est toute neuve, attends une minute et réessaie.');
  if (/location is not supported/i.test(m)) return dit("Google n'ouvre pas Gemini dans ton pays.");
  if (statut === 402 || /payment_required/.test(m)) return dit("Ton compte Google n'a plus de crédit.");
  if (statut === 429 || /rate_limit|quota|too_many_requests|RESOURCE_EXHAUSTED/i.test(m)) return dit(/quota_exceeded|per ?day/i.test(m) ? "Ton Gemini gratuit est fini pour aujourd'hui. Il revient demain matin." : 'Gemini reçoit trop de demandes. Réessaie dans une minute.');
  if (statut === 403 || /permission_denied/i.test(m)) return dit('Google bloque cette clé. Ouvre ta page de clés Google pour voir pourquoi.');
  if (statut === 404 || /model_not_found/.test(m)) return dit("Ce Gemini n'existe plus. Mets l'app à jour.");
  if (/\b(safety|recitation|language|prohibited_content|spii|blocklist|content_blocked)\b/.test(String(e.code))) return dit("L'IA a refusé cette demande.");
  if (statut >= 500 || /service_unavailable|api_error|timeout|deadline|internal/i.test(m)) return dit('Gemini est débordé. Réessaie dans un moment.', true);
  console.error('Gemini :', statut, String(e.code ?? ''), String(e.message ?? '').slice(0, 300)); return dit("Gemini n'a pas compris la demande. Réessaie.");
}
const joindre = async (adresse, o) => { try { return await fetch(adresse, o); } catch (e) { if (o.signal?.aborted) throw e; throw new Error("Je n'arrive pas à joindre Google. Regarde ta connexion."); } };
const dormir = (ms, arret) => new Promise((ok, non) => { const t = setTimeout(ok, ms); arret?.addEventListener('abort', () => { clearTimeout(t); non(new Error('Arrêté.')); }, { once: true }); });

/// La clé marche ? On le demande à Google avant de la garder. On lit seulement la fiche du modèle, on ne lui demande rien.
export async function essayerGemini(cle, options) {
  if (/^sk-/.test(cle)) throw new Error("Ce n'est pas une clé Gemini."); // la clé d'un autre ne part pas chez Google
  const r = await joindre(`${chezGoogle(options)}/v1beta/models/${GEMINI}`, { headers: { 'x-goog-api-key': cle }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw fauteGemini(r.status, await r.json().catch(() => null));
}

async function parGemini(texte, images, cle, options, suivre, arret, F) {
  if (!cle) throw new Error('Ajoute ta clé Gemini dans « Mon IA ».');
  const trop = AbortSignal.timeout(F.minutes * 60000), signal = arret ? AbortSignal.any([arret, trop]) : trop, attentes = options?.attentes ?? ATTENTES;
  for (let i = 0; ; i++) try { return await unAppelGemini(texte, images, cle, options, suivre, signal, F); } catch (e) {
    if (arret?.aborted) throw new Error('Arrêté.'); if (trop.aborted) throw new Error(`L'IA n'a pas répondu en ${F.minutes} minutes.`); if (!e.encore || i >= attentes.length) throw e; await dormir(attentes[i], arret);
  }
}
async function unAppelGemini(texte, images, cle, options, suivre, signal, F) {
  const r = await joindre(`${chezGoogle(options)}/v1beta/interactions`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': cle }, body: JSON.stringify({ model: GEMINI, system_instruction: F.systeme, stream: true, store: false, generation_config: { thinking_level: F.effort },
    input: [...images.map(data => ({ type: 'image', mime_type: 'image/jpeg', data })), { type: 'text', text: texte }] }) });
  if (!r.ok) throw fauteGemini(r.status, await r.json().catch(() => null));
  let ecrit = '', reste = '', fin = null; const lecteur = new TextDecoder(), ligne = l => {
    if (!l.startsWith('data:')) return; let d; try { d = JSON.parse(l.slice(5)); } catch { return; } // « [DONE] » et les lignes vides
    if (d.event_type === 'error' || d.error) { const e = fauteGemini(0, d); if (ecrit) e.encore = false; throw e; }
    if (d.event_type === 'step.delta' && d.delta?.type === 'text') { ecrit += d.delta.text; suivre?.(ecrit); } else if (d.event_type === 'interaction.completed') fin = d.interaction;
  };
  try { for await (const o of r.body) { const l = (reste + lecteur.decode(o, { stream: true })).split(/\r?\n/); reste = l.pop(); l.forEach(ligne); } ligne(reste); } catch (e) { if (signal.aborted || 'encore' in e) throw e; throw new Error('La connexion avec Google est tombée. Réessaie.'); }
  if (fin?.status === 'incomplete') throw new Error("La réponse de l'IA est trop longue. Essaie avec une vidéo plus courte.");
  if (!fin || fin.status === 'failed' || !ecrit.trim()) throw new Error("Gemini n'a pas fini sa réponse. Réessaie.");
  return { texte: ecrit };
}

export const decider = ({ moyen, texte, images, cle, vide, options, suivre, arret, long, F = long ? longue(long) : COURT }) => moyen === 'chatgpt' ? parChatGPT({ texte, images, systeme: F.systeme, effort: F.effort, minutes: F.minutes, vide, suivre, arret }) : moyen === 'gemini' ? parGemini(texte, images, cle, options, suivre, arret, F) : moyen === 'cle' ? parCle(texte, images, cle, options, suivre, arret, F) : parClaudeCode(texte, images, vide, suivre, arret, F);
