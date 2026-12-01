# Soutenance · parcours proposé de 6 à 8 minutes

## Préparer la session

Utiliser un profil de navigateur de démonstration dédié. Pour repartir de zéro, effacer les données **de l’origine de démonstration** dans ce profil, puis rouvrir l’aperçu en ligne. Cette opération efface aussi le cache PWA. Exécuter `npm run build` puis `npm run preview` et attendre le contrôle de la page par le Service Worker avant l’étape hors ligne. Garder le thème Automatique, aucun favori et la préférence de trajet sans marches décochée. Éviter de demander la géolocalisation. Pendant le parcours, utiliser les liens du menu pour conserver le journal de session.

| État initial | Manipulation | Résultat à montrer | Concept |
| --- | --- | --- | --- |
| Tableau de bord en mode réel | Ouvrir les observations du contexte et lire la provenance de l’heure, du réseau et du bâtiment. | Heure et réseau fournis par le navigateur. Le bâtiment du campus est inconnu. | Acquisition et incertitude. |
| Thème automatique | Dans le simulateur, appliquer **Déplacement normal vers un service**, puis **Faible luminosité**. | La page devient sombre dès l’application. Le comparatif explique la décision. Le tableau de bord conserve ce thème. | Chaîne perception–décision–adaptation et R01. |
| Scénario sombre | Réappliquer **Déplacement normal vers un service**, puis ouvrir Recommandations et déplier le premier score. | Le contexte d’études en journée met en tête la bibliothèque. Le détail explique chaque critère et son poids effectif. | Classement explicable et provenance des valeurs. |
| Bibliothèque disponible, besoin Étudier | Dans le simulateur, décocher la disponibilité de la bibliothèque et appliquer. Ouvrir sa fiche depuis l’annuaire. | La visite est désactivée. Le pôle informatique reste une autre visite compatible. Suivre son lien pour consulter son emplacement ou son trajet. | Contraintes d’éligibilité, R06, alternative pertinente. |
| Une destination peut être sélectionnée | Sur la carte, **Effacer l’itinéraire** s’il existe. Dans le simulateur, réappliquer **Déplacement normal vers un service**. | Carte et comparatif donnent 105 m fictifs entre bibliothèque et restaurant. | Dijkstra et conservation d’une destination choisie. |
| Trajet de 105 m | Appliquer **Passage principal temporairement fermé**, puis **Étudiant nécessitant un itinéraire sans marches**. | 144 m après fermeture. Le dernier préréglage rouvre le passage et impose un trajet accessible de 200 m. Les étapes expliquent le détour. | Recalcul du plus court chemin autorisé. |
| Plusieurs décisions dans la session | Ouvrir Journal, filtrer la catégorie Navigation et exporter la sélection. Enlever le filtre pour retrouver les adaptations de thème. | Événements NAV et règles de l’IHM horodatés. Le fichier JSON contient la sélection. | Traçabilité des décisions. |
| Page contrôlée et ressources précachées | Dans le simulateur, revenir au réel. Passer le navigateur en Offline, recharger normalement, ouvrir une fiche puis la carte. Rétablir le réseau. | L’en-tête suit la coupure et le retour. Les écrans se rechargent, un départ manuel permet de calculer un trajet. | Continuité de service, R03/R04 et ressources locales. |

Pour recommencer sans effacer le cache, rétablir la connexion, réinitialiser le simulateur, effacer le trajet sur la carte et réinitialiser le journal. Vérifier séparément les préférences du profil puisque la réinitialisation du contexte les conserve. Les [captures de la compilation](screenshots/) restent disponibles pour illustrer chaque étape.
