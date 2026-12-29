import { fork } from "node:child_process";
import { join } from "node:path";
import { BRANCHE, adresseGitHub, RACINE } from "./depot.js";
import { ETAPES } from "./etapes.js";
import { MISSION } from "./mission.js";

const DELAI = MISSION.delai ?? 10000;

/** Rend { index, controles, console, direct, fini }. `index` est la première étape qui ne passe pas. */
export async function verifier() {
  const bilan = await new Promise((rendre) => {
    const enfant = fork(join(RACINE, "atelier/juge.js"), { cwd: RACINE, silent: true, execArgv: ["--disable-warning=ExperimentalWarning"] });
    let resultat = null;
    let sortie = "";
    let arrete = false;
    const noter = (morceau) => { if (sortie.length < 4000) sortie += morceau; };
    enfant.stdout.on("data", noter);
    enfant.stderr.on("data", noter);
    const minuteur = setTimeout(() => { arrete = true; enfant.kill("SIGKILL"); }, DELAI);
    enfant.on("message", (message) => { resultat = message; });
    enfant.on("close", () => {
      clearTimeout(minuteur);
      const message = arrete ? "Votre code tourne sans s'arrêter. Cherchez une boucle qui ne finit jamais." : "Le code s'est arrêté avant la fin. Lisez le message affiché dans la console.";
      rendre({ ...(resultat ?? { index: null, controles: [{ titre: "Le code se lance", reussi: false, message }] }), console: sortie.slice(0, 4000) });
    });
  });
  // Une étape peut préparer quelque chose avant de commencer, comme le travail d'une collègue.
  await ETAPES[bilan.index]?.preparer?.();
  const adresse = adresseGitHub();
  return { ...bilan, fini: bilan.index === ETAPES.length, depot: adresse, pull: adresse && `${adresse}/compare/main...${BRANCHE}?expand=1`, actions: adresse && `${adresse}/actions` };
}
