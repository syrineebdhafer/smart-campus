# Scénarios exécutés — phase 3

## Validation du 1er décembre 2026

La suite Vitest a exécuté **50 tests dans trois fichiers**. Les 17 tests de contexte et les neuf tests de navigation des phases précédentes réussissent. Les 24 cas supplémentaires figurent dans `src/tests/adaptation.test.tsx`. Les tests de composants utilisent React Testing Library, React Router et jsdom. Ils vérifient le comportement et les attributs du document. Ils ne constituent pas un audit visuel ou une certification d’accessibilité.

| Commande | Résultat observé |
| --- | --- |
| `npm run build` | Vérification TypeScript et compilation de production Vite réussies |
| `npm run lint` | ESLint terminé sans erreur |
| `npm test` | 50 tests réussis, aucun échec |

## Démonstration avec les sept préréglages

Ouvrir **Simulateur de contexte**, choisir un préréglage et l’appliquer. Les valeurs et les effets actifs apparaissent sous le formulaire. Le comparatif dépend de l’état précédent. Une seconde application identique indique que les décisions visibles sont identiques. Pour observer le thème automatique, sélectionner **Automatique** dans le profil.

| Scénario appliqué dans les tests | Résultat attendu | Résultat obtenu |
| --- | --- | --- |
| Étudiant arrivant le matin | À 08 h, le mobile simulé active la disposition compacte et la bibliothèque est le lieu courant. | Disposition compacte active et proximité « Sur place ». |
| Recherche d’un service administratif | Le besoin « Obtenir un document » privilégie la scolarité. | Catégorie « Administration » sélectionnée. |
| Service saturé | Le restaurant ouvert à 12 h 30 déclenche un conseil à 90 % d’affluence. | Avertissement de 90 % présent dans la vue du service. |
| Campus fermé en soirée | Lundi à 21 h, le campus est fermé. La scolarité rouvre le jour ouvré suivant. | Campus fermé et prochaine ouverture de la scolarité le mardi. |
| Connexion interrompue | La connexion simulée hors ligne déclenche le mode dégradé. | Mode dégradé actif. |
| Faible luminosité | Avec le thème automatique, 20 % de luminosité déclenche le thème sombre. | Thème sombre appliqué. |
| Besoin d’une interface accessible | La préférence « Contraste renforcé » active l’accessibilité. | Vue accessible active. |

## Cas limites et régressions

| Entrée ou transition exécutée | Attendu | Obtenu |
| --- | --- | --- |
| Luminosité de 80 à 29, 30, 35, 40, 41 puis 35 % | Sombre sous 30 %, maintien aux deux bornes, clair au-dessus de 40 %, puis maintien du clair | Séquence conforme et entrée R01 avec 80 % avant, 29 % après |
| Choix manuel clair à 10 %, puis retour en automatique | Clair manuel, puis sombre automatique. Si la lumière est inconnue, le système prend le relais. | Trois assertions réussies |
| Scolarité vendredi à 15 h 59 puis 16 h, dimanche à midi, lundi à 08 h 59 puis 09 h | Respect des bornes et de la fermeture du week-end | Cinq cas réussis, réouverture lundi à 09 h |
| Service sélectionné devenu indisponible | Retirer la sélection et bloquer une nouvelle visite | Sélection vide et règle R06 active |
| Restaurant à 75 %, 76 %, puis 96 % hors horaires | Avertissement uniquement dans le deuxième cas | Trois états conformes |
| Bibliothèque, restaurant puis retour au réel | Recalculer la zone puis retirer la proximité fictive | « Même zone », « Sur place », puis valeur absente |
| Études et besoin administratif avec faible lumière, hors ligne, mobile et texte agrandi | Arbitrer R09/R10 et composer thème, connexion, disposition et accessibilité | Administration prioritaire et effets simultanés présents. Le changement manuel de thème conserve l’accessibilité. |
| Déconnexion et reconnexion répétées à état identique | Une alerte par transition réelle | Une R03 et une R04 |
| Campus en plage ouverte sans données d’exploitation | État du service inconnu, action indisponible, lumière et affluence inconnues | Valeurs inconnues conservées |
| Minute suivante sans changement de décision, puis plus de 150 transitions | Aucun bruit d’horloge et conservation des 150 entrées les plus récentes | Journal vide pour la minute seule, puis 150 identifiants distincts |
| Fiche ouverte pendant une modification du contexte | Modifier le thème, l’accessibilité et l’état du bouton en place. Garder le lien vers la carte. | Attributs du document, bouton et lien vérifiés sur la même route |
| Filtrage du journal par règle puis mode, suivi d’une réinitialisation | Une alerte R03 en simulation, aucune correspondance en mode réel, puis journal vide | Trois vérifications réussies |
| Restaurant saturé, ensuite indisponible, ensuite fermé. Chaque scénario est appliqué deux fois. | Une notification de simulation par type et par service. Marquage comme lu possible. | Une R07, une R06, une R05 et lecture enregistrée |

Les tests antérieurs couvrent également les événements réseau et média, le refus de localisation, une réponse GPS tardive, les routes inconnues, la persistance des préférences et le parcours complet entre annuaire, fiche et carte.

## Phase 4 · Validation du 1er décembre 2026

Build et lint réussis. Vitest valide 62 tests dans quatre fichiers, dont les 50 tests antérieurs et 12 nouveaux cas dans `src/tests/recommendations.test.tsx`.

