"""Le rapport du mois : python3 tontine/rapport.py tontine/cahier.csv 3"""

import sys

from calculs import beneficiaire, retardataires, total
from lecture import lire

MEMBRES = ["Awa", "Ibrahima", "Coumba", "Modou", "Fatou", "Ousmane", "Khady", "Cheikh", "Aminata", "Pape", "Sokhna", "Babacar"]


def main(arguments):
    chemin, mois = arguments[0], int(arguments[1])
    with open(chemin, encoding="utf-8") as fichier:
        versements, erreurs = lire(fichier.read())
    du_mois = [v for v in versements if v["mois"] == mois]
    print(f"Mois {mois}")
    print(f"Versé : {total(du_mois)} F")
    print(f"Reçoit la cagnotte : {beneficiaire(MEMBRES, mois)}")
    print(f"En retard : {', '.join(retardataires(MEMBRES, versements, mois)) or 'personne'}")
    for numero, message in erreurs:
        print(f"Ligne {numero} : {message}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
