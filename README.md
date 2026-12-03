# ai-toolbox

Marketplace contenant un plugin unique, **`ai-toolbox`** : une boîte à outils de *skills* IA rédigés en français, au format `SKILL.md` portable ([norme agentskills.io](https://agentskills.io/specification)).

Plateformes compatibles :

- **Claude Code** (plugins et marketplaces) ;
- **GitHub Copilot** (Copilot CLI, VS Code) ;
- **Hermes Agent** (skills au format agentskills.io).

> Ce dépôt n'est pas une application : pas de build, pas de dépendance, pas de lanceur de tests global. Les règles du dépôt sont dans [AGENTS.md](AGENTS.md).

## Installation

### Claude Code

```text
/plugin marketplace add jbwittner/ai-toolbox
/plugin install ai-toolbox@ai-toolbox
```

Les skills sont alors disponibles sous l'espace de noms du plugin (ex. `ai-toolbox:jbw-atelier-skills`).

### GitHub Copilot CLI

```bash
copilot plugin marketplace add jbwittner/ai-toolbox
```

```bash
copilot plugin install ai-toolbox@ai-toolbox
```

### GitHub Copilot dans VS Code

Copier (ou lier) les dossiers de `skills/` voulus dans `.github/skills/` d'un projet, ou dans `~/.copilot/skills/` pour un usage personnel. Voir [les notes Copilot](skills/jbw-atelier-skills/references/plateforme-github-copilot.md).

### Hermes Agent

Copier (ou lier) les dossiers de `skills/` voulus dans `~/.hermes/skills/`. Voir [les notes Hermes](skills/jbw-atelier-skills/references/plateforme-hermes-agent.md).

## Skills

| Skill | Rôle | Déclenchement typique |
|---|---|---|
| [`jbw-atelier-skills`](skills/jbw-atelier-skills/SKILL.md) | Méta-skill : crée, révise et valide les skills du plugin selon la norme agentskills.io. | « Crée un nouveau skill jbw-… », « Vérifie ce skill avant commit », « Ma description ne se déclenche pas ». |

## Dépendances entre skills

Une flèche `A --> B` signifie : « le skill A cite ou s'appuie sur le skill B ».

```mermaid
graph LR
  atelier["jbw-atelier-skills"]
```

*Aucune dépendance pour l'instant : `jbw-atelier-skills` est autonome. Les futurs skills seront créés avec lui, sans en dépendre à l'exécution.*

## Structure du dépôt

```text
.claude-plugin/          manifestes Claude Code (plugin.json, marketplace.json)
.github/plugin/          manifestes GitHub Copilot (copies identiques)
.github/workflows/       CI : validation stricte de chaque skill
docs/                    documentation transverse et schémas
skills/jbw-<nom>/        un dossier par skill (SKILL.md + tests/ + ressources)
```

## Contribuer

1. Créer le skill avec `jbw-atelier-skills` (gabarit : `skills/jbw-atelier-skills/modeles/modele-SKILL.md`).
2. Valider depuis la racine du dépôt :

   ```bash
   node skills/jbw-atelier-skills/scripts/verifier_skill.mjs skills/<nom-du-skill> --strict
   ```

3. Dérouler la [checklist manuelle](skills/jbw-atelier-skills/references/liste-de-controle.md).
4. Mettre à jour le tableau des skills et le diagramme de dépendances ci-dessus.

Documentation détaillée : [docs/README.md](docs/README.md).
