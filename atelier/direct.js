import { python } from "./python.js";

export function direct() {
  return [1, 2].map((mois) => {
    const { code, sortie, erreur } = python(["tontine/rapport.py", "tontine/cahier.csv", String(mois)]);
    return { titre: `Rapport du mois ${mois}`, note: code ? "Le programme s'est arrêté sur une erreur. La dernière ligne dit pourquoi." : undefined, texte: (sortie + (erreur && `\n${erreur.trim().split("\n").slice(-3).join("\n")}`)).trim() };
  });
}
