# Smart Campus

Projet du module Informatique Pervasive et IHM. Les neuf interfaces en français permettent d’explorer le campus fictif Horizon, d’observer le contexte du navigateur et de rejouer dix scénarios étudiants. L’application fonctionne dans le navigateur, sans backend ni clé d’API.

## Démarrage

Environnement de validation utilisé sous Windows avec Node.js 24 et npm. Sur une nouvelle copie, installer les dépendances verrouillées avec `npm ci`, puis lancer `npm run dev`. Ouvrir l’adresse locale indiquée par Vite.

| Commande | Résultat |
| --- | --- |
| `npm run build` | Vérifie les types et produit le site dans `dist/` |
| `npm run preview` | Sert localement la dernière compilation |
| `npm run lint` | Analyse les fichiers TypeScript et React |
| `npm test` | Exécute les tests unitaires et d’intégration Vitest |

## Parcours de démonstration

1. Ouvrir **Simulateur de contexte**, choisir le restaurant, une pause et 12 h 30, puis appliquer le scénario.
2. Revenir au **Tableau de bord** pour retrouver ces trois valeurs.
3. Dans **Services universitaires**, rechercher le restaurant, ouvrir sa fiche puis choisir **Localiser sur la carte**. Changer de bâtiment depuis la carte et consulter sa fiche.
4. Ouvrir **Profil et préférences**, sélectionner le thème sombre puis recharger la page. Le thème, le scénario et les lectures de notifications sont conservés pour cette origine dans le navigateur.

L’annuaire et les recommandations mettent en avant une catégorie selon le besoin et l’activité. Les visites immédiates sont classées et leurs scores expliqués. Le journal présente les décisions automatiques de la session et permet de les exporter en JSON. Le mode actif détermine la date et l’heure affichées. La section **Observations du contexte** précise la provenance de chaque valeur. Le [modèle contextuel](docs/CONTEXT_MODEL.md) décrit l’acquisition, les attributs et les limites.

## Organisation

React Router relie les écrans de `src/pages`. Les composants communs et le plan isométrique figurent dans `src/components`. Zustand gère l’état de session dans `src/context`. Les moteurs de raisonnement, d’adaptation, de recommandation et de navigation figurent dans `src/engines`, les types métier dans `src/types` et le jeu de données dans `src/data`. La simulation, les effets liés au thème, le stockage et les tests sont regroupés respectivement dans `src/simulation`, `src/hooks`, `src/utils` et `src/tests`.

Une installation sur un hébergement statique devra rediriger les routes applicatives vers `index.html` pour permettre l’ouverture directe d’une fiche.

Le [journal de développement](docs/DEVELOPMENT_LOG.md) détaille les décisions, les liens avec les cinq TD, les validations et les travaux restants.


## Démontrer l’adaptation dynamique

Dans **Profil et préférences**, choisir le thème **Automatique**. Appliquer **Faible luminosité** dans le simulateur, puis déplacer le curseur à 35 % et appliquer à nouveau. Le thème reste sombre. À 41 %, il devient clair. Le comparatif présente les changements effectivement appliqués.

Pour tester les services, appliquer **Service saturé** et ouvrir la fiche du restaurant. À 12 h 30, son ouverture et son affluence simulée permettent de constater le conseil de changer de créneau. Décocher sa disponibilité et réappliquer le scénario bloque la sélection de visite. La fiche et le plan restent consultables.

Les quinze règles, leur ordre de priorité et les hypothèses de calendrier sont consignés dans le [catalogue des règles](docs/ADAPTATION_RULES.md). Les diagrammes de composants et de séquence figurent dans [l’architecture du système](docs/SYSTEM_ARCHITECTURE.md). Le [cahier de scénarios](docs/TEST_SCENARIOS.md) rassemble les résultats des 90 tests et de la validation hors ligne dans Chrome.

## Démontrer le classement des services

