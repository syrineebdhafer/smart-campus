# Règles d’adaptation du campus Horizon

## Principe de décision

À chaque publication du contexte effectif, le raisonnement interprète les observations. Le moteur d’adaptation produit une vue applicable immédiatement et une explication par effet. Le numéro de règle identifie une politique stable. Une priorité élevée l’emporte lorsque plusieurs règles revendiquent le même résultat. Des effets indépendants, comme le thème et la disposition, se composent.

Le calendrier, les seuils, la capacité du journal et les valeurs des anciens préréglages sont réunis dans `src/data/adaptationConfig.ts`. Le catalogue des règles, les conditions exécutables et la comparaison des effets sont dans `src/engines/adaptationEngine.ts`.

| Règle et nom | Priorité | Condition | Action appliquée et justification |
| --- | ---: | --- | --- |
| R01 · Lecture en faible lumière | 80 | Luminosité connue < 30 % et thème automatique | Appliquer le thème sombre pour faciliter la lecture en environnement sombre. |
| R02 · Lecture en pleine lumière | 80 | Luminosité connue > 40 % et thème automatique | Appliquer le thème clair. De 30 à 40 % inclus, retenir le dernier thème automatique afin d’éviter les basculements répétés. |
| R03 · Connexion interrompue | 90 | Connexion effective hors ligne | Activer le bandeau dégradé et émettre une notification. Maintenir les fonctions exécutées localement. |
| R04 · Connexion rétablie | 90 | Retour en ligne après interruption | Retirer le bandeau et signaler le rétablissement. Un démarrage en ligne ne produit pas d’alerte de rétablissement. |
| R05 · Fermeture planifiée | 100 | Campus ou service hors plage d’ouverture | Afficher la fermeture, calculer la prochaine ouverture commune au campus et au service, bloquer la sélection de visite et notifier la fermeture. |
| R06 · Service indisponible | 95 | Service signalé indisponible dans une plage ouverte | Désactiver le choix de ce service pour la visite en cours et annuler une sélection devenue invalide. Maintenir la consultation de la fiche et du plan. |
| R07 · Forte affluence | 70 | Service ouvert et affluence > 75 % | Signaler la saturation et suggérer un autre créneau. La phase ne dispose pas d’une prévision chiffrée du prochain créneau libre. |
| R08 · Proximité sur le campus | 50 | Bâtiment du scénario connu ou modifié | Recalculer « Sur place », « Même zone » ou « Autre zone ». Au retour au réel, retirer les indications spatiales fictives. |
| R09 · Démarche administrative | 65 | Besoin « Obtenir un document » | Présenter les services administratifs en tête de l’annuaire et dans les raccourcis contextuels. |
| R10 · Activité de révision | 60 | Activité « Études » | Mettre en avant les services de la catégorie Études pour faciliter l’accès aux espaces de travail. |
| R11 · Accessibilité renforcée | 100 | Préférence renseignée, différente de « Standard » | Agrandir les textes et les cibles interactives, renforcer le contraste, supprimer les transitions. Ces réglages sont communs aux deux thèmes. |
| R12 · Présentation compacte | 70 | Dispositif mobile ou fenêtre inférieure à 768 px | Passer les grilles des services, des panneaux du tableau de bord et des champs en une colonne. La navigation responsive existante reste pilotée par la fenêtre réelle. |
| R13 · Campus fermé | 100 | Jour fermé ou heure hors de la plage du campus | Afficher un bandeau avec les horaires fictifs. La fermeture s’applique à tous les services. |
| R14 · Information de secours | 10 | Contexte partiel ou mesure nécessaire absente | Signaler les observations manquantes. Garder un état de service inconnu en l’absence de confirmation, et utiliser le thème système en mode automatique si la luminosité est inconnue. |
| R15 · Traçabilité | 1 | Le résultat visible d’une décision change | Enregistrer la transition avec la règle métier, la catégorie, l’attribut, les valeurs, les décisions avant/après, la justification, le mode et l’instant. La règle de traçabilité ne génère pas d’entrée récursive. |

## Résolution des conflits

- **Thème.** Un choix manuel de profil passe avant le thème automatique. La mémoire du thème automatique évolue indépendamment. Revenir à « Automatique » reprend cette valeur. Sans luminosité, le thème système est utilisé. Si le navigateur ne l’expose pas, le thème de secours est clair.
- **Service.** La fermeture du calendrier précède l’indisponibilité déclarée. Une ouverture exige à la fois une plage ouverte et une disponibilité confirmée. Une affluence faible ne constitue jamais une preuve d’ouverture. Une forte affluence déclenche un conseil uniquement pour un service ouvert.
- **Mise en avant.** Si l’étudiant révise et cherche un document, R09 (65) l’emporte sur R10 (60). Cette priorité ordonne les catégories. Elle laisse visibles la disponibilité et la prochaine ouverture.
- **Sources.** Le gestionnaire applique les valeurs simulées avant le raisonnement. Les dimensions de fenêtre et le thème système restent observés. Une fenêtre étroite conserve une présentation compacte, y compris lors de la simulation d’un ordinateur.
- **Événements simultanés.** Une seule publication Zustand contient les effets du lot. Le journal place le lot le plus récent en premier et trie ses événements par priorité décroissante. Les égalités conservent l’ordre d’évaluation. Une condition qui reste vraie sans modifier le résultat visible ne crée pas une nouvelle entrée.

## Hypothèses et limites

Le campus fictif ouvre du lundi au samedi, de 07 h à 20 h. La bibliothèque suit ces mêmes jours de 08 h à 19 h. Le restaurant (11 h 30–14 h 30), le pôle informatique (08 h–18 h) et la scolarité (09 h–16 h) ouvrent du lundi au vendredi. Le début de plage est inclus, la fin est exclue. La prochaine ouverture tient compte des jours fermés. Les exceptions de calendrier et jours fériés restent hors modèle.

Les curseurs expriment des pourcentages simulés. Les anciens scénarios qualitatifs disposent de valeurs de démonstration explicites pour préserver leur lecture. Aucun capteur physique de luminosité ni comptage de personnes n’est connecté. L’action de visite conserve une sélection locale pour la session. Les GPS réels ne sont pas projetés sur le plan fictif. Une proximité de zone ne constitue pas une distance ni un itinéraire.
