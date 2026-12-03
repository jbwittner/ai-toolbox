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

Les skills sont alors disponibles sous l'espace de noms du plugin (ex. `ai-toolbox:jbw-skill-forger`).

### GitHub Copilot CLI

```bash
copilot plugin marketplace add jbwittner/ai-toolbox
```

```bash
copilot plugin install ai-toolbox@ai-toolbox
```

### GitHub Copilot dans VS Code

Copier (ou lier) les dossiers de `skills/` voulus dans `.github/skills/` d'un projet, ou dans `~/.copilot/skills/` pour un usage personnel. Voir [les notes Copilot](skills/jbw-skill-forger/references/plateforme-github-copilot.md).

### Hermes Agent

Copier (ou lier) les dossiers de `skills/` voulus dans `~/.hermes/skills/`. Voir [les notes Hermes](skills/jbw-skill-forger/references/plateforme-hermes-agent.md).

## Skills

Convention de nommage : `jbw-<domaine>-<verbe>[-<objet>]`, avec domaine et verbe pris dans un [vocabulaire fermé](skills/jbw-skill-forger/references/convention-nommage.json) (ex. `jbw-git-rediger-commit`). Les skills sont regroupés par domaine.

| Domaine | Skill | Rôle | Déclenchement typique |
|---|---|---|---|
| `git` | [`jbw-git-appliquer-conventions`](skills/jbw-git-appliquer-conventions/SKILL.md) | Encadre Git pendant un développement : branche, messages `label(TICKET): message` ou `label: message`, commits découpés et contrôlés, publication sur demande. | « Je commence le ticket SHOP-482 », « Committe au fur et à mesure », « Pousse et ouvre la PR ». |
| `skill` | [`jbw-skill-forger`](skills/jbw-skill-forger/SKILL.md) | Méta-skill : forge les skills du plugin (nommage, rédaction, tests, validation stricte). | « Crée un nouveau skill jbw-… », « Vérifie ce skill avant commit », « Ma description ne se déclenche pas ». |

## Dépendances entre skills

Une flèche `A --> B` signifie : « le skill A cite ou s'appuie sur le skill B ».

```mermaid
graph LR
  forger["jbw-skill-forger"]
  conventions["jbw-git-appliquer-conventions"]
```

*Aucune dépendance pour l'instant : chaque skill est autonome. Les skills sont créés avec `jbw-skill-forger`, sans en dépendre à l'exécution.*

## Structure du dépôt

```text
.claude-plugin/                         manifestes Claude Code (plugin.json, marketplace.json)
.github/plugin/                         manifestes GitHub Copilot (copies identiques)
.github/workflows/                      CI : validation stricte de chaque skill
docs/                                   documentation transverse et schémas
skills/jbw-<domaine>-<verbe>[-<objet>]/ un dossier par skill (SKILL.md + tests/ + ressources)
```

## Contribuer

1. Créer le skill avec `jbw-skill-forger` (gabarit : `skills/jbw-skill-forger/modeles/modele-SKILL.md`).
2. Valider depuis la racine du dépôt :

   ```bash
   node skills/jbw-skill-forger/scripts/verifier_skill.mjs skills/<nom-du-skill> --strict
   ```

3. Dérouler la [checklist manuelle](skills/jbw-skill-forger/references/liste-de-controle.md).
4. Mettre à jour le tableau des skills et le diagramme de dépendances ci-dessus.

Documentation détaillée : [docs/README.md](docs/README.md).
