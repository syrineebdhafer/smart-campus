# Navigation piétonne sur le campus Horizon

## Objectif et unités

Le moteur cherche le chemin autorisé de longueur minimale entre un départ et un bâtiment. Les coordonnées reprennent le repère au sol du plan isométrique existant. Pour un point de coordonnées (x, y), sa projection SVG au sol est (220 + 17(x − y), 40 + 8(x + y)). Les longueurs sont des **mètres fictifs** de démonstration, choisis à une échelle d’environ 20 m par unité au sol. Aucune mesure GPS n’intervient dans le calcul.

## Dictionnaire du graphe

| Identifiant | Nom | Type | Coordonnées au sol |
| --- | --- | --- | --- |
| bibliotheque | Bibliothèque centrale | Bâtiment A | (3, 2) |
| restaurant | Restaurant universitaire | Bâtiment B | (8, 3) |
| informatique | Pôle informatique | Bâtiment C | (3, 6) |
| scolarite | Service de scolarité | Bâtiment D | (8, 7) |
| west | Parvis ouest | Intersection | (3, 5) |
| center | Croisement central | Intersection | (6, 5) |
| east | Parvis est | Intersection | (8, 5) |
| gate | Entrée nord | Entrée | (6, 0) |

Tous les passages du catalogue initial sont ouverts et bidirectionnels. Le moteur prend également en charge les sens uniques. Une fermeture de scénario s’ajoute à l’état de base du passage.

| Identifiant | Extrémités | Longueur fictive | Sans marches |
| --- | --- | ---: | --- |
| aw | Bibliothèque ↔ Parvis ouest | 60 m | Oui |
| wc | Parvis ouest ↔ Pôle informatique | 20 m | Oui |
| wx | Parvis ouest ↔ Croisement central | 60 m | Oui |
| xe | Croisement central ↔ Parvis est | 40 m | Oui |
| eb | Parvis est ↔ Restaurant | 40 m | Oui |
| ed | Parvis est ↔ Scolarité | 40 m | Oui |
| ag | Bibliothèque ↔ Entrée nord | 72 m | Oui |
| gb | Entrée nord ↔ Restaurant | 72 m | Non |
| gx | Entrée nord ↔ Croisement central | 100 m | Oui |
| ab | Bibliothèque ↔ Restaurant | 105 m | Non |

```mermaid
graph LR
 A["Bibliothèque"] ---|aw 60| W["Parvis ouest"]
 W ---|wc 20| C["Pôle informatique"]
 W ---|wx 60| X["Croisement central"]
 X ---|xe 40| E["Parvis est"]
 E ---|eb 40| B["Restaurant"]
 E ---|ed 40| D["Scolarité"]
 A ---|ag 72| G["Entrée nord"]
 G ---|gb 72 • escaliers| B
 G ---|gx 100| X
 A ---|ab 105 • escaliers| B
```

## Dijkstra dans cette implémentation

Les identifiants doivent être uniques, les extrémités référencées doivent exister et les longueurs être finies et strictement positives. Le moteur valide aussi le départ, la destination, la liste des passages fermés et la vitesse. Il construit la liste d’adjacence après filtrage des passages interdits.

```text
Valider le graphe et les paramètres. Si le départ manque, demander un départ.
Construire les arcs autorisés, en ajoutant le sens inverse aux passages bidirectionnels.
Initialiser distance[départ] à 0 et les autres distances à l’infini.
Placer tous les sommets dans l’ensemble non visité.
Tant qu’un sommet de distance finie reste à traiter :
    Rechercher la distance minimale par balayage des sommets non visités.
    Si le sommet est la destination, terminer la recherche.
    Retirer le sommet sélectionné de l’ensemble.
    Pour chaque voisin non visité :
        Si distance[sommet] + longueur est strictement meilleure :
            Mettre à jour la distance et mémoriser le sommet et l’arête prédécesseurs.
Si la destination conserve une distance infinie, retourner le statut inaccessible.
Sinon remonter les prédécesseurs jusqu’au départ et inverser les deux listes.
Retourner le chemin, les passages, les étapes, les contraintes et la durée.
```

À distances égales, le balayage conserve le premier sommet dans l’ordre stable du graphe. La relaxation stricte garde le premier prédécesseur équivalent. Une longueur négative ou nulle produit un résultat invalide. Un départ déjà à destination produit un sommet, zéro arête, zéro mètre et zéro minute.

