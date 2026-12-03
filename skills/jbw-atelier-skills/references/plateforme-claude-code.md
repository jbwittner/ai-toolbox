# Notes plateforme : Claude Code

## Installation du plugin

```text
/plugin marketplace add jbwittner/ai-toolbox
/plugin install ai-toolbox@ai-toolbox
```

- Le marketplace est décrit par `.claude-plugin/marketplace.json` à la racine du dépôt ; le plugin par `.claude-plugin/plugin.json`.
- `source: "./"` : le plugin est la racine du dépôt. Claude Code découvre automatiquement chaque dossier de `skills/` contenant un `SKILL.md`.
- Une fois installés, les skills sont exposés avec l'espace de noms du plugin : `ai-toolbox:jbw-<nom>`.

## Test local d'un skill

- Sans installer le plugin : copier ou lier le dossier du skill dans `.claude/skills/` d'un projet, ou dans `~/.claude/skills/` pour l'utilisateur.
- Avec le plugin en local : `/plugin marketplace add <chemin-du-dépôt>` puis installer comme ci-dessus.
- Vérifier le déclenchement avec les requêtes de `tests/cas-de-test.json` dans une nouvelle session.

## Particularités

- Claude Code accepte des clés de front matter supplémentaires (ex. modèle, invocation manuelle). Elles ne sont **pas** portables : ne pas les utiliser dans ce dépôt, ou seulement sous `metadata` si elles sont purement informatives.
- `allowed-tools` restreint les outils pendant l'exécution du skill sous Claude Code ; non portable, à éviter.
- Les noms d'outils de Claude Code (lecture, écriture, édition, terminal, recherche…) ne doivent pas apparaître dans les étapes obligatoires d'un skill : décrire l'action.
- Mémoire d'instructions : Claude Code lit `CLAUDE.md` ; un fichier `CLAUDE.md` contenant `@AGENTS.md` permet de partager les règles du dépôt.
