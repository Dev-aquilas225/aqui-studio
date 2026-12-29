// La fenêtre « oui / non » attend la réponse, même juste après une autre fenêtre
import assert from 'node:assert/strict';
export default async ({ js, dire }) => {
  for (const [nom, avant] of Object.entries({ seule: '', 'fermée juste avant': `b.dialogue('<button>x</button>').close();`, 'encore ouverte': `b.dialogue('<button>x</button>');`, 'fermée il y a une seconde': `const d = b.dialogue('<button>x</button>'); await new Promise(r => setTimeout(r, 300)); d.close(); await new Promise(r => setTimeout(r, 900));` })) {
    const r = await js(`const b = await import('/base.js'); ${avant} let x = 'attend'; const p = b.demander('A', 'B', 'Envoyer', 'Non').then(v => x = v); await new Promise(r => setTimeout(r, 500)); const tot = x; [...document.querySelectorAll('dialog button')].at(-1).click(); for (let i = 0; i < 50 && x === 'attend'; i++) await new Promise(r => setTimeout(r, 100)); return [tot, x]`); dire(nom, JSON.stringify(r)); assert.deepEqual(r, ['attend', true], nom);
  }
};
