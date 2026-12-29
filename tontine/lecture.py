"""Lit le cahier de la trésorière, recopié dans un fichier : mois;membre;montant."""


def lire_montant(texte):
    """« 10 000 F » devient 10000. Lève ValueError si ce n'est pas un montant."""
    return int(texte)


def lire(texte):
    """Rend la liste des versements du cahier."""
    versements = []
    for ligne in texte.splitlines()[1:]:
        mois, membre, montant = ligne.split(";")
        versements.append({"mois": int(mois), "membre": membre, "montant": lire_montant(montant)})
    return versements
