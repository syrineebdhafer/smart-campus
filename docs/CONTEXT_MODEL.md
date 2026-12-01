# Modèle du contexte d’utilisation

## Périmètre de la phase 2

Smart Campus décrit une situation à un instant donné dans un objet `CampusContext`. Cet objet est l’entrée prévue des futurs moteurs. Il expose cinq catégories, un mode actif et l’horodatage de la dernière publication. Le catalogue de bâtiments appartient au campus fictif Horizon.

Chaque attribut métier utilise `Datum<T>`, une union TypeScript discriminée par `source`. Une observation exploitable contient une valeur de type `T`. Une observation indisponible contient explicitement `null`. Une connexion hors ligne et un service fermé ont une valeur booléenne `false`, distincte de l’absence de renseignement.

| Identifiant | Provenance affichée | Exemple |
| --- | --- | --- |
| `real` | Réelle | Largeur de la fenêtre ou heure lue dans le navigateur |
| `declared` | Déclarée | Besoin choisi dans le profil |
| `simulated` | Simulée | Affluence imposée au restaurant |
| `unavailable` | Indisponible | Position avant autorisation ou après refus |

## Attributs et types

| Catégorie | Attributs du contexte effectif | Type de valeur | Origine et signification |
| --- | --- | --- | --- |
| Utilisateur | `profile` | `string` | Identité étudiante fictive du démonstrateur, toujours signalée comme simulée |
| Utilisateur | `theme` | `Theme` | Choix clair ou sombre déclaré. Avant le premier choix, la préférence est indisponible et l’interface utilise son thème clair initial. |
| Utilisateur | `activity`, `need`, `accessibility` | Unions de chaînes définies dans `types/campus.ts` | Déclarations facultatives du profil en mode réel. Le scénario fournit ses propres valeurs. L’accessibilité exprime ici une préférence parmi quatre options. |
| Spatial | `position` | `Position` | Latitude et longitude en degrés, précision en mètres. Lecture ponctuelle après une action explicite. |
| Spatial | `placeId`, `building`, `zone` | `string` | Lieu simulé choisi, bâtiment et zone associés dans le catalogue. Indisponibles en mode réel. |
| Temporel | `date`, `time` | `string` | Date civile locale au format AAAA-MM-JJ et heure sur 24 heures au format HH:mm, issues du navigateur ou du scénario. |
| Temporel | `weekday`, `period` | `string` | Jour français calculé à partir de la date. Matin de 6 h à 11 h 59, après-midi de 12 h à 17 h 59, soirée de 18 h à 21 h 59, nuit pour les autres heures. La provenance suit celle du temps d’entrée. |
| Environnemental | `light` | Faible, modérée ou forte | Valeur qualitative simulée. |
| Environnemental | `services[id].crowd`, `services[id].available` | Niveau d’affluence, `boolean` | Couple propre à chaque service. Une forte affluence et la fermeture sont modélisées indépendamment. Les deux valeurs sont indisponibles en mode réel. |
| Technique | `online` | `boolean` | État réseau indiqué par le navigateur ou valeur choisie en simulation. |
| Technique | `width`, `height` | `number` | Dimensions de la fenêtre en pixels CSS, observées dans les deux modes. |
| Technique | `device` | Mobile, tablette ou ordinateur | Estimation d’après la largeur. Mobile sous 768 px, tablette de 768 à 1023 px, ordinateur à partir de 1024 px. Valeur modifiable en simulation. |
| Technique | `systemTheme` | `Theme` | Préférence de couleur exposée par la requête média du navigateur, indépendante du choix d’affichage de l’étudiant. |
| Métadonnées | `mode`, `updatedAt` | `Mode`, `string` ISO 8601 | Mode réel ou simulation et instant réel de publication. Le tableau de bord affiche l’horodatage dans le fuseau du navigateur. |

## Cycle d’acquisition

