// Les clés et le compte. L'ordinateur les chiffre (trousseau du Mac, compte Windows, trousseau de GNOME ou KDE).
// Un Linux sans trousseau : on les garde en mémoire jusqu'à la fermeture. Jamais en clair sur le disque.
export const coffre = ({ boite, lire, changer }) => {
  const memoire = {}, a = nom => Object.hasOwn(memoire, nom), ecrit = async nom => { const r = await lire(); return Object.hasOwn(r, nom) ? r[nom] : null; };
  return {
    /// true : gardé pour de bon. false : seulement jusqu'à la fermeture
    cacher: async (nom, v) => { if (boite.isEncryptionAvailable()) { const x = boite.encryptString(v).toString('base64'); await changer(r => ({ ...r, [nom]: x })); delete memoire[nom]; return true; } memoire[nom] = v; await changer(({ [nom]: _, ...r }) => r); return false; },
    secret: async nom => { if (a(nom)) return memoire[nom]; const v = await ecrit(nom); return v ? boite.decryptString(Buffer.from(v, 'base64')) : null; },
    a: async nom => a(nom) || !!await ecrit(nom),
    oublier: async nom => { delete memoire[nom]; await changer(({ [nom]: _, ...r }) => r); },
  };
};
