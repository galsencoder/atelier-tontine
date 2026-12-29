"""Appelle les fonctions de l'élève et rend les résultats en JSON. Ce que son code affiche part dans la console."""
import contextlib, importlib, io, json, os, sys, traceback, types, unittest

sys.dont_write_bytecode = True
DOSSIER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1])
sys.path.insert(0, DOSSIER)
demande = json.load(sys.stdin)


def expliquer(erreur):
    if isinstance(erreur, SyntaxError):
        return f"faute d'écriture dans {os.path.basename(erreur.filename or '')}, ligne {erreur.lineno} : {erreur.msg}"
    lignes = [c for c in traceback.extract_tb(erreur.__traceback__) if c.filename.startswith(DOSSIER)]
    ou = f" ({os.path.basename(lignes[-1].filename)}, ligne {lignes[-1].lineno})" if lignes else ""
    return f"{type(erreur).__name__} : {erreur}{ou}"


def appeler(cas):
    try:
        fonction = getattr(importlib.import_module(cas["module"]), cas["fonction"], None)
        if fonction is None:
            return {"erreur": f"la fonction {cas['fonction']} n'existe pas dans {cas['module']}.py", "genre": "Absente"}
        return {"valeur": json.loads(json.dumps(fonction(*cas["args"]), default=str))}
    except BaseException as erreur:
        return {"erreur": expliquer(erreur), "genre": type(erreur).__name__}


def tester(versions):
    """Lance les tests de l'élève contre plusieurs versions du module : combien de tests, combien d'échecs."""
    resultats = []
    for source in versions:
        module = types.ModuleType(demande["module"])
        sys.modules[demande["module"]] = module
        exec(compile(source, demande["module"] + ".py", "exec"), module.__dict__)
        sys.modules.pop(demande["tests"], None)
        try:
            suite = unittest.defaultTestLoader.loadTestsFromModule(importlib.import_module(demande["tests"]))
            bilan = unittest.TextTestRunner(stream=io.StringIO()).run(suite)
            soucis = bilan.failures + bilan.errors
            resultats.append({"tests": bilan.testsRun, "rates": len(soucis), "detail": soucis[0][1].strip().splitlines()[-1] if soucis else ""})
        except BaseException as erreur:
            resultats.append({"tests": 0, "rates": 0, "erreur": expliquer(erreur)})
    return resultats


with contextlib.redirect_stdout(sys.stderr):
    reponse = tester(demande["versions"]) if "versions" in demande else [appeler(cas) for cas in demande["cas"]]
print(json.dumps(reponse))
