# Documentation du dépôt ai-toolbox

Documentation transverse du dépôt. Les règles opérationnelles (à suivre par les humains comme par les agents) sont dans [AGENTS.md](../AGENTS.md) ; la façon de rédiger un skill est décrite par le skill [`jbw-skill-forger`](../skills/jbw-skill-forger/SKILL.md).

## Sommaire

| Document | Contenu |
|---|---|
| [transverse/donnees.md](transverse/donnees.md) | Données manipulées : front matter `SKILL.md`, `cas-de-test.json`, manifestes, convention de nommage. |
| [transverse/interfaces.md](transverse/interfaces.md) | Interfaces : validateur en ligne de commande, consommation par chaque plateforme, CI. |
| [transverse/liens.md](transverse/liens.md) | Liens de référence externes (normes, documentations des plateformes). |
| [transverse/technique.md](transverse/technique.md) | Choix techniques et contraintes (Node sans dépendance, encodage, versionnement). |

## Schémas

### Contexte

Qui produit quoi, et quelles plateformes consomment le plugin.

![Schéma de contexte](schemas/contexte.svg)

### Flux fonctionnel : cycle de vie d'un skill

De l'idée à la publication, en passant par la validation stricte et la CI.

![Flux fonctionnel](schemas/flux-fonctionnel.svg)
