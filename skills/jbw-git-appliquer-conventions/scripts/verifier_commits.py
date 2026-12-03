#!/usr/bin/env python3
"""Vérifie les messages de commit d'une plage selon les conventions Git du skill.

Utilisation :
  python3 verifier_commits.py --depuis <revision> [--depot <chemin>] [--portee <ticket>]
                              [--labels feat,fix,test,refactor,docs,chore]
  --depuis : révision de départ, exclue ; la plage vérifiée est <revision>..HEAD,
             commits de fusion exclus.
  --depot  : dépôt Git à vérifier (répertoire courant par défaut).
  --portee : identifiant du ticket, tel que fourni par l'utilisateur. Avec cette option,
             chaque message doit être « label(TICKET): message » ; sans elle, chaque
             message doit être « label: message », sans portée.
  --labels : labels autorisés, séparés par des virgules.

Code de retour : 0 si tout est conforme, 1 si un message est non conforme,
2 en cas d'erreur d'utilisation ou de Git.
Bibliothèque standard uniquement. Aucune commande ne modifie le dépôt ni ne contacte
un dépôt distant : seules les références distantes déjà connues localement sont lues.
"""
import argparse
import re
import subprocess
import sys

LABELS_PAR_DEFAUT = "feat,fix,test,refactor,docs,chore"
MOTIF_AVEC_PORTEE = re.compile(r"^(?P<label>[a-z]+)\((?P<portee>[^()\s]+)\): (?P<texte>\S.*)$")
MOTIF_SANS_PORTEE = re.compile(r"^(?P<label>[a-z]+): (?P<texte>\S.*)$")
LONGUEUR_CONSEILLEE = 100


class AnalyseurFrancais(argparse.ArgumentParser):
    """Analyseur d'arguments dont les messages d'erreur sont en français."""

    def error(self, message):
        self.print_usage(sys.stderr)
        print(f"ERREUR  argument invalide : {message}", file=sys.stderr)
        sys.exit(2)


def git(depot, *arguments, tolerer_echec=False):
    """Lance une commande Git en lecture et renvoie sa sortie standard."""
    resultat = subprocess.run(
        ["git", "-C", depot, *arguments],
        capture_output=True, text=True, check=False,
    )
    if resultat.returncode != 0:
        if tolerer_echec:
            return None
        raise RuntimeError(resultat.stderr.strip() or f"échec de git {' '.join(arguments)}")
    return resultat.stdout


def verifier_message(sujet, labels, portee_attendue):
    """Renvoie (erreurs, avertissements) pour la première ligne d'un message."""
    erreurs, avertissements = [], []
    motif = MOTIF_AVEC_PORTEE if portee_attendue else MOTIF_SANS_PORTEE
    correspondance = motif.match(sujet)
    if not correspondance:
        if not portee_attendue and MOTIF_AVEC_PORTEE.match(sujet):
            portee = MOTIF_AVEC_PORTEE.match(sujet)["portee"]
            erreurs.append(f"portée « {portee} » inattendue : aucun ticket pour cette session,"
                           " format attendu « label: message »")
        else:
            format_attendu = "« label(TICKET): message »" if portee_attendue else "« label: message »"
            erreurs.append(f"format attendu {format_attendu}")
        return erreurs, avertissements
    if correspondance["label"] not in labels:
        erreurs.append(f"label « {correspondance['label']} » non autorisé ({', '.join(sorted(labels))})")
    if portee_attendue and correspondance["portee"] != portee_attendue:
        erreurs.append(f"portée « {correspondance['portee']} » au lieu de « {portee_attendue} »")
    if correspondance["texte"].rstrip().endswith("."):
        erreurs.append("point final à retirer")
    if len(sujet) > LONGUEUR_CONSEILLEE:
        avertissements.append(f"première ligne de {len(sujet)} caractères ({LONGUEUR_CONSEILLEE} au plus conseillés)")
    return erreurs, avertissements


def principal():
    analyseur = AnalyseurFrancais(
        description="Vérifie les messages de commit d'une plage <revision>..HEAD.",
        add_help=False,
    )
    analyseur.add_argument("-h", "--aide", action="help", help="affiche cette aide et quitte")
    analyseur.add_argument("--depuis", required=True, help="révision de départ, exclue")
    analyseur.add_argument("--depot", default=".", help="chemin du dépôt Git (défaut : répertoire courant)")
    analyseur.add_argument("--portee", help="identifiant du ticket, tel que fourni ; sans cette option,"
                                            " aucun message ne doit avoir de portée")
    analyseur.add_argument("--labels", default=LABELS_PAR_DEFAUT,
                           help=f"labels autorisés, séparés par des virgules (défaut : {LABELS_PAR_DEFAUT})")
    options = analyseur.parse_args()
    labels = {label.strip() for label in options.labels.split(",") if label.strip()}
    portee_attendue = options.portee.strip() if options.portee else None

    try:
        git(options.depot, "rev-parse", "--verify", "--quiet", f"{options.depuis}^{{commit}}")
        brut = git(options.depot, "log", "--no-merges", "--format=%H%x1f%s",
                   f"{options.depuis}..HEAD")
    except RuntimeError as erreur:
        print(f"ERREUR  {erreur}")
        print(f"Vérifier que « {options.depuis} » est une révision de ce dépôt.")
        sys.exit(2)

    commits = [ligne.split("\x1f", 1) for ligne in brut.splitlines() if ligne.strip()]
    if not commits:
        print(f"Aucun commit à vérifier dans {options.depuis}..HEAD.")
        sys.exit(0)

    nb_erreurs = nb_avertissements = 0
    for empreinte, sujet in reversed(commits):
        erreurs, avertissements = verifier_message(sujet, labels, portee_attendue)
        distantes = git(options.depot, "branch", "-r", "--contains", empreinte, tolerer_echec=True)
        noms = [nom.strip() for nom in (distantes or "").splitlines()
                if nom.strip() and "->" not in nom]
        if noms:
            avertissements.append(f"déjà présent sur une branche distante connue : {', '.join(noms)}")
        etat = "ERREUR" if erreurs else ("AVERT." if avertissements else "OK")
        print(f"{etat:7} {empreinte[:10]} {sujet}")
        for detail in erreurs + avertissements:
            print(f"        - {detail}")
        nb_erreurs += len(erreurs)
        nb_avertissements += len(avertissements)

    amont = git(options.depot, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}",
                tolerer_echec=True)
    if amont and amont.strip():
        print(f"AVERT.  la branche courante suit l'amont {amont.strip()} : ne pas pousser,"
              " la publication reste à l'initiative de l'utilisateur.")
        nb_avertissements += 1

    print(f"\n{len(commits)} commit(s) vérifié(s) : {nb_erreurs} erreur(s), "
          f"{nb_avertissements} avertissement(s).")
    sys.exit(1 if nb_erreurs else 0)


if __name__ == "__main__":
    principal()
