// Les étapes de la mission. `verifier` reçoit l'outil `o` : o.controle(titre, fonction).
import { lire } from "./depot.js";
import { egal, enregistre, exiger, livrer, prendreTicket } from "./outils.js";
import { appeler, python, testerVersions, valeur } from "./python.js";

const NDEYE = { nom: "Ndèye", role: "Trésorière de la tontine" };
const SAMBA = { nom: "Samba", role: "Développeur, bénévole" };

const v = (mois, membre, montant) => ({ mois, membre, montant });
/** Contrôle une valeur rendue par une fonction de l'élève. */
const rend = (o, titre, resultat, attendu, cas) => o.controle(titre, () => egal(valeur(resultat, cas), attendu, cas));

const PENALITE = `def penalite(jours):
    if jours <= 3:
        return 0
    if jours <= 10:
        return 500
    return 1000
`;
/** Des versions fausses : les tests de l'élève doivent toutes les attraper. */
const FAUSSES = [
  ["Une version qui oublie le 3e jour", PENALITE.replace("<= 3", "< 3")],
  ["Une version qui oublie le 10e jour", PENALITE.replace("<= 10", "< 10")],
  ["Une version qui ne dépasse jamais 500 F", PENALITE.replace("1000", "500")],
  ["Une version qui punit ceux qui paient en avance", PENALITE.replace("    if jours <= 3", "    jours = abs(jours)\n    if jours <= 3")],
];

