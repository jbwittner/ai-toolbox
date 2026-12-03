---
name: jbw-git-appliquer-conventions
description: "Applique les conventions Git pendant une tâche de développement : choix ou création de la branche (feature/, fix/, hotfix/), messages au format label(TICKET): message avec ticket ou label: message sans ticket, commits découpés au fil de l'eau, contrôle des messages par script, publication seulement sur demande. À utiliser quand l'utilisateur démarre un développement dans un dépôt Git, demande de créer une branche pour un ticket ou un correctif, de committer son travail, de vérifier les messages de commit de la session, ou de pousser la branche et ouvrir une pull request à la fin."
metadata:
  auteur: jbwittner
  version: "0.1.0"
---

# Conventions Git

Encadre la façon dont l'agent gère Git dans un dépôt : branche, messages de commit, découpage, puis publication. Le résultat est un historique local lisible ; la décision de publier reste toujours à l'utilisateur. Tous les chemins cités sont relatifs à la racine de ce skill.

## Quand l'utiliser

- « Je commence la correction du bug de TVA, ticket SHOP-482. »
- « Ajoute l'export CSV et committe au fur et à mesure. »
- « Crée-moi une branche pour ce hotfix. »
- « Vérifie que mes commits de la session respectent les conventions. »
- « C'est bon, pousse la branche et ouvre la PR vers develop. »

## Quand ne pas l'utiliser

- Expliquer le fonctionnement de Git ou une commande (merge, rebase, reflog) : répondre directement.
- Résoudre des conflits de fusion ou de rebase.
- Faire un rebase interactif, regrouper ou réordonner des commits, réécrire un historique.
- Relire le contenu d'une pull request existante.

## Entrées attendues

- **Ticket** : facultatif. Si l'utilisateur donne un identifiant (`SHOP-482`, `1234`, `#42`), il sert de portée **tel quel** dans tous les messages de la session. S'il n'en donne pas et ne l'a pas exclu, le demander une seule fois ; une réponse « aucun » ou « pas de ticket » signifie : messages **sans portée**. Ne jamais inventer un ticket ni reprendre celui d'anciens commits.
- **Nature du travail** : fonctionnalité, correctif ou correctif urgent ; la déduire de la demande, sinon la demander avec le choix de branche.

## Étapes

1. **Relever l'état du dépôt, sans rien modifier.** Exécuter en lecture seule : `git status --short --branch` (branche courante, arbre de travail), `git branch --list`, `git branch -r`, `git symbolic-ref --short refs/remotes/origin/HEAD` (branche par défaut ; à défaut, `git remote show origin`), puis vérifier l'existence de `develop` en local ou à distance. Relever aussi la langue et le style des messages récents (`git log --format=%s -n 20`) et des noms de branches existants. Si l'arbre de travail n'est pas propre, le signaler et demander quoi faire.
2. **Demander le cadre**, en une seule question : nouvelle branche ou branche courante ; ticket rattaché ou non (si pas déjà connu). Pour une nouvelle branche, proposer :
   - la base : `develop` si elle existe, sinon la branche par défaut ;
   - un nom conforme à l'existant : `feature/…`, `fix/…` ou `hotfix/…`, avec le ticket s'il y en a un (par exemple `fix/SHOP-482-calcul-tva`, ou `feature/export-csv` sans ticket).
3. **Refuser `main` et `master` quand `develop` existe**, sauf demande explicite de l'utilisateur après rappel de la règle.
4. **Créer la branche** si demandé, sans `pull` ni suivi distant : `git fetch <distant> <base>` puis `git switch --no-track -c <nom> <distant>/<base>` (ou `git switch --no-track -c <nom> <base>` si la base n'existe qu'en local). N'utiliser ni `git stash`, ni `git reset`, ni `git clean` sans accord explicite.
5. **Noter la révision de départ** avec `git rev-parse HEAD`, l'annoncer à l'utilisateur et la conserver : elle sert aux contrôles et au bilan.
6. **Committer au fil de l'eau**, une unité de sens par commit (voir « Découpage »), dès qu'elle est terminée et vérifiée :
   - indexer explicitement chaque chemin (`git add <chemin>`), jamais `git add -A`, `git add .` ni `git commit -a` à l'aveugle ;
   - relire `git diff --cached --stat` puis `git diff --cached` et retirer de l'index tout secret (fichiers `.env`, clés, jetons, mots de passe), fichier généré, dossier de build (`target/`, `dist/`, `build/`, `node_modules/`) ou fichier d'IDE (`.idea/`, `.vscode/`) ;
   - écrire le message selon le format ci-dessous ;
   - ne jamais contourner les crochets Git (`--no-verify`) : si un crochet échoue, corriger la cause puis recommitter.
