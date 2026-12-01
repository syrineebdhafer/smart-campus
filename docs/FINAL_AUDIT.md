# Audit final de Smart Campus

Audit du 1er décembre 2026 sur la compilation de production. Périmètre local sous Windows, Chrome 158.0.8127.37, profils de test isolés, campus et étudiant fictifs. Les captures proviennent de l’aperçu Vite. Aucune demande de coordonnées GPS pendant les captures.

## Anomalies reproduites et corrections

| Observation initiale | Intervention | Contrôle |
| --- | --- | --- |
| Le simulateur dépassait la largeur de la page de 74 px à 360 px et de 44 px à 390 px. Une longue option imposait sa largeur à la grille. | Colonne de grille réductible, champs et groupes bornés par leur conteneur. | Reprise des mêmes mesures dans Chrome, puis mesure en mode renforcé. |
| L’ouverture du menu mobile laissait le focus sur le bouton derrière le panneau. | Focus sur Fermer, arrière-plan inerte, parcours Tab/Maj+Tab contenu dans le menu, Échap restaure le déclencheur. La sélection d’un lien rend le focus au contenu. | Ouverture au clavier et restauration du focus contrôlées dans Chrome à 390 px. |
| Les pages d’erreur de route et de service commençaient par un titre de niveau 2. | Titre principal dans les deux pages d’erreur. Le composant d’état vide conserve son niveau 2 lorsqu’il appartient à une page. | Deux cas Vitest ajoutés avec vérification du titre et du lien de retour. |
| Le panneau d’accueil et les alertes gardaient leur présentation claire en thème sombre. Le focus des détails du score dépendait du style natif. | Surface et texte du bandeau adaptés au thème, couleurs d’alerte sombres, focus explicite des résumés, cibles de menu de 44 px et respect de la réduction des transitions. | Captures clair/sombre, comparaison des couleurs CSS, vérification clavier. |
| Cinq fichiers du modèle Vite subsistaient. Le sprite public inutilisé était précaché. | Après recherche des références, retrait de `src/App.css`, des trois anciens visuels de `src/assets` et de `public/icons.svg`. | Compilation réussie et inventaire Cache Storage ramené de neuf à huit URL. |
| Des documents décrivaient encore le démarrage hors ligne comme futur et la proximité du classement par zone. | Actualisation des descriptions, guide de déploiement statique et distinction entre résultats historiques et actuels. | Relecture des documents avec le code des moteurs et la sortie de la compilation. |

## Résultats par interface

| Interface | Vérifications et observations |
| --- | --- |
| Tableau de bord | Modes réel et simulé, provenance des observations, thème sombre par luminosité, accessibilité renforcée et bandeau lors d’une vraie coupure navigateur. |
| Annuaire | Recherche sans résultat, priorités et liens vers les fiches et la carte. Le message vide propose de modifier la recherche. |
| Fiche de service | Service ouvert, fermé et indisponible. La sélection de visite est bloquée en cas d’indisponibilité. Pour la bibliothèque indisponible en journée, la fiche propose une autre visite compatible. Retour à l’annuaire depuis une adresse invalide. |
| Carte | Destination depuis un lien, départ manuel, calcul local. L’agrandissement modifie le viewBox et le recentrage le restaure. La sélection peut être effacée. |
| Recommandations | Score détaillé, bibliothèque en tête dans le scénario d’études, absence de visite immédiate le soir et prise en compte des données inconnues. |
| Notifications | Transitions R03/R04, prévention des répétitions et persistance de la lecture couvertes par Vitest. Ouverture directe en ligne et hors ligne dans Chrome. |
| Profil | Favori enregistré retrouvé après rechargement hors ligne et après changement de version. Préférence manuelle de thème prioritaire dans la suite d’adaptation. |
| Simulateur | Dix préréglages sélectionnés et appliqués via le formulaire de la version compilée. Le comparatif expose les sorties des moteurs. Le signal réseau du navigateur reste distinct de celui du scénario. |
| Journal | Événements après adaptation, présentation chronologique, filtres testés, état vide après réinitialisation et export désactivé sur sélection vide. |

## Responsive et accessibilité

La mesure compare la largeur défilable du document à celle de la fenêtre avec une tolérance de 1 px. Les tests ont redimensionné la fenêtre réelle de Chrome. Une seconde passe a conservé le scénario d’accessibilité renforcée.

| Fenêtre | Pages sans débordement horizontal, standard | Pages sans débordement horizontal, renforcé |
| --- | ---: | ---: |
| 360 × 800 | 9/9 | 9/9 |
| 390 × 844 | 9/9 | 9/9 |
| 768 × 1024 | 9/9 | 9/9 |
| 1280 × 800 | 9/9 | 9/9 |
| 1920 × 1080 | 9/9 | 9/9 |

