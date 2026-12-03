---
name: jbw-skill-forger
description: Forge les skills du plugin ai-toolbox de bout en bout (nommage domaine-verbe, SKILL.md portable agentskills.io, cas de test, validation stricte). À utiliser quand l'utilisateur veut ajouter un nouveau skill jbw-, renommer ou restructurer un skill existant, corriger une description qui ne se déclenche pas au bon moment, ou vérifier un skill avant de le committer.
metadata:
  auteur: jbwittner
  version: "0.1.0"
---

# Forge de skills

Méta-skill du plugin `ai-toolbox` (domaine `skill`, verbe `forger`) : il fixe la convention de nommage et les règles de rédaction, et guide la création, la révision et la validation de tous les autres skills `jbw-`. Tous les chemins cités ici sont relatifs à la racine de ce skill.

## Quand l'utiliser

- Créer un nouveau skill dans `skills/` du dépôt.
- Renommer, découper, fusionner ou supprimer un skill.
- Réécrire une `description` qui se déclenche trop, pas assez ou au mauvais moment.
- Relire un skill (le sien ou celui d'un contributeur) avant commit ou pull request.

## Quand ne pas l'utiliser

- Utiliser un skill existant pour sa tâche métier : appeler directement ce skill.
- Écrire un prompt ponctuel, un fichier d'instructions de projet (type `AGENTS.md`) ou un agent : ce ne sont pas des skills.

## Étapes obligatoires

1. **Cadrer le besoin.** Obtenir de l'utilisateur, en une ou deux questions si nécessaire : la tâche que le skill accomplit, trois situations concrètes où il doit se déclencher, deux situations proches où il ne doit **pas** se déclencher, et le résultat attendu.
2. **Nommer** selon la convention ci-dessous : choisir le domaine puis le verbe dans `references/convention-nommage.json`, ajouter un objet si le verbe seul est ambigu. Le nom du dossier est identique au `name`. Vérifier qu'aucun skill existant ne couvre déjà le besoin. Si aucun domaine ou verbe ne convient, proposer à l'utilisateur un nouveau terme avec sa définition et, après accord, l'ajouter au fichier de convention.
3. **Créer l'arborescence** dans `skills/<nom>/` du dépôt : `SKILL.md` et `tests/cas-de-test.json` (obligatoires), puis `references/`, `modeles/`, `scripts/` seulement s'ils servent.
4. **Rédiger `SKILL.md`** à partir du gabarit `modeles/modele-SKILL.md`, en respectant les règles de rédaction ci-dessous.
5. **Écrire les cas de test** dans `tests/cas-de-test.json` selon le format décrit dans `references/liste-de-controle.md` : au moins deux cas positifs et deux cas négatifs réalistes, les négatifs étant des demandes **voisines** (même vocabulaire, autre intention).
6. **Valider automatiquement** : exécuter avec Node le script `scripts/verifier_skill.mjs` sur le dossier du skill, avec l'option `--strict`. Depuis la racine du dépôt, la commande est `node <dossier-de-ce-skill>/scripts/verifier_skill.mjs <dossier-du-skill> --strict`. Corriger jusqu'à obtenir un résultat conforme.
7. **Dérouler la checklist manuelle** de `references/liste-de-controle.md` et corriger chaque point non satisfait.
8. **Mettre à jour le dépôt** : ligne du skill dans le tableau des skills du `README.md` racine ; diagramme « Dépendances entre skills » si le skill en cite un autre ; version dans les quatre manifestes du plugin si la modification doit être publiée.
9. **Rendre compte** à l'utilisateur : fichiers créés ou modifiés, résultat du validateur, points de checklist restés ouverts.

Pour une **révision** de skill existant, appliquer les étapes 4 à 9 sur le skill concerné ; pour un **renommage**, renommer le dossier et le `name` ensemble, mettre à jour `skill` dans les cas de test, le `README.md` et toute mention dans les autres skills.

## Convention de nommage

Format : `jbw-<domaine>-<verbe>[-<objet>]`, tout en minuscules ASCII, sans accents (« rédiger » s'écrit `rediger`).

| Segment | Rôle | Règle |
|---|---|---|
| `jbw-` | Préfixe du plugin | Toujours présent. |
| domaine | Regroupe les skills dans les listes et l'autocomplétion | Un seul mot, pris dans la liste fermée `domaines`. |
| verbe | Dit l'action, à l'infinitif | Un seul mot, pris dans la liste fermée `verbes`. |
| objet | Précise le livrable si le verbe seul est ambigu | Facultatif, libre, un ou plusieurs mots. |

Exemples : `jbw-skill-forger`, `jbw-git-rediger-commit`, `jbw-git-relire-pr`, `jbw-code-generer-tests`, `jbw-infra-diagnostiquer-ci`, `jbw-projet-synthetiser-reunion`.

- Choisir le domaine selon **l’objet traité**, pas selon l’outil utilisé : relire une pull request relève de `git`, relire un module de `code` ; les tests relèvent de `code`, les réunions de `projet`, une revue de sécurité de `securite` même si elle porte sur du code.
- Préférer un verbe précis (`diagnostiquer`) à un verbe large (`analyser`) quand les deux conviennent.
- Paires voisines : `rediger` produit du texte, `generer` du code ou des fichiers ; `relire` formule des remarques libres, `verifier` contrôle des règles explicites ; `expliquer` vise la compréhension d'un public, `synthetiser` la concision.
- Le vocabulaire (préfixe, domaines, verbes et leurs définitions) est dans `references/convention-nommage.json`, que le validateur applique. Ajouter un terme est une décision explicite : définition claire, sans recouvrement avec un terme existant, mentionnée dans la pull request.

## Règles de rédaction

### Format (norme agentskills.io)

- `SKILL.md` commence par un front matter YAML entre deux lignes `---`.
- Clés autorisées : `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`. Toute autre information (auteur, version, tags, réglages propres à une plateforme) va **sous `metadata`**, en valeurs texte.
- `name` : minuscules, chiffres et tirets ; ni tiret initial, final ou double ; identique au dossier ; conforme à la convention de nommage.
- `description` : 1024 caractères maximum, sans chevrons ; mettre la valeur entre guillemets si elle contient « : » suivi d'une espace.
- Éviter `allowed-tools` : expérimental et non portable.

### Langue

- Tout en français : front matter (valeurs), corps, références, gabarits, cas de test, messages des scripts.
- Restent tels quels : clés YAML imposées, noms de commandes, noms de produits, nom de fichier `SKILL.md`.
- Aucun tiret cadratin (U+2014) : utiliser « : », « , », des parenthèses ou un tiret simple. Le validateur et la CI du dépôt le rejettent.

### Description

C'est le seul texte lu par l'agent pour décider de charger le skill. Elle doit :

- commencer par **ce que fait** le skill (verbe d'action + objet + résultat) ;
- donner des **situations de déclenchement concrètes**, introduites par « À utiliser quand… » : formulations réelles d'utilisateurs, types de fichiers, mots-clés du domaine ;
- éviter les termes vagues (« divers », « aide générale », « etc. ») et les promesses floues ;
- rester à la troisième personne, sans « je » ni « vous ».

### Corps

- Structure recommandée : objectif, quand l'utiliser / ne pas l'utiliser, étapes numérotées, format de sortie, points de vigilance, ressources.
- Étapes obligatoires **impératives et vérifiables**, sans noms d'outils propres à une plateforme : décrire l'action (« lire le fichier », « exécuter la commande », « demander à l'utilisateur ») et laisser l'agent choisir son outil. Les particularités de plateforme vont dans `references/`.
- Viser moins de 500 lignes ; déplacer le détail dans `references/` (divulgation progressive) et dire **quand** lire chaque fichier.
- Chemins cités **relatifs à la racine du skill**, sans chemin absolu ni chemin depuis la racine du dépôt ; chaque fichier cité doit exister et chaque fichier de `references/` et `modeles/` doit être cité.
- Scripts : autonomes, sans dépendance externe si possible, avec une aide en ligne et des messages d'erreur en français.

## Ressources

- `modeles/modele-SKILL.md` : gabarit à copier pour tout nouveau skill.
- `references/convention-nommage.json` : préfixe, domaines et verbes autorisés, avec leurs définitions ; à lire à l'étape 2.
- `references/liste-de-controle.md` : checklist manuelle et format de `tests/cas-de-test.json` ; à lire aux étapes 5 et 7.
- `references/plateforme-claude-code.md` : particularités Claude Code (plugin, espace de noms, découverte) ; à lire si le skill vise surtout Claude Code.
- `references/plateforme-github-copilot.md` : particularités GitHub Copilot (CLI, VS Code) ; à lire pour une installation ou un test sous Copilot.
- `references/plateforme-hermes-agent.md` : particularités Hermes Agent ; à lire pour une installation ou un test sous Hermes.
- `scripts/verifier_skill.mjs` : validateur (option `--strict`, option `--aide` pour le détail des contrôles).
- `tests/cas-de-test.json` : cas de déclenchement de ce skill.
