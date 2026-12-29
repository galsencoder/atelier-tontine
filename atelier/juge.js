// Vérifie les étapes dans l'ordre et s'arrête à la première qui ne passe pas.
// Lancé dans un processus à part : le code de l'élève peut boucler ou planter sans arrêter l'atelier.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { enConflit, RACINE } from "./depot.js";
import { ETAPES } from "./etapes.js";
import { MISSION } from "./mission.js";

async function juger(etape) {
  const controles = [];
  const o = {
    controle(titre, fonction) {
      try {
        fonction();
        controles.push({ titre, reussi: true });
        return true;
      } catch (erreur) {
        controles.push({ titre, reussi: false, message: erreur?.message ?? String(erreur) });
        return false;
      }
    },
    importer: (chemin) =>
      import(pathToFileURL(join(RACINE, chemin)).href).catch((erreur) => {
        const syntaxe = erreur instanceof SyntaxError;
        throw new Error(syntaxe ? `Le code contient une faute d'écriture : ${erreur.message}. Regardez les traits rouges dans l'éditeur.` : erreur.message);
      }),
  };
  try {
    await etape.verifier(o);
  } catch (erreur) {
    controles.push({ titre: "Le code se lance", reussi: false, message: erreur.message });
  }
  return controles;
}

const conflit = enConflit();
let bilan;
if (conflit) {
  // Pendant un conflit, les fichiers ne se lancent pas : on juge directement cette étape.
  const index = ETAPES.findIndex(({ id }) => id === "conflit");
  bilan = { index, controles: await juger(ETAPES[index]) };
} else {
  for (const [index, etape] of ETAPES.entries()) {
    bilan = { index, controles: await juger(etape) };
    if (bilan.controles.some(({ reussi }) => !reussi)) break;
    bilan = { index: index + 1, controles: [] };
  }
}
if (MISSION.direct.fonction) {
  try {
    bilan.direct = await (await import("./direct.js")).direct(bilan.index);
  } catch (erreur) {
    bilan.direct = [{ titre: "Votre code ne se lance pas", texte: erreur.message }];
  }
}
process.send(bilan, () => process.exit(0));
