# AGENTS.md : règles du dépôt `ai-toolbox`

## Portée

- Ce dépôt est un **marketplace de plugin** contenant **un seul plugin** : `ai-toolbox`.
- Ce n'est pas une application : pas de manifeste de paquet, pas de build, pas de lanceur de tests global.
- Les skills vivent directement dans `skills/<nom-du-skill>/SKILL.md` ; nom au format `jbw-<domaine>-<verbe>[-<objet>]`.
- Plateformes cibles : Claude Code, GitHub Copilot (CLI et VS Code) et Hermes Agent.

## Arborescence d'un skill

```
skills/jbw-<domaine>-<verbe>[-<objet>]/
  SKILL.md                 # obligatoire
  tests/cas-de-test.json   # obligatoire
  references/              # facultatif : documentation chargée à la demande
  modeles/                 # facultatif : gabarits
  scripts/                 # facultatif : scripts exécutables
```

## Synchronisation obligatoire

- Garder **identiques** `.claude-plugin/plugin.json` et `.github/plugin/plugin.json`.
- Garder **identiques** `.claude-plugin/marketplace.json` et `.github/plugin/marketplace.json`.
- Le nom, la version et la description doivent concorder entre `plugin.json`, `marketplace.json` (`metadata` et entrée `plugins[]`).
- Ajouter, renommer ou supprimer un skill ⇒ mettre à jour le **tableau des skills** du `README.md`.
- Toute modification de références entre skills (un skill qui en cite un autre) ⇒ mettre à jour le diagramme **« Dépendances entre skills »** du `README.md`.

## Règles de rédaction des skills

Les règles complètes sont dans `skills/jbw-skill-forger/SKILL.md` ; le gabarit est `skills/jbw-skill-forger/modeles/modele-SKILL.md` et la checklist `skills/jbw-skill-forger/references/liste-de-controle.md`. En résumé :

- `name` = nom du dossier, au format `jbw-<domaine>-<verbe>[-<objet>]` : domaine et verbe pris dans `skills/jbw-skill-forger/references/convention-nommage.json` (liste fermée, appliquée par le validateur), objet facultatif. Ajouter un domaine ou un verbe = modifier ce fichier et le signaler dans la pull request.
- Tout en français, sauf clés YAML imposées, noms de commandes, noms de produits et nom de fichier `SKILL.md`.
- Aucun tiret cadratin (U+2014) dans aucun fichier du dépôt : utiliser « : », « , », des parenthèses ou un tiret simple (contrôlé par le validateur pour les skills, et par la CI pour tout le dépôt).
- Front matter limité aux clés standard (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`) ; toute clé non standard va **sous `metadata`**.
- `description` : dit **ce que fait** le skill **et** donne des **situations de déclenchement concrètes** (« À utiliser quand… »).
- Pas de noms d'outils propres à une plateforme dans les étapes obligatoires : décrire l'action (« lire le fichier », « exécuter la commande »), pas l'outil.
- Chemins cités dans un skill : **relatifs à la racine du skill** (`references/…`, `scripts/…`).
- `tests/cas-de-test.json` : cas **positifs** (le skill doit se déclencher) et **négatifs** (il ne doit pas) réalistes.

## Validation

Pour chaque skill neuf ou modifié, depuis la racine du dépôt :

```bash
node skills/jbw-skill-forger/scripts/verifier_skill.mjs skills/<nom-du-skill> --strict
```

Puis dérouler la checklist manuelle (`skills/jbw-skill-forger/references/liste-de-controle.md`).
La CI (`.github/workflows/verifier-skills.yml`) relance le validateur en `--strict` sur tous les skills, contrôle la synchronisation des manifestes et rejette tout tiret cadratin (U+2014).

## Versionnement

- Version initiale : `0.1.0`, en SemVer.
- Nouveau skill ou changement visible de comportement ⇒ incrément mineur ; correction ⇒ incrément correctif.
- Changer la version dans les **quatre** manifestes à la fois.
