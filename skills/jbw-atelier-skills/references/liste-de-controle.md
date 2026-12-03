# Liste de contrôle d'un skill

À dérouler après un passage conforme du validateur en mode strict. Chaque point non coché doit être corrigé ou justifié auprès de l'utilisateur.

## Contrôles automatiques (rappel)

Le validateur vérifie déjà : front matter valide, clés standard, `name` = dossier, préfixe `jbw-`, `description` présente, assez longue et avec déclencheurs, fichiers cités existants, fichiers annexes cités, chemins relatifs, présence et structure de `tests/cas-de-test.json`. Les points ci-dessous demandent un jugement humain.

## Nom et description

- [ ] Le nom dit le domaine ou l'action ; il ne recouvre pas un skill existant.
- [ ] La description commence par ce que fait le skill (verbe d'action + objet + résultat).
- [ ] Elle cite au moins trois situations de déclenchement concrètes et réalistes.
- [ ] Elle ne déclencherait pas le skill sur les cas négatifs du fichier de tests.
- [ ] Elle est écrite à la troisième personne, en français, sans jargon inutile.

## Corps de `SKILL.md`

- [ ] Les sections « Quand l'utiliser » et « Quand ne pas l'utiliser » sont cohérentes avec la description.
- [ ] Les étapes sont numérotées, impératives, vérifiables et dans le bon ordre.
- [ ] Aucune étape obligatoire ne nomme un outil propre à une plateforme.
- [ ] Le format de sortie attendu est explicite.
- [ ] Les informations manquantes ont une conduite à tenir (demander, valeur par défaut, arrêt).
- [ ] Le corps reste concis : le détail est dans `references/`, et le skill dit quand le lire.
- [ ] Aucune donnée personnelle, secret, chemin machine ou URL interne.
- [ ] Tout le texte est en français (hors clés YAML, commandes, noms de produits, `SKILL.md`).

## Ressources

- [ ] Chaque fichier de `references/`, `modeles/`, `scripts/` est utile et cité depuis `SKILL.md`.
- [ ] Les scripts s'exécutent sans dépendance externe, ont une aide et des messages en français.
- [ ] Les gabarits contiennent des repères `<…>` clairs à remplacer.

## Cas de test

- [ ] Au moins deux cas positifs **et** deux cas négatifs.
- [ ] Les requêtes ressemblent à de vraies demandes (ton, longueur, imprécision).
- [ ] Les cas négatifs sont **voisins** : même vocabulaire, autre intention.
- [ ] Chaque `attendu` est vérifiable (ce qui doit se produire, ou pourquoi rien ne doit se produire).
- [ ] Les cas ont été essayés au moins une fois sur une plateforme cible.

## Dépôt

- [ ] Ligne du skill ajoutée ou mise à jour dans le tableau des skills du `README.md`.
- [ ] Diagramme « Dépendances entre skills » à jour si le skill en cite un autre.
- [ ] Version mise à jour dans les quatre manifestes si la modification est publiée.

## Format de `tests/cas-de-test.json`

```json
{
  "skill": "jbw-<nom-du-skill>",
  "cas": [
    {
      "id": "positif-01",
      "type": "positif",
      "requete": "<demande réaliste qui doit déclencher le skill>",
      "attendu": "<comportement attendu, vérifiable>"
    },
    {
      "id": "negatif-01",
      "type": "negatif",
      "requete": "<demande voisine qui ne doit pas déclencher le skill>",
      "attendu": "<pourquoi le skill ne doit pas se déclencher, et ce qui convient à la place>"
    }
  ]
}
```

Règles :

- `skill` est égal au `name` du skill.
- `cas` contient au moins deux entrées de chaque `type` (`positif`, `negatif`).
- `id` est unique ; convention : `positif-NN`, `negatif-NN`.
- `requete` et `attendu` sont des chaînes non vides, en français.
