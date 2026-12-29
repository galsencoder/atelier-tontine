// Ce que l'atelier lit dans Git. Rien ici ne change le travail de l'élève.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MISSION } from "./mission.js";

export const RACINE = dirname(dirname(fileURLToPath(import.meta.url)));
export const { branche: BRANCHE, dossier: DOSSIER } = MISSION;

/** Lance git et rend sa réponse, ou null s'il refuse. */
export function git(args, options = {}) {
  try {
    return execFileSync("git", args, { cwd: RACINE, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], ...options }).trim();
  } catch {
    return null;
  }
}

export const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8").replaceAll("\r", "");
export const existe = (ref) => git(["rev-parse", "--verify", "--quiet", ref]) !== null;
/** Vrai si `ancien` fait partie de l'historique de `recent`. */
export const contient = (recent, ancien) => existe(ancien) && existe(recent) && git(["merge-base", "--is-ancestor", ancien, recent]) !== null;

export const surGitHub = process.env.GITHUB_ACTIONS === "true";
export const branche = () => (surGitHub ? process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME : git(["branch", "--show-current"])) || "";

/** Les commits de l'élève : ni le commit de départ, ni les fusions, ni ceux d'un collègue de la mission. */
export const commits = (chemin = DOSSIER) =>
  (git(["log", "--no-merges", "--min-parents=1", "--format=%ae%x09%s", "HEAD", "--", chemin]) ?? "")
    .split("\n")
    .filter((ligne) => ligne && !ligne.split("\t")[0].endsWith("@equipe.invalid"))
    .map((ligne) => ligne.split("\t").slice(1).join("\t"));
/** La mission est finie et sa pull request a été fusionnée dans main. */
export const missionFusionnee = () => branche() === "main" && commits().length > 0 && contient("HEAD", `origin/${BRANCHE}`);

/** Fichiers où travaille l'élève, sans ce que les outils fabriquent. */
const IGNORES = new Set(["target", "__pycache__", "node_modules"]);
export const fichiers = (dossier = DOSSIER) =>
  readdirSync(join(RACINE, dossier), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (IGNORES.has(e.name) ? [] : fichiers(`${dossier}/${e.name}`)) : [`${dossier}/${e.name}`]));

const MARQUES = /^(<{7} |={7}$|>{7} )/m;
export const enConflit = () => Boolean(MISSION.conflit) && fichiers().some((f) => MARQUES.test(lire(f)));
export const fusionEnCours = () => existe("MERGE_HEAD");

/** L'adresse du dépôt sur GitHub, ou null. */
export function adresseGitHub() {
  const m = (git(["remote", "get-url", "origin"]) ?? "").match(/github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m && `https://github.com/${m[1]}/${m[2]}`;
}

/** Change dès qu'un fichier de l'élève ou l'état de Git change. */
export function empreinte() {
  const dossier = git(["rev-parse", "--absolute-git-dir"]);
  const suivis = dossier ? ["HEAD", "index", "logs/HEAD", "MERGE_HEAD", "packed-refs", `refs/heads/${BRANCHE}`, `refs/remotes/origin/${BRANCHE}`, "config"].map((f) => join(dossier, f)) : [];
  return () =>
    [...fichiers().map((f) => join(RACINE, f)), ...suivis]
      .map((f) => {
        const s = statSync(f, { throwIfNoEntry: false });
        return s ? `${f}/${s.mtimeMs}/${s.size}` : "-";
      })
      .join(" ");
}