| Situation exécutée | Résultat attendu et obtenu |
| --- | --- |
| Cinq critères connus et bibliothèque favorite | Scores de 97 et 84,5 pour les deux services d’études. Le favori est restauré. |
| Quatre critères connus, puis aucune valeur | Poids renormalisés à 100 %. Scores de 96,84 et 88,95 environ. Sans critère connu, le score est indéterminé. |
| Affluence de 0, 75, 76 et 100 % | Points normalisés dans les bornes. Au-dessus de 75 %, le pôle devient une alternative à la bibliothèque saturée. |
| Besoin administratif puis repos | La scolarité est sélectionnée malgré un autre bâtiment proche. Aucun service compatible avec le repos. |
| Changement de bâtiment | Le pôle remplace la bibliothèque. Le choix précédent reste dans le comparatif. |
| Pôle à 18 h | Retrait journalisé, prochaine ouverture à 08 h et bibliothèque encore ouverte. La fiche interdit la visite du pôle. |
| Restaurant indisponible à 12 h 30 | Aucun premier choix, aucune alternative ni date de rétablissement. |
| Mode réel à 10 h avec besoin d’étudier | Disponibilité inconnue malgré la plage ouverte. Proximité et affluence inconnues. |
| Égalité avec ordre d’entrée inversé | Même premier choix par identifiant stable. |
| Accès sans marches requis | Accès non documenté à confirmer et incompatibilité explicite exclue. |
| Variation mineure, applications répétées puis changement de besoin | Aucun bruit pour la variation mineure, un changement significatif de choix et de besoin. |
| Écran des recommandations monté hors ligne, puis fermeture à 21 h | Détail des quatre scores consultable puis état vide. Le lien vers l’annuaire reste actif. |

## Phase 5 · Validation du 1er décembre 2026

Les 62 cas antérieurs sont conservés. Les trois préréglages ajoutés exercent également deux suites paramétrées existantes (+6 cas). Les 15 cas de `routes.test.tsx` portent le total à **83 tests dans cinq fichiers**. Build, lint et tests ont réussi.

| Cas exécutés | Résultat observé |
| --- | --- |
| Graphe et données invalides | 8 sommets et 10 arêtes valides. Rejet des longueurs −1, 0, NaN et infinie, des identifiants invalides et des doublons testés. |
| Chemin minimal et reconstruction | Bibliothèque → restaurant : 105 m par ab ; 144 m si ab ferme ; 200 m sans marches. Les arêtes, les sommets, le nombre d’étapes et les durées correspondent. |
| Sur place, départ inconnu, graphe déconnecté | Zéro mètre sur place. Un départ absent garde une distance inconnue. Un sens interdit, un passage fermé ou une destination isolée produisent un résultat inaccessible. |
| Sans marches | Si eb ferme, le restaurant devient inaccessible à un trajet sans marches. Aucun contournement par des escaliers. |
| Recalcul et historique | Changement de départ enregistré, détour de fermeture et détour sans marches expliqués une seule fois, destination manuelle conservée, aucune duplication au changement de minute. |
| Classement et navigation locale | Un pôle isolé sort des visites immédiates. Hors ligne, le lien de la recommandation ouvre le plan. Un départ manuel à l’entrée nord donne 72 m vers la bibliothèque et 76 points de proximité. L’effacement retire le trajet. |

Les valeurs historiques du pôle informatique ont changé avec les 80 m autorisés depuis la bibliothèque : **85⅓** avec le favori bibliothèque et environ **89,82** après renormalisation sans favori. Le test d’égalité utilise désormais une proximité inconnue identique pour les deux services ; depuis le restaurant, les distances réelles du modèle diffèrent. Le précédent tableau de phase 4 décrit les résultats de cette phase à sa date de validation.

## Phase 6 — Cache et continuité en mobilité

| Vérification exécutée | Attendu | Observé |
| --- | --- | --- |
| Compilation et analyse statique | Manifeste et worker produits, lint réussi | Les deux commandes aboutissent. Neuf ressources précachées. |
| Suite Vitest | Conserver les 83 tests et valider les nouveaux comportements | 88 tests réussis dans six fichiers. |
| Proposition d’installation et affichage autonome | Bouton utilisable uniquement pendant une offre native | Offre consommée au clic, retirée après installation et masquée en standalone. |
| Changement de version et échec d’installation | Attendre le choix de l’utilisateur, recharger une fois, identifier un premier cache en échec | Comportements vérifiés avec événements de cycle de vie contrôlés. |
| Connexions réelle et simulée | L’indicateur suit la coupure et le retour du navigateur pendant le scénario | Contexte simulé conservé, trajet local de 105 m et journal stable. |
| Aperçu compilé dans Chrome 158 | Recharger les neuf interfaces hors ligne, retrouver le favori, appliquer un scénario et calculer le trajet | Neuf réponses de navigation servies par le worker, favori bibliothèque conservé, trajet sans marches de 200 m, bibliothèque centrale en tête, retour en ligne détecté. |

Le protocole reproductible et les limites de couverture figurent dans la [validation navigateur](PWA_OFFLINE.md).

## Phase 7 — Validation finale

Les deux nouveaux cas de navigation ouvrent une adresse de service invalide et une route inconnue. Ils retrouvent le titre principal de l’erreur, puis suivent son lien de retour. Les six fichiers Vitest totalisent **90 tests réussis**. Le build et le lint réussissent. Le [bilan final](FINAL_AUDIT.md) rapporte séparément les mesures des 90 vues, les dix scénarios appliqués dans Chrome, les rechargements hors ligne et la mise à jour entre deux compilations.