1. Le gestionnaire valide les données locales. Une première visite démarre en mode réel. Un scénario valide précédemment appliqué est restauré, y compris un ancien scénario de la phase 1. Les choix de profil et les lectures de notifications sont conservés séparément.
2. Le gabarit commun installe une seule observation pour l’ensemble des routes. Le navigateur est échantillonné au montage, toutes les dix secondes et sur les événements réseau, redimensionnement, changement de préférence système, visibilité et réaffichage de page. La comparaison des échantillons évite de republier un état identique.
3. En mode réel, la commande **Demander ma position** déclenche une lecture ponctuelle. Un refus, un dépassement du délai de dix secondes ou une position inaccessible entraîne un message dans le simulateur. Un changement de mode ou une réinitialisation invalide les réponses encore en attente.
4. L’étudiant édite un brouillon ou sélectionne un préréglage. **Appliquer le scénario** valide les entrées et publie ensemble les valeurs simulées. Les événements du navigateur peuvent encore actualiser la taille réelle et le thème système. Les valeurs pilotées par le scénario restent stables.
5. **Revenir au contexte réel** reprend immédiatement un échantillon du navigateur. **Réinitialiser** efface en plus le brouillon dans le formulaire et restaure ses valeurs de départ. Les deux actions abandonnent le scénario actif et libèrent toute position mémorisée. Les préférences déclarées restent disponibles.
6. Zustand notifie les abonnés. Le tableau de bord affiche la situation effective et les sources. Au démontage du gabarit, la fonction de nettoyage retire les écouteurs et arrête l’intervalle.

```mermaid
flowchart TD
  Browser["Navigateur · temps, réseau, fenêtre, thème"] --> Acquisition["Acquisition"]
  GPS["Position sur demande"] --> Acquisition
  Acquisition --> Manager["Context Manager · Zustand"]
  Profile["Préférences déclarées"] --> Manager
  Scenario["Simulateur · brouillon validé"] --> Manager
  Store["LocalStorage · préférences et scénario"] <--> Manager
  Manager --> Context["CampusContext · mode et horodatage"]
  Context --> U["Utilisateur"]
  Context --> S["Espace"]
  Context --> T["Temps"]
  Context --> E["Environnement"]
  Context --> D["Équipement"]
  Context --> Dashboard["Tableau de bord · valeur et provenance"]
```

## Exemple reproductible

Choisir **Campus fermé en soirée** dans le simulateur. Avant application, le tableau de bord conserve le contexte précédent. Après application, il indique 21 h, la période « Soirée » et quatre services fermés, chacun de source simulée. Redimensionner la fenêtre actualise ses dimensions. Revenir au contexte réel rétablit l’heure locale et rend la disponibilité des quatre services indisponible.

## Limites techniques

La position dépend des capacités, de l’autorisation et du contexte de sécurité du navigateur. Les coordonnées précises restent exclusivement en mémoire. Le plan utilise les coordonnées graphiques fictives du catalogue. La localisation d’un bâtiment réel demanderait un référentiel géographique approprié.

La largeur mesure la fenêtre de consultation, ce qui limite la fiabilité de l’estimation du dispositif. L’état réseau reflète l’indication du navigateur et ne garantit pas la joignabilité d’un service. L’horloge dépend de l’appareil et les navigateurs peuvent ralentir les intervalles en arrière-plan. La reprise de visibilité déclenche une nouvelle lecture.

La luminosité, l’affluence et la disponibilité dépendent exclusivement du scénario. La préférence d’accessibilité alimente le modèle pour les futurs moteurs. Les règles d’adaptation, le classement des recommandations et le calcul de trajet relèvent des phases suivantes.

## Résultats de validation du 30 novembre 2026

| Vérification | Résultat observé |
| --- | --- |
| `npm run build` | TypeScript et compilation de production Vite réussis, code de sortie 0 |
| `npm run lint` | ESLint terminé avec le code 0 |
| `npm test` | 26 tests réussis dans deux fichiers, code 0 |
| Tests du contexte | 17 cas, dont les sept préréglages, la restauration de données de phase 1, les déclarations persistées, le passage à minuit, les événements réseau et média, le nettoyage et l’isolation des modes |
| Tests d’interface | Neuf cas, dont les sept parcours de phase 1, un aller-retour simulation/réel et la déclaration d’une préférence depuis le profil |

Les tests d’acquisition utilisent jsdom, des événements contrôlés et une horloge de test. Le refus de localisation, le succès et la réponse tardive sont vérifiés avec un fournisseur GPS de test. La validation ne demande aucune coordonnée personnelle.

## Phase 5 · Contexte de navigation

Le scénario accepte les champs facultatifs `closedPassages` (identifiants de passages fictifs), `routeStepFree` (booléen simulé) et `routeDestination` (service cible proposé). Les anciens scénarios restent lisibles. La préférence déclarée `stepFreeRequired` du profil reste prioritaire. Le choix manuel de départ est un identifiant du graphe gardé en session ; il ne modifie pas les observations GPS ni le bâtiment du scénario. Le simulateur reprend son propre départ à l’application.

Le raisonnement transmet l’identifiant du lieu du campus lorsqu’il est connu. Les zones restent affichables pour l’orientation. Le classement utilise désormais la distance du trajet autorisé. Une position géographique réelle seule laisse cette distance inconnue.
