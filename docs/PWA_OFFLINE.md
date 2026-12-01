# Smart Campus hors ligne

Une Progressive Web App (PWA) est une application web que le navigateur peut présenter dans une fenêtre autonome et dont un Service Worker peut servir les ressources localement. Pour un étudiant en déplacement, cela permet de continuer un trajet, de consulter une fiche et de comparer les services pendant une coupure.

## Ressources et installation

Vite 8.4 et vite-plugin-pwa 2.0 génèrent le manifeste et le Service Worker Workbox à la compilation. Le manifeste français donne le nom Smart Campus aux deux libellés d’installation, le mode standalone, la couleur de thème `#2563EB` et le fond `#F8FAFC`. Ses chemins de démarrage et de portée sont relatifs au manifeste. Les PNG de 192 et 512 pixels reprennent le symbole du campus. Le PNG maskable de 512 pixels laisse une marge pour le recadrage du lanceur.

Servir le contenu de `dist` en HTTPS ou sur localhost. Pour un sous-dossier, configurer le chemin de base Vite à la compilation et la réécriture des routes React vers son index sur l’hébergeur. Au premier chargement, ouvrir **Installer Smart Campus** lorsque le navigateur propose l’installation puis confirmer son dialogue. Sur Safari iOS, utiliser **Partager → Sur l’écran d’accueil** si disponible. La détection du mode autonome utilise la requête média de mode d’affichage et l’indication spécifique de Safari.

## Cycle du cache et des mises à jour

Le Service Worker précache les ressources statiques de la compilation. Le catalogue, le graphe et les moteurs font partie du JavaScript. Les navigations React utilisent l’index précaché, y compris lors d’un accès direct à une fiche. Les URL ressemblant à des fichiers sont exclues de ce fallback. Le cache contient uniquement les ressources de distribution. La géolocalisation éventuelle reste en mémoire et les préférences restent dans le LocalStorage de l’origine.

```mermaid
sequenceDiagram
    participant E as Étudiant
    participant A as Application
    participant W as Service Worker
    participant C as Cache Storage
    E->>A: Première ouverture en ligne
    A->>W: Enregistrer sw.js
    W->>C: Précacher les ressources de la version
    W-->>A: Prendre le contrôle après installation
    E->>W: Recharger une fiche hors ligne
    W->>C: Lire index.html et ses ressources
    C-->>E: Afficher la fiche via React Router
    A->>W: Vérifier une mise à jour en ligne
    W-->>A: Nouvelle version installée en attente
    E->>A: Mettre à jour maintenant
    A->>W: SKIP_WAITING
    W-->>A: Changement de contrôleur
    A->>A: Recharger la page demandeuse une fois
```

L’enregistrement a lieu en production. Une page qui redevient visible en ligne demande une vérification si au moins une heure s’est écoulée depuis la précédente. Dans une session ouverte, la bannière de mise à jour laisse le temps d’appliquer le scénario avant de recharger. Les préférences enregistrées survivent au rechargement. Le navigateur peut aussi activer une version en attente après fermeture des clients de l’ancienne version.

## Réseau réel, simulation et disponibilité du cache

L’en-tête suit le signal réseau du navigateur, y compris pendant une simulation. Les règles R03 et R04 suivent la connexion du contexte effectif et alimentent le journal existant. Simuler une coupure peut déclencher R03 pendant que la connexion réelle reste active. Inversement, l’en-tête peut signaler une coupure réelle pendant un scénario connecté. Dans le simulateur, le scénario de coupure explique séparément l’état du cache. Les horaires, distances et disponibilités du campus restent des données locales fictives.

## Reproduire la validation

1. Exécuter `npm run build`, puis `npm run preview`. Ouvrir l’adresse indiquée dans un profil de test ordinaire.
2. Dans les outils de développement, vérifier le contrôle de la page par `sw.js` et ouvrir **Application → Cache Storage**. Vérifier la présence de l’index, du manifeste, du JavaScript, du CSS, des images et des icônes.
3. Enregistrer la bibliothèque comme service favori. Activer **Offline** dans le panneau réseau en laissant le Service Worker actif. Recharger normalement et contrôler le favori ainsi que l’indicateur réseau.
4. Recharger successivement le tableau de bord, l’annuaire, une fiche, la carte, les recommandations, les notifications, le profil, le simulateur et le journal.
5. Appliquer le scénario **Étudiant nécessitant un itinéraire sans marches**, ouvrir la carte vers le restaurant et lire le meilleur choix immédiat dans les recommandations.
6. Rétablir la connexion et vérifier l’indicateur. Pour reproduire le contrôle automatisé avec Playwright et Chromium déjà disponibles, lancer `node scripts/verify-offline.cjs http://127.0.0.1:4173` contre l’aperçu. Les variables facultatives `CAMPUS_PLAYWRIGHT` et `CAMPUS_BROWSER` permettent de préciser leurs installations.

## Résultats et limites

Sur Chrome 158, le test de la version compilée a observé neuf URL distinctes en cache. Chacune des neuf routes a reçu sa réponse de navigation du Service Worker après rechargement hors ligne. Le favori a été conservé, le trajet sans marches vers le restaurant a donné **200 m fictifs**, la bibliothèque centrale est apparue comme meilleur choix et l’indicateur est revenu en ligne. Le navigateur a signalé zéro erreur d’installabilité. Le dialogue d’installation et le changement de version sont couverts par des tests d’événements. L’installation dans le système et une migration réelle entre deux déploiements restent à vérifier.

Une première visite sans réseau, la suppression du stockage ou son éviction par le navigateur peuvent rendre l’application indisponible. Le signal réseau décrit la connectivité rapportée par le navigateur. Il ne garantit pas la disponibilité d’un serveur distant. La validation navigateur a porté sur Chrome de bureau. Les comportements propres à Safari et aux lanceurs mobiles restent à tester sur appareil.

## Contrôle final de phase 7

Après retrait du sprite Vite inutilisé, le précache compte huit URL distinctes. Les neuf routes et le retour réseau ont été revérifiés. Une mise à jour entre deux compilations a été exécutée avec un brouillon ouvert, une confirmation explicite, un rechargement et conservation du favori. La validation sur un appareil mobile physique reste ouverte. [Audit final](FINAL_AUDIT.md).