7. **Contrôler après chaque commit** : exécuter `python3 scripts/verifier_commits.py --depuis <revision-de-depart> --depot <depot>`, en ajoutant `--portee <TICKET>` seulement s'il y a un ticket. Code 1 : corriger le message du dernier commit avec `git commit --amend`, uniquement s'il est postérieur à la révision de départ et absent de toute branche distante ; sinon, signaler à l'utilisateur sans réécrire. Ne jamais modifier un commit antérieur à la session.
8. **Faire le bilan** à la fin du travail : relancer le script, lister les commits (`git log --oneline <revision-de-depart>..HEAD`), donner l'état (`git status --short --branch`), puis la commande de push à lancer soi-même : `git push <distant> <branche>`. Ne rien pousser.
9. **Publier uniquement sur demande explicite** (push ou pull request) : lire alors `references/publication.md` et le suivre, confirmations comprises.

## Format des messages

- Avec ticket : `label(TICKET): message`. Sans ticket : `label: message`.
- Labels autorisés, en minuscules :

| Label | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité ou comportement visible. |
| `fix` | Correction d'anomalie. |
| `test` | Ajout ou correction de tests seuls. |
| `refactor` | Restructuration sans changement de comportement. |
| `docs` | Documentation. |
| `chore` | Configuration, dépendances, outillage, formatage. |

- Message court (100 caractères au plus pour la ligne entière), à l'impératif, dans la langue de l'historique (à défaut, celle de l'utilisateur), sans point final.
- Corps ajouté seulement si le pourquoi n'est pas évident, séparé par une ligne vide.

Exemples : `fix(SHOP-482): corriger l'arrondi de la TVA sur les remises`, `feat: ajouter l'export CSV des commandes`.

## Découpage

- Un commit = une unité qui a du sens : une règle métier, une exposition (API, interface), la persistance, la configuration, la documentation, le formatage.
- Les tests restent dans le même commit que le code qu'ils vérifient ; `test` ne sert que pour des tests ajoutés seuls.
- Le formatage de masse va dans un commit à part, jamais mêlé à une modification de fond.
- Pas de commit unique en fin de tâche : committer dès qu'une unité est prête.

## Résultat attendu

Bilan final, en français, court :

```text
Branche : fix/SHOP-482-calcul-tva (base origin/develop, départ a1b2c3d)
Commits créés :
  1f2e3d4 fix(SHOP-482): corriger l'arrondi de la TVA sur les remises
  5a6b7c8 docs(SHOP-482): documenter la règle d'arrondi
Contrôle des messages : 2 commit(s), 0 erreur
État : arbre de travail propre, aucun amont configuré
Pour publier : git push origin fix/SHOP-482-calcul-tva
```

## Points de vigilance

- Sans ticket, aucun message n'a de portée : le script le vérifie et signale toute portée inattendue.
- Le script ne contacte aucun dépôt distant : l'avertissement « déjà présent sur une branche distante » repose sur les références connues localement.
- Un avertissement d'amont configuré signifie qu'un push pourrait partir par erreur : ne pas pousser, rappeler que la publication reste à l'initiative de l'utilisateur.
- Si l'utilisateur change de ticket en cours de session, noter une nouvelle révision de départ pour la suite.

## Ressources

- `scripts/verifier_commits.py` : contrôle des messages de la plage `<revision>..HEAD` (format, label, portée, point final, longueur, amont, présence distante) ; lecture seule, bibliothèque standard Python, aide avec `--aide` ; à exécuter aux étapes 7 et 8.
- `references/publication.md` : confirmations, push et création de pull request ; à lire seulement à l'étape 9.
- `tests/cas-de-test.json` : cas de déclenchement de ce skill.
