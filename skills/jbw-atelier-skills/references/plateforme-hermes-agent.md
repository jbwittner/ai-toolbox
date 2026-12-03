# Notes plateforme : Hermes Agent

## Installation

- Hermes Agent (Nous Research) charge les skills au format agentskills.io depuis `~/.hermes/skills/`.
- Méthode sûre : copier ou lier chaque dossier de skill voulu, par exemple `~/.hermes/skills/jbw-atelier-skills/`.
- Hermes propose aussi des commandes de gestion des skills (installation depuis un dépôt, liste, mise à jour) : consulter l'aide de la commande `hermes` installée et la documentation (voir `docs/transverse/liens.md` du dépôt), car leur syntaxe évolue.

## Test d'un skill

- Démarrer une nouvelle session et vérifier que le skill apparaît dans la liste des skills disponibles.
- Soumettre les requêtes de `tests/cas-de-test.json` et observer le chargement du skill.

## Particularités

- Hermes peut créer et modifier lui-même des skills : relire tout skill modifié par l'agent avec le validateur avant de le reporter dans ce dépôt.
- Des métadonnées propres à Hermes (catégories, tags…) peuvent être ajoutées **sous `metadata`** ; le validateur les signale à titre d'information si elles ne sont pas de simples chaînes, sans bloquer.
- Comme pour les autres plateformes, ne pas nommer d'outils propres à Hermes dans les étapes obligatoires.