export const ETAPES = [
  prendreTicket(SAMBA, ["Bienvenue ! La tontine Natt Bi a un programme pour ses comptes, écrit un soir et jamais vérifié. Ndèye n'a plus confiance. Je vous le confie."]),
  {
    id: "total",
    titre: "Retrouver l'argent perdu",
    competence: "Reproduire et corriger un bug",
    qui: NDEYE,
    message: ["Au mois 1, tout le monde a payé : je dois avoir 120 000 F. J'ai compté les billets deux fois. Le programme m'en annonce moins, il oublie quelqu'un !"],
    taches: ["Lisez la fonction `total`, ligne par ligne.", "Corrigez, puis enregistrez avec Ctrl + S."],
    fichier: "tontine/calculs.py",
    aide: ["Une liste Python commence à la position 0. Par où commence la boucle ?", "En Python, on n'a pas besoin des positions : `for versement in versements:` parcourt tout."],
    verifier(o) {
      const [un, trois, vide] = appeler(["calculs.total", [v(1, "Awa", 10000)]], ["calculs.total", [v(1, "Awa", 10000), v(1, "Modou", 7500), v(1, "Pape", 2500)]], ["calculs.total", []]);
      rend(o, "Un seul versement", un, 10000, "Awa verse 10 000 F");
      rend(o, "Trois versements", trois, 20000, "10 000 + 7 500 + 2 500 F");
      rend(o, "Aucun versement", vide, 0, "Une liste vide");
    },
  },
  {
    id: "montants",
    titre: "Accepter l'écriture des gens",
    competence: "Nettoyer des données saisies à la main",
    qui: NDEYE,
    message: ["Dans mon cahier, j'écris parfois « 10 000 », parfois « 10 000 F » ou « 10 000 FCFA ». Le programme s'arrête dès qu'il voit un espace.", "Mais attention : un montant négatif ou écrit en lettres, c'est une erreur. Je préfère le savoir."],
    taches: ["Complétez `lire_montant` : elle accepte ces écritures.", "Pour tout le reste, elle lève `ValueError` avec un message clair."],
    fichier: "tontine/lecture.py",
    aide: [
      "`texte.replace(\" \", \"\")` retire les espaces. `removesuffix(\"F\")` retire un F à la fin.",
      "Retirez « FCFA » avant « F », sinon il restera « FCFA » sans son dernier A.",
      "Les tableurs écrivent souvent un espace spécial, \"\\u00a0\". `\"\".join(texte.split())` retire toutes les sortes d'espaces.",
    ],
    verifier(o) {
      const bons = [["10000", 10000], ["10 000", 10000], [" 10 000 F ", 10000], ["7 500 FCFA", 7500], ["10\u00a0000\u202fF", 10000]];
      const mauvais = ["dix mille", "", "-10000", "0"];
      const r = appeler(...[...bons.map(([t]) => t), ...mauvais].map((t) => ["lecture.lire_montant", t]));
      o.controle("Les écritures simples", () => [0, 1].forEach((i) => egal(valeur(r[i], `« ${bons[i][0]} »`), bons[i][1], `« ${bons[i][0]} »`)));
      o.controle("Avec F ou FCFA", () => [2, 3].forEach((i) => egal(valeur(r[i], `« ${bons[i][0].trim()} »`), bons[i][1], `« ${bons[i][0].trim()} »`)));
      o.controle("Avec les espaces des tableurs", () => egal(valeur(r[4], "Un montant copié d'un tableur"), 10000, "Un montant copié d'un tableur"));
      mauvais.forEach((texte, i) =>
        o.controle(texte ? `« ${texte} » est refusé` : "Un montant vide est refusé", () => {
          const { genre, valeur: recu, erreur } = r[bons.length + i];
          exiger(genre, `« ${texte} » a donné ${recu}. Il faut lever ValueError.`);
          exiger(genre === "ValueError", `Il faut lever ValueError. Reçu : ${erreur}.`);
        }));
    },
  },
  {
    id: "erreurs",
    titre: "Ne rien cacher, ne rien bloquer",
    competence: "Traiter les erreurs sans perdre de données",
    qui: SAMBA,
    message: ["Une seule ligne fausse et tout le rapport s'arrête. L'autre extrême serait pire : ignorer la ligne en silence, et perdre 10 000 F sans le dire.", "La bonne solution : garder les bonnes lignes, et rendre la liste des mauvaises."],
    taches: [
      "Changez `lire` : elle rend maintenant deux listes, `versements` et `erreurs`.",
      "Une erreur est un couple : le numéro de la ligne dans le fichier, et un message. L'en-tête est la ligne 1.",
      "Une ligne vide n'est pas une erreur : passez-la.",
      "Enregistrez votre travail dans un commit.",
    ],
    fichier: "tontine/lecture.py",
    commande: 'git add tontine\ngit commit -m "Signale les lignes illisibles du cahier"',
    aide: [
      "`for numero, ligne in enumerate(lignes, start=1):` donne le numéro de chaque ligne.",
      "Mettez le travail d'une ligne dans `try`, puis `except ValueError as erreur:` ajoute `(numero, str(erreur))` à la liste.",
      "Une ligne à laquelle il manque un morceau lève aussi ValueError, pendant la séparation en trois.",
      "Le dernier mot de la fonction : `return versements, erreurs`.",
    ],
    verifier(o) {
      const texte = "mois;membre;montant\n1;Awa;10 000 F\n1;Modou;dix mille\n\n1;Pape\n1;Khady;5000\n";
      const [r, propre] = appeler(["lecture.lire", texte], ["lecture.lire", "mois;membre;montant\n2;Awa;10000\n"]);
      const lu = () => {
        const recu = valeur(r, "Un cahier avec deux lignes fausses");
        exiger(Array.isArray(recu) && recu.length === 2 && recu.every(Array.isArray), "La fonction doit rendre deux listes : return versements, erreurs.");
        return recu;
      };
      o.controle("Les bonnes lignes sont gardées", () => egal(lu()[0], [v(1, "Awa", 10000), v(1, "Khady", 5000)], "Les versements"));
      o.controle("Les lignes fausses sont signalées, avec leur numéro", () => egal(lu()[1].map(([n]) => n), [3, 5], "Les numéros de ligne"));
      o.controle("Chaque erreur a un message", () => exiger(lu()[1].every((e) => typeof e[1] === "string" && e[1].length > 5), "Chaque erreur doit être un couple (numéro, message)."));
      o.controle("Un cahier propre n'a aucune erreur", () => egal(valeur(propre, "Un cahier propre"), [[v(2, "Awa", 10000)], []], "Un cahier propre"));
      enregistre(o, "tontine/lecture.py", "Signale les lignes illisibles du cahier");
    },
  },
  {
    id: "tests",
    titre: "Écrire des tests qui attrapent les erreurs",
    competence: "Écrire des tests utiles",
    qui: SAMBA,
    message: [
      "La fonction `penalite` est juste. Mais demain, quelqu'un la changera. Seuls des tests nous préviendront s'il se trompe.",
      "Je vais vérifier vos tests d'une façon spéciale : je remplace `penalite` par des versions fausses. Vos tests doivent **échouer** à chaque fois. S'ils passent, ils ne servent à rien.",
    ],
    taches: ["Relisez la règle dans `calculs.py`, sans rien y changer.", "Ajoutez des tests dans `test_calculs.py` : pensez aux jours où la règle change."],
    fichier: "tontine/test_calculs.py",
    commande: "python3 -m unittest discover -s tontine",
    aide: [
      "Testez chaque frontière des deux côtés : 3 et 4 jours, 10 et 11 jours.",
      "Un paiement en avance donne un nombre de jours négatif, comme -5. Quelle pénalité mérite-t-il ?",
      "Chaque test est une méthode dont le nom commence par `test_`.",
    ],
    verifier(o) {
      const [juste, ...fausses] = testerVersions("test_calculs", "calculs", [PENALITE, ...FAUSSES.map(([, source]) => source)]);
      const passe = o.controle("Vos tests passent avec la bonne version", () => {
        exiger(!juste.erreur, `Vos tests ne se lancent pas : ${juste.erreur}. Seule penalite peut être importée ici.`);
        exiger(juste.tests > 0, "Aucun test trouvé. Le nom d'un test commence par test_.");
        exiger(!juste.rates, `Un test échoue alors que la fonction est juste : ${juste.detail}`);
      });
      if (passe) FAUSSES.forEach(([titre], i) => o.controle(`${titre} est attrapée`, () => exiger(fausses[i].rates > 0, "Vos tests passent quand même. Quel cas manque ?")));
    },
  },
  {
    id: "tour",
    titre: "À qui le tour ?",
    competence: "Traiter les bords d'une liste",
    qui: NDEYE,
    message: ["Le mois 1, c'est le tour d'Awa, la première de la liste. Le programme annonce Ibrahima !", "Et après douze mois, on recommence au début : le mois 13, c'est encore Awa. Là, le programme s'arrête."],
    taches: ["Corrigez `beneficiaire` pour ces deux cas."],
    fichier: "tontine/calculs.py",
    aide: ["Le mois 1 correspond à la position 0. Quel calcul fait passer de l'un à l'autre ?", "Le reste d'une division fait tourner en rond : `(mois - 1) % len(membres)`."],
    verifier(o) {
      const noms = ["Awa", "Modou", "Pape"];
      const r = appeler(...[1, 3, 4, 8].map((mois) => ["calculs.beneficiaire", noms, mois]));
      rend(o, "Le premier mois", r[0], "Awa", "Mois 1, avec trois membres");
      rend(o, "Le dernier du premier tour", r[1], "Pape", "Mois 3, avec trois membres");
      rend(o, "Le tour recommence", r[2], "Awa", "Mois 4, avec trois membres");
      rend(o, "Bien plus tard", r[3], "Modou", "Mois 8, avec trois membres");
    },
  },
  {
    id: "retards",
    titre: "Trouver les retards",
    competence: "Regrouper et comparer des données",
    qui: NDEYE,
    message: ["Dites-moi qui n'a pas tout payé pour un mois donné. La cotisation est de 10 000 F.", "Fatou paie souvent en deux fois 5 000 F : elle est en règle. Et celui qui n'a rien versé du tout n'apparaît pas dans le cahier, mais il est bien en retard !"],
    taches: ["Écrivez `retardataires`.", "Rendez les noms dans l'ordre de la liste des membres.", "Faites un commit de vos deux fichiers."],
    fichier: "tontine/calculs.py",
    commande: 'git add tontine\ngit commit -m "Trouve les membres en retard de paiement"',
    aide: [
      "Commencez par calculer ce que chaque membre a versé ce mois-là, dans un dictionnaire.",
      "`verse = {membre: 0 for membre in membres}` donne une place à chacun, même à celui qui n'a rien payé.",
      "Le cahier peut contenir quelqu'un qui n'est pas membre : `if versement[\"membre\"] in verse` évite un KeyError.",
      "Servez-vous de COTISATION, plutôt que d'écrire 10000 une deuxième fois.",
    ],
    verifier(o) {
      const noms = ["Awa", "Fatou", "Modou", "Pape"];
      const cahier = [v(1, "Fatou", 5000), v(2, "Modou", 10000), v(1, "Fatou", 5000), v(1, "Pape", 7500), v(1, "Awa", 10000)];
      const r = appeler(["calculs.retardataires", noms, cahier, 1], ["calculs.retardataires", noms, [], 1], ["calculs.retardataires", ["Awa"], [v(1, "Awa", 12000), v(1, "Inconnu", 500)], 1]);
      o.controle("Payer en deux fois, c'est payer", () => exiger(!valeur(r[0], "Le mois 1").includes("Fatou"), "Fatou a versé deux fois 5 000 F : elle est en règle."));
      o.controle("Ne rien verser, c'est être en retard", () => exiger(valeur(r[0], "Le mois 1").includes("Modou"), "Modou n'a payé que le mois 2 : il est en retard pour le mois 1."));
      rend(o, "La liste complète, dans l'ordre", r[0], ["Modou", "Pape"], "Le mois 1");
      rend(o, "Personne n'a encore payé", r[1], noms, "Un cahier vide");
      rend(o, "Trop payer n'est pas être en retard, un inconnu ne bloque rien", r[2], [], "Awa verse 12 000 F");
      enregistre(o, "tontine/calculs.py", "Trouve les membres en retard de paiement");
      enregistre(o, "tontine/test_calculs.py", "Teste les frontières de la pénalité");
    },
  },
  {
    id: "programme",
    titre: "Un programme qui parle clairement",
    competence: "Écrire un outil en ligne de commande",
    qui: SAMBA,
    message: [
      "Ndèye s'est trompée dans le nom du fichier. Elle a reçu douze lignes d'anglais et elle a cru avoir tout cassé.",
      "Un bon outil dit ce qui ne va pas en une phrase, sur la sortie d'erreur, et rend le code 2. Les autres programmes savent ainsi qu'il a échoué.",
    ],
    taches: ["Dans `main`, traitez trois cas : fichier introuvable, mois qui n'est pas un nombre, arguments manquants.", "Affichez le message avec `print(message, file=sys.stderr)`, puis `return 2`."],
    fichier: "tontine/rapport.py",
    commande: "python3 tontine/rapport.py oubli.csv 1\necho $?",
    aide: [
      "`if len(arguments) != 2:` tout au début, avec un rappel de l'utilisation.",
      "Ouvrir un fichier absent lève FileNotFoundError. Lire « mars » avec int lève ValueError.",
      "Gardez dans le `try` seulement la ligne qui peut échouer : sinon, vous risquez de cacher un vrai bug.",
    ],
    verifier(o) {
      const essai = (...args) => python(["tontine/rapport.py", ...args]);
      const clair = (args, cas) => {
        const { code, sortie, erreur } = essai(...args);
        exiger(!/Traceback/.test(erreur), `${cas} : le programme montre encore une erreur Python complète.`);
        exiger(code === 2, `${cas} : le code de fin doit être 2. Reçu : ${code}.`);
        exiger(erreur.trim(), `${cas} : aucun message sur la sortie d'erreur (file=sys.stderr).`);
        exiger(!sortie.trim(), `${cas} : le message doit aller sur la sortie d'erreur, pas sur la sortie normale.`);
      };
      o.controle("Le rapport du mois 1 est juste", () => {
        const { code, sortie, erreur } = essai("tontine/cahier.csv", "1");
        exiger(code === 0, `Le programme s'est arrêté : ${erreur.trim().split("\n").at(-1)}`);
        for (const attendu of ["120000", "Awa", "personne"]) exiger(sortie.includes(attendu), `« ${attendu} » manque dans le rapport du mois 1.`);
      });
      o.controle("Le rapport du mois 2 signale les lignes 17, 23 et 25", () => {
        const { sortie } = essai("tontine/cahier.csv", "2");
        for (const n of [17, 23, 25]) exiger(sortie.includes(`Ligne ${n} `), `La ligne ${n} n'est pas signalée.`);
      });
      o.controle("Un fichier introuvable", () => clair(["oubli.csv", "1"], "Fichier introuvable"));
      o.controle("Un mois écrit en lettres", () => clair(["tontine/cahier.csv", "mars"], "Mois en lettres"));
      o.controle("Des arguments manquants", () => clair([], "Aucun argument"));
      o.controle("Aucune erreur n'est cachée", () => exiger(!/except\s*:|except\s+(Base)?Exception\b/.test(lire("tontine/rapport.py")), "`except:` ou `except Exception` attrape aussi les vrais bugs. Nommez l'erreur attendue."));
    },
  },
  livrer(SAMBA, ["Les comptes sont justes, les erreurs se voient et vos tests protègent la suite. Envoyez votre travail sur GitHub."]),
];
