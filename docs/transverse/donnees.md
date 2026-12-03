# Données

Ce dépôt ne manipule que des fichiers texte. Quatre familles de données comptent.

## 1. Front matter de `SKILL.md`

Bloc YAML en tête de fichier, entre deux lignes `---`. Clés autorisées (norme agentskills.io) :

| Clé | Obligatoire | Contraintes |
|---|---|---|
| `name` | oui | 1 à 64 caractères, `a-z`, `0-9` et `-` ; pas de `-` initial, final ni double ; **égal au nom du dossier** ; format `jbw-<domaine>-<verbe>[-<objet>]` (voir § 4). |
| `description` | oui | 1 à 1024 caractères ; dit ce que fait le skill **et** quand l'utiliser ; pas de chevrons `<` `>`. |
| `license` | non | Nom de licence ou fichier de licence fourni. |
| `compatibility` | non | 500 caractères maximum ; prérequis d'environnement. |
| `metadata` | non | Table clé → valeur (chaînes). Accueille **toute clé non standard** (auteur, version, tags…). |
| `allowed-tools` | non | Expérimental et propre à certaines plateformes : à éviter. |

Exemple :

```yaml
---
name: jbw-code-diagnostiquer-logs
description: Résume un fichier de journal applicatif en incidents classés. À utiliser quand l'utilisateur colle des logs, demande « qu'est-ce qui a planté ? » ou veut un rapport d'incident.
metadata:
  auteur: jbwittner
  version: "0.1.0"
---
```

## 2. `tests/cas-de-test.json`

Jeu de cas servant à vérifier le **déclenchement** du skill (manuellement ou par un futur outil d'évaluation).

```json
{
  "skill": "jbw-code-diagnostiquer-logs",
  "cas": [
    {
      "id": "positif-01",
      "type": "positif",
      "requete": "Voici les logs de cette nuit, dis-moi ce qui a planté.",
      "attendu": "Le skill se déclenche et produit une liste d'incidents classés par gravité."
    },
    {
      "id": "negatif-01",
      "type": "negatif",
      "requete": "Écris-moi une fonction de journalisation en Python.",
      "attendu": "Le skill ne se déclenche pas : il s'agit d'écrire du code, pas d'analyser des logs."
    }
  ]
}
```

| Champ | Type | Règle |
|---|---|---|
| `skill` | chaîne | Égal au `name` du skill. |
| `cas` | tableau | Non vide ; au moins 2 cas `positif` et 2 cas `negatif`. |
| `cas[].id` | chaîne | Unique dans le fichier. |
| `cas[].type` | `"positif"` \| `"negatif"` | `positif` = le skill doit se déclencher ; `negatif` = il ne doit pas. |
| `cas[].requete` | chaîne | Formulation réaliste d'un utilisateur. |
| `cas[].attendu` | chaîne | Comportement attendu (ou raison du non-déclenchement). |

## 3. Manifestes du plugin

| Fichier | Contenu | Copie identique |
|---|---|---|
| `.claude-plugin/plugin.json` | `name`, `version`, `description`, `author`, `repository` | `.github/plugin/plugin.json` |
| `.claude-plugin/marketplace.json` | `name`, `metadata{description,version}`, `owner`, `plugins[{name,source,description,version}]` | `.github/plugin/marketplace.json` |

`source: "./"` : le plugin est la racine du dépôt ; ses skills sont découverts dans `skills/`.

## 4. Convention de nommage

Fichier : `skills/jbw-skill-forger/references/convention-nommage.json`, lu par le validateur.

```json
{
  "format": "<prefixe><domaine>-<verbe>[-<objet>]",
  "prefixe": "jbw-",
  "domaines": { "git": "Historique et collaboration Git : commits, branches, pull requests, versions." },
  "verbes": { "rediger": "Produire un texte structuré à partir d'éléments fournis." }
}
```

| Champ | Règle |
|---|---|
| `prefixe` | Minuscules ASCII, terminé par `-`. |
| `domaines` | Table `terme → définition` ; terme = un seul mot `a-z0-9`. Le domaine désigne l'objet traité. |
| `verbes` | Table `terme → définition` ; terme = un seul mot `a-z0-9`, à l'infinitif sans accent. |
| `format` | Informatif. |

Un nom est conforme si, après le préfixe, son premier segment est un domaine connu et son deuxième un verbe connu ; les segments suivants (objet) sont libres.
