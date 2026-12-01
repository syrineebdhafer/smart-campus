# Architecture des phases 1 à 5

## Composants

Le gestionnaire Zustand est le point de publication. Les écrans envoient des intentions au store et lisent les résultats. Les quatre moteurs sont des modules TypeScript indépendants de React. Ils n’installent aucun écouteur et n’écrivent pas dans le stockage.

```mermaid
flowchart LR
  Browser["Horloge, réseau, fenêtre, thème, position autorisée"] --> Acquisition["Context Acquisition"]
  Acquisition --> Manager["Context Manager • Zustand"]
  Simulator["Context Simulator • brouillon et préréglages"] --> Manager
  Preferences["Profil • préférences déclarées"] --> Manager
  Manager <--> Storage["LocalStorage • scénario et préférences"]
  Manager --> Context["CampusContext effectif • valeur et provenance"]
  Context --> Reasoning["Context Reasoning • interpretContext"]
  Config["Catalogue et configuration fictifs"] --> Reasoning
  Reasoning --> Facts["Faits interprétés"]
  Manager --> Routes["Dijkstra • graphe, départ et contraintes"]
  Routes --> Ranking
  Routes --> UI
  Routes --> History
  Facts --> Ranking["Moteur de recommandation • recommend"]
  Preferences --> Ranking
  Ranking --> UI
  Ranking --> History
  Facts --> Engine["Adaptation Engine • adapt"]
  Previous["Vue précédente"] --> Engine
  Engine --> View["Vue adaptée et effets justifiés"]
  View --> Diff["R15 • transitions significatives"]
  Previous --> Diff
  Diff --> History["Journal, notifications et comparatif"]
  View --> UI["Adaptive UI • routes, composants et styles"]
  History --> UI
```

| Responsabilité | Implémentation |
| --- | --- |
| Perception | `context/acquisition.ts` échantillonne le navigateur. `simulation/contextSimulator.ts` valide les entrées fictives et conserve la compatibilité avec les scénarios enregistrés. |
| Centralisation | `context/contextManager.ts` construit le contexte effectif, garde la provenance, puis orchestre le raisonnement, la décision et la publication. |
| Interprétation | `engines/contextReasoning.ts` combine le calendrier et les observations pour déterminer l’ouverture, la prochaine ouverture, le niveau d’affluence, l’éclairage et la distance autorisée du graphe. Il reprend la période et les valeurs utilisateur et techniques du contexte. |
| Décision | `engines/adaptationEngine.ts` résout les priorités et l’hystérésis du thème. Les effets sont indexés par propriété de l’interface ou par service. |
| Application | `hooks/useTheme.ts` synchronise le thème, l’accessibilité et la disposition avec le document. Les composants lisent la vue pour ordonner les services, afficher les statuts, activer les actions et présenter les alertes. |
| Explication | `pages/Journal.tsx` filtre, réinitialise et exporte les événements. Le simulateur reprend les transitions du dernier scénario appliqué pour son comparatif. |
| Navigation | `engines/navigationEngine.ts` valide le graphe, filtre les passages et calcule les chemins minimaux. `engines/navigationEvents.ts` compare les trajets et explique les détours. |

## Séquence d’un changement de contexte

```mermaid
sequenceDiagram
  actor E as Étudiant
  participant S as Simulateur
  participant M as Context Manager
  participant R as Raisonnement
  participant A as Adaptation
  participant U as Interface abonnée
  E->>S: Choisir Service saturé puis appliquer
  S->>M: Scénario validé
  M->>R: Contexte effectif du lundi à 12 h 30
  R-->>M: Restaurant ouvert, affluence élevée
  M->>A: Faits et vue précédente
  A-->>M: Avertissement et conseil R07
  M->>A: Comparer les résultats visibles
  A-->>M: Transitions avec valeurs avant/après
  M->>U: Publier vue, journal, alertes et comparatif
  U-->>E: Afficher le conseil dans la fiche et les notifications
```

Un événement du navigateur suit la même chaîne à partir de la publication du contexte effectif. L’échantillonnage ignore les valeurs techniques inchangées. Une nouvelle minute peut modifier le contexte temporel sans provoquer de décision. Si elle franchit l’heure de fermeture d’un service, elle provoque une véritable adaptation.

## Données et durée de vie

Les préférences, le scénario et les lectures des messages statiques utilisent les clés locales existantes. Les événements, les notifications contextuelles, leur lecture et la sélection de visite vivent en mémoire pour la session. Le journal et les notifications retiennent chacun les 150 entrées les plus récentes. Réinitialiser le journal laisse la vue active et les notifications en place. L’export JSON contient la sélection filtrée, avec l’horodatage ISO de chaque événement.

Le journal reçoit les libellés des décisions et les observations nécessaires à leur explication. Il ne sérialise ni l’objet de contexte complet ni les coordonnées GPS. Le comportement dégradé préserve les fonctions déjà chargées. En production, le navigateur enregistre le Service Worker généré par Workbox. Celui-ci sert l’index précaché lors du rechargement d’une route React et retrouve les ressources locales par version. Le module de cycle de vie PWA transmet les propositions natives d’installation et de mise à jour aux composants du layout. Les préférences et les moteurs restent gérés par l’application. Le [diagramme de séquence PWA](PWA_OFFLINE.md) détaille ce flux.

## Publication du classement

Le raisonnement expose la plage d’ouverture et l’état opérationnel de chaque service. Le moteur de recommandation utilise ces faits, la distance autorisée calculée par Dijkstra, l’affluence et les déclarations du profil. Zustand publie le classement et les adaptations dans la même mise à jour. Le tableau de bord, l’annuaire, les fiches et les recommandations lisent le résultat commun. Une déconnexion laisse la consultation locale disponible.

Les changements de sélection alimentent le journal et les notifications avec des identifiants REC. Le simulateur conserve deux instantanés du classement pour expliquer le dernier scénario appliqué. Le détail du calcul est décrit dans le [modèle de recommandation](RECOMMENDATION_ENGINE.md).

Le graphe importe les bâtiments du catalogue. Le store associe le départ et les contraintes à quatre résultats Dijkstra, transmis à la carte et au moteur de recommandation. Dijkstra reste indépendant de React, de Zustand et du classement. Les liens de trajet présélectionnent explicitement un service. Le comparatif NAV du simulateur utilise les instantanés du store.