1. Appliquer le scénario initial à 09 h 30 avec le besoin Étudier, l’activité Études, la bibliothèque et 20 % d’affluence. Sans favori, la bibliothèque obtient 96,8 points et le pôle informatique 89,8.
2. Choisir le bâtiment du pôle informatique, appliquer, puis passer à 18 h. Observer dans le simulateur le changement de premier choix par proximité, puis le retrait du service fermé.
3. Appliquer **Service saturé** et ouvrir la fiche du restaurant. Décocher sa disponibilité dans le simulateur et appliquer de nouveau. Le catalogue ne contient aucun autre service compatible avec le repas.

Le profil permet de déclarer un favori ou une exigence d’accès sans marches. Les critères, la formule et le diagramme sont détaillés dans la [documentation du moteur](docs/RECOMMENDATION_ENGINE.md).

## Démontrer la navigation

Depuis une fiche ou une recommandation, **Voir l’itinéraire** ouvre le plan et présélectionne la destination. Si le bâtiment de départ est inconnu, choisir un point sur le campus. Les distances en mètres et les durées sont fictives ou estimées.

Pour comparer les trajets, effacer d’abord une éventuelle autre destination puis appliquer les trois derniers préréglages dans l’ordre. De la bibliothèque au restaurant, le parcours passe de **105 m** à **144 m** après fermeture du passage principal, puis à **200 m** dans le scénario sans marches. Le simulateur affiche la différence ; le journal permet de filtrer les événements de navigation. Ces exemples supposent que le profil n’impose pas déjà un trajet sans marches.

Le [dossier du moteur de navigation](docs/NAVIGATION_ENGINE.md) contient le graphe, les contraintes, la formule de durée et le calcul détaillé.

## Installer et utiliser Smart Campus hors ligne

Compiler avec `npm run build`, servir avec `npm run preview` et ouvrir l’adresse locale en ligne une première fois. Lorsque **Installer Smart Campus** apparaît, sélectionner l’action et confirmer dans le navigateur. Après préparation du cache, les neuf interfaces et les moteurs fonctionnent lors d’un rechargement hors ligne. Une nouvelle version est signalée dans l’application et peut être appliquée depuis la bannière. La [documentation PWA](docs/PWA_OFFLINE.md) décrit le déploiement, le cache et la procédure de vérification.

## Technologies et préparation de la publication

React et TypeScript composent l’interface avec React Router, Tailwind CSS et Lucide. Zustand publie le contexte et les résultats des moteurs. LocalStorage conserve les préférences et le scénario appliqué. Vite et Workbox produisent la PWA statique. Le catalogue universitaire, les distances et les affluences simulées concernent le campus fictif Horizon.

Pour un hébergement à la racine, publier le contenu de `dist/` après `npm run build`. Pour un sous-dossier tel que `/smart-campus/`, compiler avec `npm run build -- --base=/smart-campus/`. Servir les ressources sous cette même base en HTTPS. Configurer le serveur pour renvoyer l’index de l’application sur les routes de navigation, garder les fichiers statiques accessibles à leur URL et autoriser la revalidation de `sw.js` et de l’index. Vérifier une fiche par accès direct avant puis après passage hors ligne.

## Audit et soutenance

Le [bilan final](docs/FINAL_AUDIT.md) rassemble la validation des neuf pages, des cinq formats, de l’accessibilité renforcée et de la mise à jour PWA. Le [guide de démonstration](docs/DEMO_GUIDE.md) propose un parcours court. La [correspondance avec les TD](docs/ACADEMIC_MAPPING.md) associe chaque objectif à ses sources et à ses tests. Les [17 captures de la compilation](docs/screenshots/) illustrent les résultats.

Les contrôles navigateur utilisent une installation externe de Playwright et Chromium, facultative pour lancer l’application. Démarrer l’aperçu sur le port 4186, puis exécuter `node scripts/audit-ui.cjs` et `node scripts/verify-offline.cjs`. Pour contrôler une montée de version, exécuter `node scripts/verify-update.cjs <ancienne-compilation> <nouvelle-compilation>`. Les variables `CAMPUS_PLAYWRIGHT` et `CAMPUS_BROWSER` peuvent désigner le module et l’exécutable locaux.
