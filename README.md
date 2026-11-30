# Smart Campus

Projet du module Informatique Pervasive et IHM. Les neuf interfaces en français permettent d’explorer le campus fictif Horizon, d’observer le contexte du navigateur et de rejouer sept scénarios étudiants. L’application fonctionne dans le navigateur, sans backend ni clé d’API.

## Démarrage

Environnement de validation utilisé sous Windows avec Node.js 24 et npm. Sur une nouvelle copie, installer les dépendances verrouillées avec `npm ci`, puis lancer `npm run dev`. Ouvrir l’adresse locale indiquée par Vite.

| Commande | Résultat |
| --- | --- |
| `npm run build` | Vérifie les types et produit le site dans `dist/` |
| `npm run preview` | Sert localement la dernière compilation |
| `npm run lint` | Analyse les fichiers TypeScript et React |
| `npm test` | Exécute les tests d’intégration Vitest |

## Parcours de démonstration

1. Ouvrir **Simulateur de contexte**, choisir le restaurant, une pause et 12 h 30, puis appliquer le scénario.
2. Revenir au **Tableau de bord** pour retrouver ces trois valeurs.
3. Dans **Services universitaires**, rechercher le restaurant, ouvrir sa fiche puis choisir **Localiser sur la carte**. Changer de bâtiment depuis la carte et consulter sa fiche.
4. Ouvrir **Profil et préférences**, sélectionner le thème sombre puis recharger la page. Le thème, le scénario et les lectures de notifications sont conservés pour cette origine dans le navigateur.

Les recommandations sont des exemples éditoriaux. Le journal reste vide en attendant les premières décisions automatiques. Le mode actif détermine la date et l’heure affichées. La section **Observations du contexte** précise la provenance de chaque valeur. Le [modèle contextuel](docs/CONTEXT_MODEL.md) décrit l’acquisition, les attributs et les limites.

## Organisation

React Router relie les écrans de `src/pages`. Les composants communs et le plan isométrique figurent dans `src/components`. Zustand gère l’état de session dans `src/context`. Les contrats des moteurs figurent dans `src/engines`, les types métier dans `src/types` et le jeu de données dans `src/data`. La simulation, les effets liés au thème, le stockage et les tests sont regroupés respectivement dans `src/simulation`, `src/hooks`, `src/utils` et `src/tests`.

Une installation sur un hébergement statique devra rediriger les routes applicatives vers `index.html` pour permettre l’ouverture directe d’une fiche.

Le [journal de développement](docs/DEVELOPMENT_LOG.md) détaille les décisions, les liens avec les cinq TD, les validations et les travaux restants.

