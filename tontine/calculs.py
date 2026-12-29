"""Les règles de la tontine. Un versement : {"mois": 3, "membre": "Awa", "montant": 10000}."""

COTISATION = 10_000


def total(versements):
    """Somme de tous les versements."""
    somme = 0
    for i in range(1, len(versements)):
        somme += versements[i]["montant"]
    return somme


def penalite(jours):
    """Pénalité selon les jours de retard : rien jusqu'à 3 jours, 500 F jusqu'à 10 jours, 1 000 F ensuite."""
    if jours <= 3:
        return 0
    if jours <= 10:
        return 500
    return 1000


def beneficiaire(membres, mois):
    """Le membre qui reçoit la cagnotte ce mois-là. Le mois 1 est celui du premier membre."""
    return membres[mois]


def retardataires(membres, versements, mois):
    """Les membres qui n'ont pas versé toute leur cotisation ce mois-là, dans l'ordre de la liste."""
    # À écrire.
    return []
