# Interfaces

## Validateur en ligne de commande

Script : `skills/jbw-skill-forger/scripts/verifier_skill.mjs` (Node ≥ 20, aucune dépendance).

```bash
node skills/jbw-skill-forger/scripts/verifier_skill.mjs <dossier-skill>... [--strict] [--convention <fichier>]
```

| Option | Effet |
|---|---|
| `<dossier-skill>...` | Un ou plusieurs dossiers de skill (ex. `skills/*/`). |
| `--strict` | Les avertissements deviennent bloquants. Mode utilisé par la CI. |
| `--convention <f>` | Fichier de convention de nommage. Par défaut : `references/convention-nommage.json` du skill qui contient le validateur. |
| `--aide`, `-h` | Affiche l'aide. |

Codes de sortie : `0` conforme, `1` au moins un skill non conforme, `2` mauvaise utilisation ou fichier de convention invalide.

Contrôles effectués :

- présence de `SKILL.md` et d'un front matter YAML valide (sous-ensemble YAML : tables, listes simples, scalaires, blocs `|` et `>`) ;
- clés limitées à la norme agentskills.io (les autres doivent aller sous `metadata`) ;
- `name` : format, longueur, égalité avec le dossier, convention `jbw-<domaine>-<verbe>[-<objet>]` avec domaine et verbe du vocabulaire ;
- `description` : présence, longueur, absence de chevrons, formulation de déclenchement (« À utiliser quand… »), termes vagues ;
- corps non vide, longueur raisonnable ;
- fichiers cités (liens Markdown et chemins `references/…`, `modeles/…`, `scripts/…`, `tests/…`, `assets/…`) existants ;
- fichiers de `references/` et `modeles/` effectivement cités ;
- chemins absolus ou relatifs à la racine du dépôt ; noms d'outils propres à une plateforme ;
- `tests/cas-de-test.json` : présent, JSON valide, structure conforme, cas positifs et négatifs ;
- aucun tiret cadratin (U+2014) dans les fichiers texte du skill (erreur bloquante, avec fichier et lignes).

## Consommation par les plateformes

| Plateforme | Point d'entrée | Découverte des skills |
|---|---|---|
| Claude Code | `.claude-plugin/marketplace.json` puis `.claude-plugin/plugin.json` | Dossier `skills/` à la racine du plugin. |
| GitHub Copilot CLI | `.github/plugin/marketplace.json` puis `.github/plugin/plugin.json` | Dossier `skills/` à la racine du plugin. |
| Copilot dans VS Code | Dossiers de skills copiés dans `.github/skills/` ou `~/.copilot/skills/` | `SKILL.md` de chaque dossier. |
| Hermes Agent | Dossiers de skills copiés dans `~/.hermes/skills/` | `SKILL.md` de chaque dossier. |

Toutes chargent d'abord `name` et `description` (pour décider du déclenchement), puis le corps de `SKILL.md`, puis les fichiers annexes à la demande (divulgation progressive).

## Intégration continue

Workflow : `.github/workflows/verifier-skills.yml`, sur `push` vers `main` et sur chaque pull request.

1. Aucun tiret cadratin (U+2014) dans les fichiers suivis par git, y compris hors des skills.
2. Copies `.claude-plugin/` ↔ `.github/plugin/` identiques.
3. Cohérence nom / version / description entre `plugin.json` et `marketplace.json`.
4. Validation `--strict` de chaque dossier `skills/*/`.
5. Chaque skill est mentionné dans le tableau du `README.md`.
