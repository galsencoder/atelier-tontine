// npm start : ouvre l'atelier. Corrige à chaque enregistrement et prévient la page.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, sep } from "node:path";
import { empreinte, RACINE } from "./depot.js";
import { ETAPES } from "./etapes.js";
import { MISSION } from "./mission.js";
import { verifier } from "./moteur.js";

const PORT = Number(process.env.PORT) || 4321;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const DOSSIERS = { ...(MISSION.direct.page && { "/direct/": join(RACINE, MISSION.direct.page) }), "/": join(RACINE, "atelier/page") };

const pages = new Set();
let bilan = null;
const envoyer = (reponse) => reponse.write(`data: ${JSON.stringify(bilan)}\n\n`);

let enCours = false;
let encore = false;
async function corriger() {
  if (enCours) return void (encore = true);
  enCours = true;
  do {
    encore = false;
    bilan = { ...(await verifier()), le: Date.now() };
    for (const page of pages) envoyer(page);
  } while (encore);
  enCours = false;
}

const serveur = createServer((demande, reponse) => {
  const { pathname } = new URL(demande.url, "http://atelier");
  if (demande.method !== "GET") return reponse.writeHead(405).end();
  if (pathname === "/etapes") {
    reponse.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    return reponse.end(JSON.stringify({ etapes: ETAPES, mission: { nom: MISSION.nom, direct: MISSION.direct, fin: MISSION.fin } }));
  }
  if (pathname === "/suivi") {
    reponse.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
    pages.add(reponse);
    demande.on("close", () => pages.delete(reponse));
    return void (bilan ? envoyer(reponse) : reponse.write(": attente\n\n"));
  }
  const base = Object.keys(DOSSIERS).find((prefixe) => pathname.startsWith(prefixe));
  let chemin;
  try {
    chemin = join(DOSSIERS[base], decodeURIComponent(pathname.slice(base.length)) || "index.html");
  } catch {
    return reponse.writeHead(400).end();
  }
  const fichier = chemin.startsWith(DOSSIERS[base] + sep) && !chemin.includes("\0") && statSync(chemin, { throwIfNoEntry: false });
  if (!fichier || !fichier.isFile()) return reponse.writeHead(404).end();
  reponse.writeHead(200, { "content-type": `${TYPES[extname(chemin)] ?? "text/plain"}; charset=utf-8`, "cache-control": "no-store" });
  createReadStream(chemin).pipe(reponse);
});

serveur.on("error", (erreur) => {
  if (erreur.code !== "EADDRINUSE") throw erreur;
  console.log(`\nLe port ${PORT} est déjà pris. L'atelier est sans doute déjà ouvert : http://localhost:${PORT}\n`);
});

serveur.listen(PORT, "127.0.0.1", () => {
  console.log(`\nL'atelier est ouvert : http://localhost:${PORT}\nGardez ce terminal ouvert et tapez vos commandes dans un autre terminal : « bash » à droite, ou le bouton +.\n`);
  // Regarder les dates des fichiers marche partout, y compris dans un conteneur.
  const etat = empreinte();
  let avant = etat();
  setInterval(() => {
    const maintenant = etat();
    if (maintenant === avant) return;
    avant = maintenant;
    corriger();
  }, 500);
  // Garde la liaison ouverte à travers le relais de Codespaces.
  setInterval(() => { for (const page of pages) page.write(": présent\n\n"); }, 20000);
  corriger();
});
