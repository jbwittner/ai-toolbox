---
name: jbw-<domaine>-<verbe>[-<objet>]
description: <Verbe d'action> <objet> pour <résultat>. À utiliser quand <situation concrète 1>, <situation concrète 2> ou <situation concrète 3>.
metadata:
  auteur: <auteur>
  version: "0.1.0"
---

<!--
Mode d'emploi du gabarit (à supprimer dans le skill final) :
- Remplacer chaque <…> ; le dossier du skill porte exactement le même nom que `name`.
- Domaine et verbe : pris dans references/convention-nommage.json de jbw-skill-forger ; objet facultatif.
- La description est le seul texte lu pour décider du déclenchement : action + situations concrètes.
- Pas de nom d'outil propre à une plateforme dans les étapes : décrire l'action.
- Chemins relatifs à la racine du skill ; supprimer les sections « Ressources » inutiles.
- Créer aussi tests/cas-de-test.json (format : liste de contrôle de jbw-skill-forger).
-->

# <Titre lisible du skill>

<Une ou deux phrases : ce que fait le skill et pour qui.>

## Quand l'utiliser

- <Situation concrète, idéalement formulée comme l'utilisateur la dirait.>
- <Situation concrète.>
- <Situation concrète.>

## Quand ne pas l'utiliser

- <Demande voisine qui relève d'un autre skill ou d'aucun skill, et pourquoi.>

## Entrées attendues

- <Information ou fichier nécessaire ; que faire s'il manque (demander à l'utilisateur, valeur par défaut).>

## Étapes

1. <Action impérative et vérifiable.>
2. <Action impérative et vérifiable.>
3. <Vérifier le résultat : critère objectif.>

## Résultat attendu

<Format de sortie : structure, longueur, langue, exemple court si utile.>

## Points de vigilance

- <Piège fréquent et comment l'éviter.>

## Ressources

- `references/<fichier>.md` : <contenu> ; à lire quand <condition>.
- `scripts/<script>` : <rôle> ; à exécuter quand <condition>.