La passe renforcée vérifie aussi un titre principal par page et un libellé associé ou accessible pour chaque champ contrôlé. Le plan SVG possède un nom accessible et les étapes de trajet sont lisibles sous forme de texte. Les états critiques sont exprimés par des mots. Les rapports de contraste calculés à partir des couleurs CSS sont de 6,06:1 pour le texte secondaire sur carte claire, 8,63:1 sur carte sombre, 5,17:1 pour le bouton primaire et 8,50:1 pour l’alerte sombre. Ces échantillons ne couvrent pas tous les éléments et états.

## Chaîne pervasive et algorithmes

Les acquisitions publient des observations sourcées dans le gestionnaire Zustand. Le raisonnement interprète les horaires et les données disponibles, puis les moteurs publient les décisions dans la même transition d’état. Les composants abonnés réagissent au scénario appliqué. Le comparatif et le journal lisent les résultats effectifs. Les quinze politiques sont détaillées dans le [catalogue des règles](ADAPTATION_RULES.md).

Les tests couvrent R01/R02 aux deux seuils, la priorité manuelle, les transitions réseau R03/R04, le calendrier et la disponibilité R05/R06/R13, le seuil d’affluence R07, la proximité R08, la priorité R09/R10, les changements d’accessibilité et de disposition R11/R12, le contexte partiel R14 et la limitation des événements R15. Le contrôle navigateur applique les dix préréglages sans rechargement entre deux applications.

Les poids du classement sont 35, 25, 20, 15 et 5 pour cent. Les critères inconnus sortent du dénominateur. La moyenne pondérée des critères connus conserve l’intervalle 0–100. L’éligibilité à une visite est vérifiée indépendamment du score. Les tests comparent les contributions, les variations de classement et les cas sans alternative. [Exemples chiffrés](RECOMMENDATION_ENGINE.md).

Le graphe comporte huit sommets et dix passages à poids strictement positifs. Les fermetures, les restrictions de sens et les marches sont prises en compte avant la relaxation. Les tests vérifient le chemin minimal, un graphe déconnecté, l’absence de trajet accessible et l’arrivée sur place. Du même départ au restaurant, les valeurs vérifiées sont 105 m, 144 m en cas de fermeture et 200 m sans marches. [Détail du calcul](NAVIGATION_ENGINE.md).

## Compilation, PWA et dépôt

- `npm run build` et `npm run lint` réussis. `npm test` réussit avec **90 tests dans six fichiers**, dont les 88 tests antérieurs.
- `scripts/audit-ui.cjs` a vérifié 90 vues, le clavier mobile et le zoom. Aucune erreur console ou exception de page sur ses parcours. [17 captures PNG](screenshots/) produites en 1280 × 900, sauf la capture mobile en 390 × 844.
- `scripts/verify-offline.cjs` a retrouvé le manifeste, l’index, la feuille de styles, le JavaScript, le favicon et trois icônes PNG dans le cache. Neuf routes ouvertes directement puis rechargées normalement en mode Offline, réponses fournies par le Service Worker. Trajet de 200 m, recommandation et favori conservés. Retour en ligne observé. Zéro erreur d’installabilité signalée par Chrome.
- `scripts/verify-update.cjs` a servi successivement deux compilations différentes sur une même origine locale. L’application a présenté la mise à jour en gardant un brouillon de simulateur à 14 h 17. Le clic de confirmation a déclenché un rechargement. Le favori a été retrouvé dans le profil.
- Vérification du fichier d’exclusions et recherche de références aux ressources retirées. Aucun motif courant de clé privée, jeton GitHub ou clé d’accès recherché dans les fichiers du projet n’a été retrouvé. Les dépendances, le dossier de compilation, les fichiers d’environnement et les résultats temporaires sont ignorés. Ce contrôle porte sur l’arborescence de travail.

## Couverture restante et préparation de la publication

La validation responsive est une émulation de dimensions sous Chrome de bureau. Les gestes tactiles sur appareil, l’installation système iOS/Android, Safari, Firefox et les lecteurs d’écran restent à vérifier. Aucun audit WCAG complet, test utilisateur, mesure Lighthouse ou essai de charge n’a été réalisé. Le fonctionnement hors ligne exige un premier cache réussi. Les données du campus et les distances sont fictives.

Avant publication, choisir l’URL et sa base, compiler pour cette base, configurer HTTPS et le retour des routes applicatives vers l’index. Contrôler sur l’hébergement retenu une ouverture directe de fiche, les types MIME du manifeste et du worker, l’installation puis le rechargement hors ligne. Faire correspondre les objectifs des TD aux supports originaux avec l’enseignant. Le [guide de soutenance](DEMO_GUIDE.md) donne le parcours reproductible.
