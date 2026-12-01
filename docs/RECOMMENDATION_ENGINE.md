# Recommander une visite sur le campus Horizon

## Objectif

Pour un besoin étudiant donné, le moteur identifie les visites possibles maintenant, explique leur ordre et garde visibles les services fermés, indisponibles, à confirmer ou hors besoin. Il s’exécute localement à chaque publication du contexte effectif. Le même résultat alimente tous les écrans.

## Données et critères

Le moteur consomme les faits du raisonnement, notamment la plage horaire, l’état du service, la prochaine ouverture, l’affluence et la proximité. Le profil fournit un favori facultatif et une exigence explicite d’accès sans marches. Ces préférences persistent et s’appliquent aussi aux scénarios simulés. Les réglages de contraste et de taille du texte ne permettent pas d’inférer une contrainte de déplacement.

| Critère | Poids nominal | Normalisation et justification |
| --- | ---: | --- |
| Besoin et activité | 35 | Une correspondance de catégorie vaut 100, une incompatibilité 0. Si les deux indications sont exploitables, le besoin compte pour 80 % et l’activité pour 20 % de ce critère. Une seule indication exploitable porte tout le poids. L’objectif de visite prime lors du filtrage. |
| Proximité | 25 | La distance autorisée de Dijkstra donne max(0, 100 × (1 − distance / 300)). Le trajet depuis un départ manuel utilise le même calcul. |
| Horaires | 20 | Une plage ouverte vaut 100 et une plage fermée 0. Le raisonnement vérifie les horaires du campus et du service. La disponibilité opérationnelle est contrôlée séparément. |
| Affluence favorable | 15 | Pour un taux simulé de 0 à 100 %, les points valent 100 moins ce taux. Un service moins fréquenté est favorisé. |
| Préférence utilisateur | 5 | Le service désigné comme favori reçoit 100 et les autres 0. En l’absence de favori, ce critère est exclu pour tous. Son poids réduit permet de personnaliser sans contourner les contraintes. |

Les poids et les correspondances de catégories sont dans `src/data/recommendationConfig.ts`. La normalisation des mètres fictifs est centralisée dans `src/data/campusGraph.ts`. Le seuil de saturation du raisonnement reste défini dans `src/data/adaptationConfig.ts` et partagé avec la phase 3.

## Score et informations partielles

Pour l’ensemble **K** des critères connus, avec un poids nominal **wᵢ** et une valeur normalisée **vᵢ**, le poids appliqué est **pᵢ = 100 × wᵢ / Σⱼ∈K wⱼ**. Le score est **S = Σᵢ∈K (pᵢ × vᵢ / 100)**.

Une donnée absente reçoit un poids effectif nul. Le score est signalé comme partiel dès qu’un critère entier est exclu. Si aucun critère n’est connu, le score est indéterminé. Le panneau de détail montre aussi les données manquantes au sein d’un critère, par exemple une activité non renseignée. Le classement emploie les valeurs avant arrondi, puis l’interface présente une décimale au plus.

## Éligibilité et alternatives

1. Associer « Étudier » aux services d’études, « Se restaurer » à la restauration et « Obtenir un document » à la scolarité. Un besoin explicite incompatible exclut le service même si l’activité concorde. En l’absence de besoin, une activité d’études ou de démarches administratives peut indiquer la catégorie recherchée. Le catalogue ne documente aucun service de repos. « Trouver un bâtiment » sans destination n’identifie pas de service précis.
2. Vérifier les contraintes d’accès déclarées. Dans le catalogue fictif, bibliothèque, restaurant et scolarité disposent d’un accès sans marches. Le pôle informatique a un accès non documenté. Une exigence d’accès exclut un service incompatible et empêche de recommander immédiatement un accès inconnu.
3. Une fermeture planifiée donne un service ultérieur avec la prochaine ouverture calculée. Une indisponibilité opérationnelle n’autorise aucune prédiction de rétablissement. Une visite immédiate exige un état ouvert confirmé. Les services restent tous consultables dans l’annuaire.
Un trajet impossible depuis un départ connu exclut la visite immédiate. Un départ inconnu exclut seulement le critère de proximité.

4. Parmi les visites immédiates, placer les services sans saturation connue avant ceux dont la saturation est constatée, puis trier par score décroissant. L’identifiant stable du service départage les égalités. Tous les services, même écartés, disposent d’une explication de leur éligibilité.
5. Pour remplacer un service fermé ou indisponible, proposer seulement les autres visites compatibles et confirmées. Pour éviter la saturation d’un service ouvert, une alternative doit aussi avoir une affluence connue sous le seuil d’alerte ou égale à celui-ci. La fiche indique l’absence de solution compatible lorsqu’il n’y en a aucune.

### Pseudocode

```text
Pour chaque service du catalogue :
    Lire les faits interprétés et les préférences
    Déterminer son éligibilité
    Construire les cinq critères avec leurs observations
    Exclure les valeurs absentes et renormaliser les poids
    Conserver le score, les critères et la justification
Trier les visites immédiates par saturation, score et identifiant
Publier le premier choix, les autres visites et les résultats du catalogue
Comparer les sélections précédente et courante pour le journal
```

```mermaid
flowchart TD
    A["Changement du contexte ou du profil"] --> B["Faits du raisonnement"]
    B --> C["Vérifier besoin, accès, horaire et disponibilité"]
    C --> D["Normaliser les critères connus et calculer le score"]
    D --> E{"Visite immédiate confirmée ?"}
    E -->|Oui| F["Classer les candidats et choisir les alternatives"]
    E -->|Non| G["Expliquer la limite ou la prochaine ouverture"]
    F --> H["Publier un résultat commun aux écrans"]
    G --> H
    H --> I{"Sélection significativement différente ?"}
    I -->|Oui| J["Journal REC et notification si utile"]
    I -->|Non| K["Actualiser le détail sans nouvelle alerte"]
```

## Calculs vérifiés

Scénario initial du lundi à 09 h 30, à la bibliothèque, avec le besoin « Étudier », l’activité « Études » et une affluence de 20 % dans les deux services d’études.

| Service | Pertinence | Proximité | Horaires | Affluence favorable | Sans favori | Bibliothèque favorite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bibliothèque centrale | 100 | 100 | 100 | 80 | 92 × 100 / 95 ≈ **96,8** | 92 + 5 = **97** |
| Pôle informatique | 100 | 73⅓ (80 m) | 100 | 80 | 85⅓ × 100 / 95 ≈ **89,8** | **85⅓** |

Le test de renormalisation vérifie ces scores avant arrondi. À 18 h, le pôle informatique ferme et la bibliothèque reste ouverte jusqu’à 19 h. La sélection change même si l’étudiant se trouve au pôle informatique. Pour un repas, si le restaurant devient indisponible, le catalogue ne fournit aucune alternative compatible.

## Traçabilité et limites

Les identifiants **REC-CHOIX**, **REC-RETRAIT**, **REC-ALTERNATIVES** et **REC-BESOIN** distinguent les événements de recommandation des règles R01 à R15. Une variation de score qui conserve la sélection et son ordre ne produit aucune alerte. Le simulateur conserve les résultats avant et après l’application du scénario et affiche les écarts par service, y compris lorsque le journal reste silencieux.

Les horaires, les caractéristiques d’accès et la carte sont des données fictives. Une prochaine ouverture planifiée ne garantit pas la disponibilité future. Le GPS réel n’est pas utilisé pour déterminer une proximité. Le [moteur de navigation](NAVIGATION_ENGINE.md) calcule les itinéraires. Après précache, le classement et ses justifications restent consultables lors du rechargement hors ligne.
