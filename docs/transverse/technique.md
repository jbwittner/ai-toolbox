# Choix techniques

## Pas de build, pas de dépendance

- Le dépôt est un plugin de contenu : des fichiers Markdown, JSON et quelques scripts.
- Aucun `package.json` : les scripts sont des modules Node autonomes (`.mjs`) qui n'utilisent que la bibliothèque standard.
- Version de Node visée : **20 ou plus** (la CI utilise Node 22).

## Validateur

- Le front matter est analysé par un **analyseur YAML minimal** intégré au script, pour éviter toute dépendance. Il couvre le sous-ensemble utile aux skills : tables imbriquées, listes de scalaires (en bloc ou `[a, b]`), chaînes simples ou entre guillemets, blocs `|` et `>`.
- Ce qu'il refuse volontairement (et qui casse souvent ailleurs) : tabulations d'indentation, clés dupliquées, `: ` non protégé dans une valeur sans guillemets, mappages en ligne `{…}`, ancres et alias.
- La convention de nommage (préfixe, domaines, verbes) est une **donnée** (`references/convention-nommage.json` du méta-skill), pas du code : enrichir le vocabulaire ou changer de préfixe ne demande pas de modifier le script. Le validateur refuse un fichier de convention mal formé (code de sortie 2).
- Mode `--strict` : tout avertissement devient une erreur. La CI l'impose.

## Portabilité des skills

- Seul le format agentskills.io est utilisé : un skill fonctionne tel quel sur Claude Code, GitHub Copilot et Hermes Agent.
- Les particularités d'une plateforme vont dans `metadata` (front matter) ou dans une note `references/plateforme-*.md`, jamais dans les étapes obligatoires.
- Les étapes décrivent des **actions** (« lire », « exécuter », « demander à l'utilisateur ») plutôt que des outils nommés.

## Encodage et formatage

- UTF-8, fins de ligne LF (imposées par `.gitattributes` et `.editorconfig`), indentation de 2 espaces.
- Les schémas sont des SVG texte, versionnables et lisibles dans GitHub.

## Versionnement

- SemVer, version initiale `0.1.0`.
- La version est portée par les quatre manifestes (`plugin.json` et `marketplace.json`, dans `.claude-plugin/` et `.github/plugin/`) ; la CI vérifie leur cohérence.
- `metadata.version` d'un skill est indicatif et suit sa propre évolution.

## Format des objets Git : SHA-256

- Le dépôt utilise des empreintes **SHA-256** (`git rev-parse --show-object-format` renvoie `sha256`).
- `actions/checkout` crée un dépôt SHA-1 et ne peut pas récupérer ces commits (« couldn't find remote ref »). La CI récupère donc le dépôt elle-même : `git init --object-format=sha256`, puis récupération du commit exact du run avec le jeton du workflow (repli sur la ref si besoin).
- Toute nouvelle action qui lit l'historique Git doit être vérifiée sur ce point avant d'être ajoutée.
