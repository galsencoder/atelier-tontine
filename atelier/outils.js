// Les outils des étapes : lancer un programme, comparer, contrôler Git.
import { spawnSync } from "node:child_process";
import { BRANCHE, branche, commits, contient, DOSSIER, existe, git, missionFusionnee, RACINE, surGitHub } from "./depot.js";
import { MISSION } from "./mission.js";

export const exiger = (vrai, message) => {
  if (!vrai) throw new Error(message);
};
const montrer = (valeur) => (typeof valeur === "string" ? `« ${valeur} »` : JSON.stringify(valeur));
/** Compare deux valeurs simples, listes ou objets, et explique la différence. */
export const egal = (recu, attendu, cas) => exiger(JSON.stringify(recu) === JSON.stringify(attendu), `${cas} : attendu ${montrer(attendu)}, reçu ${montrer(recu)}.`);

/** Lance un programme et attend sa fin. */
export function lancer(programme, args, { entree = "", delai = 8000, ...options } = {}) {
  const r = spawnSync(programme, args, { cwd: RACINE, encoding: "utf8", input: entree, timeout: delai, maxBuffer: 20e6, ...options });
  if (r.error?.code === "ENOENT") throw new Error(`Le programme ${programme} n'est pas installé sur cette machine.`);
  if (r.error?.code === "ETIMEDOUT") throw new Error("Le programme tourne sans s'arrêter, ou il est beaucoup trop lent.");
  return { code: r.status, sortie: (r.stdout ?? "").replaceAll("\r", ""), erreur: (r.stderr ?? "").replaceAll("\r", "") };
}

const VAGUES = /^(update|maj|modif\w*|test|fix|corrections?|wip|commit|ok|changes?|changements?)\W*$/i;
/** Le changement d'un fichier est dans un commit, avec un message clair. */
export const enregistre = (o, chemin, exemple) =>
  o.controle(`${chemin} est enregistré dans un commit, avec un message clair`, () => {
    const messages = commits(chemin);
    exiger(messages.length, `Aucun commit ne contient encore votre changement de ${chemin}.`);
    exiger(
      messages.some((m) => m.length >= 12 && !VAGUES.test(m)),
      `Le message « ${messages[0]} » ne dit pas ce qui change. Essayez : git commit --amend -m "${exemple}"`,
    );
  });

/** Première étape de toutes les missions. */
export const prendreTicket = (qui, message) => ({
  id: "branche",
  titre: "Prendre le ticket",
  competence: "Créer une branche Git",
  qui,
  message: [...message, "Ici, personne ne travaille directement sur `main`, la version que tout le monde utilise. Créez d'abord votre branche."],
  taches: ["Dans le panneau Terminal, cliquez sur `bash`. S'il n'y est pas, ouvrez un second terminal avec le bouton +.", "Tapez la commande, puis Entrée."],
  commande: `git switch -c ${BRANCHE}`,
  aide: ["Une branche est votre copie de travail. Les autres ne voient rien tant qu'elle n'est pas fusionnée.", `Vous avez choisi un autre nom ? Renommez la branche : git branch -m ${BRANCHE}`],
  verifier: (o) =>
    o.controle(`Vous êtes sur la branche ${BRANCHE}`, () => {
      const ici = branche();
      exiger(ici === BRANCHE || missionFusionnee(), ici ? `Vous êtes sur « ${ici} ».` : "Git ne trouve pas de branche ici.");
    }),
});

/** Dernière étape de toutes les missions. */
export const livrer = (qui, message) => ({
  id: "envoi",
  titre: "Livrer",
  competence: "Livrer son travail sur GitHub",
  qui,
  message: [...message, "Sur GitHub, toutes les vérifications seront refaites sur une machine neuve. C'est ce que font les entreprises avant chaque mise en ligne."],
  taches: ["Enregistrez ce qui reste dans un commit.", "Envoyez votre branche."],
  commande: `git status\ngit push -u origin ${BRANCHE}`,
  aide: ["Il reste un fichier non enregistré ? git status le montre. Faites un commit, puis envoyez.", "GitHub refuse ? Vérifiez que vous travaillez bien dans votre copie du projet, pas dans l'original."],
  verifier(o) {
    o.controle("Tout est enregistré dans un commit", () => {
      const reste = git(["status", "--porcelain", "--", DOSSIER]);
      exiger(!reste, `Pas encore enregistré : ${(reste ?? "").split("\n").map((l) => l.trim().split(/\s+/).pop()).join(", ")}.`);
    });
    o.controle("Votre branche est sur GitHub, à jour", () => {
      if (surGitHub || missionFusionnee()) return;
      exiger(existe(`origin/${BRANCHE}`), "La branche n'a pas encore été envoyée.");
      exiger(contient(`origin/${BRANCHE}`, "HEAD"), "Vos derniers commits ne sont pas encore envoyés.");
    });
  },
});

export const NOM = MISSION.nom;
