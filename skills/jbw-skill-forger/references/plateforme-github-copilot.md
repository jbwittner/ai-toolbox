# Notes plateforme : GitHub Copilot

## Copilot CLI (plugin)

```bash
copilot plugin marketplace add jbwittner/ai-toolbox
```

```bash
copilot plugin install ai-toolbox@ai-toolbox
```

- Copilot CLI lit `.github/plugin/marketplace.json` puis `.github/plugin/plugin.json`. Ces fichiers sont des **copies identiques** de ceux de `.claude-plugin/` (contrôlé par la CI).
- Les skills sont découverts dans `skills/` à la racine du plugin.

## Copilot dans VS Code et agent de code Copilot

- Skills de projet : copier ou lier le dossier du skill dans `.github/skills/` du dépôt cible.
- Skills personnels : `~/.copilot/skills/`.
- Copilot lit aussi les instructions de dépôt dans `AGENTS.md` et `.github/copilot-instructions.md`.
- Selon la version de VS Code, la prise en charge des skills peut nécessiter un réglage d'activation : vérifier la documentation à jour (voir `docs/transverse/liens.md` du dépôt).

## Test d'un skill

- Ouvrir une nouvelle conversation en mode agent et soumettre les requêtes de `tests/cas-de-test.json`.
- Vérifier que le skill est chargé pour les cas positifs et ignoré pour les cas négatifs.

## Particularités

- Seuls `name` et `description` servent au déclenchement : la description doit porter les situations concrètes.
- Les noms d'outils de Copilot (édition de fichier, terminal, recherche…) varient selon l'hôte : ne pas les citer dans les étapes obligatoires.