Pour **V** sommets, **E** passages et **K** identifiants de fermeture, le calcul utilise **O(V² + E + K)** en temps et **O(V + E + K)** en mémoire, avec accès moyens constants aux tables et ensembles. La recherche du minimum par balayage domine sur ce petit campus. Le gestionnaire calcule un trajet par destination de service (quatre ici), puis réutilise ces résultats tant que le départ et les contraintes sont identiques.

## Exemple de relaxation

Départ bibliothèque, destination restaurant, passage direct **ab fermé**, escaliers autorisés. Initialement, seule la bibliothèque est à distance zéro.

| Sommet sélectionné | Distances améliorées | Prédécesseurs mémorisés |
| --- | --- | --- |
| Bibliothèque, 0 | Parvis ouest 60 ; entrée nord 72 | Bibliothèque par aw et ag |
| Parvis ouest, 60 | Pôle informatique 80 ; croisement central 120 | Parvis ouest par wc et wx |
| Entrée nord, 72 | Restaurant 144 | Entrée nord par gb. Le candidat 172 vers le croisement central dépasse 120. |
| Pôle informatique, 80 | Aucune | Inchangés |
| Croisement central, 120 | Parvis est 160 | Croisement central par xe |
| Restaurant, 144 | Destination atteinte | Remontée par gb puis ag |

L’ordre reconstruit est bibliothèque → entrée nord → restaurant. La vitesse configurable est de **75 m fictifs/min**. L’estimation vaut 144 / 75 = **1,92 min**.

## Trois parcours vérifiés

| Scénario entre la bibliothèque et le restaurant | Passages parcourus | Distance fictive | Durée estimée |
| --- | --- | ---: | ---: |
| Déplacement normal | ab | 105 m | 1,40 min |
| Passage principal temporairement fermé | ag, gb | 144 m | 1,92 min |
| Déplacement sans marches | aw, wx, xe, eb | 200 m | 2,67 min |

Si **eb** ferme aussi pendant un trajet sans marches, les deux autres entrées du restaurant comportent des escaliers. Le résultat indique explicitement l’absence de trajet accessible. Aucun assouplissement automatique des contraintes ne se produit.

## Acquisition du départ, recalcul et décisions

- La simulation utilise son bâtiment actuel. La carte propose également un départ manuel, y compris une entrée ou une intersection. Le choix manuel sert à la planification et au score de proximité dans la session. L’application d’un scénario reprend son bâtiment. Le mode réel sans départ manuel conserve une localisation inconnue.
- Une exigence sans marches du profil ou du scénario suffit pour exclure tous les escaliers. Une fermeture exclut le passage dans les deux sens. La condition d’ouverture du service reste distincte de la possibilité d’atteindre son emplacement sur le plan.
- L’application d’un préréglage conserve une destination déjà sélectionnée. Le simulateur l’annonce et compare les véritables résultats avant/après. Pour reproduire les trois exemples avec une autre destination active, effacer le trajet sur la carte avant d’appliquer le premier préréglage.
- Les événements NAV-CALCUL, NAV-DEPART, NAV-RECALCUL et NAV-IMPOSSIBLE décrivent les changements du trajet sélectionné. NAV-FERMETURE et NAV-ACCESSIBILITE sont émis pour un détour effectif : le moteur compare le chemin à celui qu’il obtiendrait en levant uniquement la contrainte concernée. Les simples changements d’horloge laissent le journal de navigation intact.

## Recommandations et limites

La carte et le classement utilisent la même table de routes autorisées. Pour une distance connue d, le critère de proximité vaut **max(0, 100 × (1 − d / 300))**. Son poids nominal reste de 25 %. Un départ inconnu laisse la proximité absente et les autres poids sont renormalisés. Une destination coupée du graphe est exclue des visites immédiates. L’accès physique documenté du bâtiment est encore vérifié indépendamment du chemin jusqu’à son emplacement.

La maquette représente un réseau extérieur fictif. Elle ne mesure ni la vitesse individuelle, ni la pente, ni les temps d’attente. Les coordonnées géographiques réelles ne sont pas converties en bâtiments. Les calculs et le plan fonctionnent localement une fois l’application chargée. Le contrôle PWA a aussi vérifié le trajet de 200 m après rechargement hors ligne.
