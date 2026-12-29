// « Mon Claude » comme le voit quelqu'un qui n'a encore rien : pas installé, puis pas connecté, puis connecté
import assert from 'node:assert/strict'; import { ipcMain } from 'electron';
export default async ({ js, dire, photo, dodo }) => {
  let etat = { installe: false, connecte: false }; ipcMain.removeHandler('claude'); ipcMain.handle('claude', () => etat);
  const lire = () => js(`return document.querySelector('.etapes').textContent.replace(/\\s+/g, ' ')`), menu = () => js(`return document.querySelector('#menu').textContent.replace(/\\s+/g, ' ')`);
  await js(`await studio.regler({ ia: null }); aqui.E.reg.ia = null; aqui.E.claude = null; aqui.aller('claude')`); await dodo(900); dire(await lire(), '|', await menu()); await photo('c1-pas-installe'); assert.match(await lire(), /Installer Claude Code/);
  etat = { installe: true, connecte: false }; await dodo(4600); dire(await lire()); await photo('c2-pas-connecte'); assert.match(await lire(), /Se connecter/);
  etat = { installe: true, connecte: true }; await dodo(4600); dire(await lire(), '|', await menu()); await photo('c3-connecte'); assert.match(await lire(), /Ton Claude monte tes vidéos/);
};
