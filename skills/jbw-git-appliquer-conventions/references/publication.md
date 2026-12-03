# Publication : push et pull request sur demande

À lire uniquement quand l'utilisateur demande **explicitement** de pousser la branche ou de créer une pull request (ou une merge request). Sans cette demande, s'arrêter au bilan et donner la commande de push à lancer soi-même.

## 1. Confirmer avant d'agir

Présenter en une seule question, et attendre une réponse claire :

- **branche source** : la branche de travail (`git branch --show-current`) ;
- **branche cible** : `develop` si elle existe, sinon la branche par défaut ; reprendre la cible donnée par l'utilisateur s'il en a nommé une ;
- **dépôt distant** : nom et URL (`git remote -v`) ;
- **les deux accords, séparément** : « pousser la branche » et « créer la pull request ». Un accord pour le push ne vaut pas accord pour la pull request, et inversement.

Si un élément ne correspond pas à ce que l'utilisateur a décrit (autre dépôt, autre cible), le signaler et redemander.

Avant le push, relancer `scripts/verifier_commits.py` sur la plage de la session : ne pas publier tant qu'il reste une erreur.

## 2. Pousser la branche

```bash
git push <distant> <branche>:<branche>
```

- Uniquement la branche nommée : jamais `--all`, `--mirror` ni `--tags`.
- Jamais `--force` ni `--force-with-lease`.
- Pas de `--set-upstream` (`-u`) : ne pas configurer d'amont automatiquement.
- En cas de refus (branche distante divergente, crochet serveur), s'arrêter et rendre compte : ne pas forcer, ne pas fusionner ni rebaser sans demande.

## 3. Créer la pull request

Selon l'hébergeur et l'outil disponible :

- GitHub : `gh pr create --base <cible> --head <branche> --title "<titre>" --body "<corps>"` ;
- GitLab : `glab mr create --target-branch <cible> --source-branch <branche> --title "<titre>" --description "<corps>"` ;
- aucun outil disponible : donner à l'utilisateur l'adresse de création de la pull request affichée par le push, sans l'inventer.

Titre : même format que les messages de commit (`label(TICKET): message` ou `label: message`), résumant l'ensemble. Corps : objectif en une ou deux phrases, puis la liste des commits de la session.

## 4. Vérifier l'URL réelle

Après la création, relire l'adresse renvoyée par l'hébergeur (par exemple `gh pr view <branche> --json url` ou `glab mr view <branche>`) et ne communiquer que cette adresse vérifiée. Ne jamais construire ni deviner une URL de pull request.

## 5. Rendre compte

Indiquer ce qui a été fait (push, pull request), sur quel dépôt, de quelle branche vers quelle cible, et l'URL vérifiée.
