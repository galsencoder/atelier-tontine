// npm run verifier : la correction dans le terminal. Avec --tout, échoue tant que la mission n'est pas finie (utilisé par GitHub).
import { appendFileSync } from "node:fs";
import { ETAPES } from "./etapes.js";
import { MISSION } from "./mission.js";
import { verifier } from "./moteur.js";

const { index, controles, console: sortie, fini } = await verifier();
const lignes = [];
if (fini) lignes.push(`Mission réussie : les ${ETAPES.length} étapes passent.`);
else {
  lignes.push(index === null ? "Le code ne se lance pas." : `Étape ${index + 1} sur ${ETAPES.length} : ${ETAPES[index].titre}`, "");
  for (const { titre, reussi, message } of controles) {
    lignes.push(`  ${reussi ? "Réussi  " : "À revoir"}  ${titre}`);
    if (!reussi) lignes.push(`            ${message}`);
  }
  if (sortie) lignes.push("", "Affiché par votre code :", sortie.trimEnd());
}
console.log(`\n${lignes.join("\n")}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const faites = index ?? 0;
  const tableau = ETAPES.map(({ titre }, i) => `| ${i + 1} | ${titre} | ${i < faites ? "Réussie" : "À faire"} |`);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Galsen Code : ${MISSION.nom}\n\n| Étape | Titre | Résultat |\n|---|---|---|\n${tableau.join("\n")}\n`);
}
if (process.argv.includes("--tout") && !fini) process.exitCode = 1;
