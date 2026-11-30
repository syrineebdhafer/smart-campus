# Journal de développement — Smart Campus

## 30 novembre 2026 · Phase 1

### Objectif et état initial

Le projet contenait le démarrage React et TypeScript de Vite. L’inspection du manifeste et des modules installés a confirmé la présence de React, React Router, Zustand, Lucide React, Tailwind CSS 4, du plugin Tailwind pour Vite, de Vitest et de Testing Library. La phase a conservé ces dépendances. Le point d’entrée HTML déclare désormais le français et charge l’espace étudiant.

### Décisions techniques

| Module | Décision et portée |
| --- | --- |
| Context Acquisition | Le contrat asynchrone de `context/acquisition.ts` prépare l’intégration d’une source. La phase utilise uniquement des valeurs saisies. |
| Context Manager | Zustand centralise le scénario courant, le thème et les notifications lues. Chaque action enregistre sa partie d’état dans LocalStorage. |
| Context Reasoning | Un contrat transforme un contexte en signaux interprétés. Les règles seront définies avec les scénarios des TD. |
| Adaptation Engine | Un contrat prépare des décisions horodatées et motivées à partir de signaux. Le journal pourra restituer ces décisions. |
| Recommendation Engine | Le contrat prévoit une liste de services issue du contexte. Les suggestions actuelles sont des exemples fixes identifiés dans les écrans. |
| Navigation Engine | Le contrat prévoit un trajet sous forme de points entre le contexte courant et un service. Le plan affiche actuellement la position du bâtiment sélectionné. |
| Adaptive UI | Le gabarit commun adapte la navigation à la largeur disponible. Le tableau de bord observe le contexte partagé et le thème répond à une préférence explicite. |
| Context Simulator | Un formulaire édite un brouillon. La validation du lieu, de l’activité et de l’heure précède l’application du scénario. |

Tailwind 4 est intégré avec `@tailwindcss/vite` et l’import CSS de Tailwind. Les variables de couleur et les styles des composants maintiennent la cohérence entre les pages. Le plan isométrique utilise les mêmes identifiants que l’annuaire. Un paramètre de recherche dans l’URL conserve le lieu sélectionné lors du passage d’une fiche à la carte.

### Apport aux travaux dirigés

| TD | Élément observable dans cette phase |
| --- | --- |
| TD1 · Contexte | Le modèle décrit la provenance simulée, le lieu, l’heure et l’activité. Les valeurs sont contrôlées au chargement du stockage. |
| TD2 · Tâches | Le parcours « trouver un service → lire ses horaires → le localiser » relie trois interfaces et fait l’objet d’un test. |
| TD3 · Architecture | L’acquisition, la gestion de l’état et les contrats des moteurs disposent de fichiers indépendants. Les types métier sont partagés. |
| TD4 · Adaptation | Deux comportements sont observables dès cette phase, le menu compact sur écran étroit et le changement de thème choisi par l’étudiant. L’adaptation automatique reste à construire. |
| TD5 · Simulation | Le simulateur permet de rejouer un scénario déterministe. Une modification validée se répercute sur le tableau de bord. |

### Interfaces et données

Les routes `/`, `/services`, `/services/:id`, `/carte`, `/recommandations`, `/notifications`, `/profil`, `/simulateur` et `/journal` couvrent les neuf interfaces. Le catalogue contient quatre bâtiments fictifs. Deux suggestions illustrent la présentation des recommandations et deux messages permettent de tester le suivi des lectures.

Une recherche sans résultat, un service inconnu, une adresse inconnue et un journal vide disposent de messages dédiés. Un identifiant de lieu inconnu sur la carte déclenche un avertissement et affiche la bibliothèque. Si l’écriture dans le stockage échoue, l’interface conserve l’état en mémoire et signale la limite de persistance.

### Vérifications effectuées

| Vérification | Résultat observé |
| --- | --- |
| `npm run build` | Compilation TypeScript et production Vite réussies. |
| `npm run lint` | Analyse terminée avec un code de sortie nul après correction d’un export incompatible avec Fast Refresh. |
| `npm test` | Sept tests réussis sous Vitest et jsdom. La suite parcourt le menu, les fiches et la carte, la saisie d’un scénario, la recherche vide, deux erreurs de route, le thème et la lecture d’un message. |
| Aperçu de production | La racine servie par Vite Preview a répondu HTTP 200. Le navigateur intégré a confirmé l’ouverture du menu compact, le retour au tableau de bord et la fermeture du menu après navigation. |

Ces vérifications couvrent la phase d’interface. Elles ne mesurent ni la pertinence de recommandations automatiques ni les performances d’un futur calcul de trajet.

### Travaux restants

Formaliser les règles de raisonnement, relier leurs résultats aux adaptations de l’IHM, calculer et expliquer les recommandations, définir le graphe piéton du campus et calculer les itinéraires. Une fois ces moteurs intégrés, alimenter le journal avec les décisions effectivement produites et évaluer les scénarios des cinq TD.

## 30 novembre 2026 · Phase 2 — Modélisation et acquisition

### Évolution de l’architecture

Le contexte plat de phase 1 devient un modèle à cinq catégories. Chaque valeur porte sa provenance. Les contrats des futurs moteurs utilisent le type enrichi. Le simulateur garde un brouillon indépendant du contexte effectif. Les sept préréglages illustrent l’arrivée matinale, les démarches administratives, la saturation, la fermeture en soirée, la perte de connexion, la faible luminosité et un besoin d’accessibilité.

Le gestionnaire réutilise les clés de stockage du scénario, du thème et des notifications. Il sait relire le format court de la phase 1. Une clé supplémentaire conserve les déclarations de profil. Les coordonnées reçues sur demande restent en mémoire et tout changement de mode invalide une requête de localisation encore en cours. Le dictionnaire des services fournit le bâtiment et la zone exclusivement en simulation.

### Parcours et lien avec les TD

Le TD1 se matérialise dans le tableau de bord par les attributs, leur valeur et leur provenance. Le TD3 distingue acquisition, gestion et projection du contexte effectif. Le TD5 dispose d’un cycle de préparation, application et retour au réel. Le scénario de fermeture en soirée permet par exemple de constater les quatre fermetures simulées, puis de retrouver des disponibilités inconnues après retour au contexte réel. Cette transition prépare l’évaluation de futures règles d’adaptation.

### Vérifications et limites

Le build et le lint se terminent avec le code 0. Vitest valide 26 tests répartis entre 17 tests du contexte et neuf tests d’interface. Les sept tests de navigation et d’interaction de la phase 1 restent opérationnels. Les tests reproduisent aussi les changements d’heure, de réseau, de taille de fenêtre et de thème système, ainsi que le refus de géolocalisation et une réponse tardive après changement de mode.

Le [modèle contextuel](CONTEXT_MODEL.md) consigne le dictionnaire des attributs, le diagramme, le cycle d’acquisition et les limites techniques. Les moteurs de décision, de recommandation et d’itinéraire constituent les prochaines étapes. Aucun backend ni paquet applicatif supplémentaire n’a été introduit.
