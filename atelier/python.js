// Fait le lien entre les étapes et le code Python de l'élève.
import { spawnSync } from "node:child_process";
import { MISSION } from "./mission.js";
import { lancer } from "./outils.js";

const PYTHON = ["python3", "python"].find((nom) => /Python 3/.test(spawnSync(nom, ["--version"], { encoding: "utf8" }).stdout ?? "")) ?? "python3";
const env = { ...process.env, PYTHONUTF8: "1", PYTHONDONTWRITEBYTECODE: "1" };
export const python = (args, options) => lancer(PYTHON, args, { env, ...options });

function pont(demande) {
  const { sortie, erreur } = python(["atelier/pont.py", MISSION.dossier], { entree: JSON.stringify(demande) });
  if (erreur) process.stderr.write(erreur);
  return JSON.parse(sortie);
}
/** Appelle plusieurs fonctions : ["module.fonction", ...arguments]. Rend un tableau de { valeur } ou { erreur, genre }. */
export const appeler = (...cas) => pont({ cas: cas.map(([nom, ...args]) => ({ module: nom.split(".")[0], fonction: nom.split(".")[1], args })) });
/** Rend la valeur, ou explique l'erreur. */
export const valeur = (resultat, cas) => {
  if ("erreur" in resultat) throw new Error(`${cas} : ${resultat.erreur}.`);
  return resultat.valeur;
};
export const testerVersions = (tests, module, versions) => pont({ tests, module, versions });
