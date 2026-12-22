# Phase 0, vérifications

22 décembre 2026. Mesures faites avec le code jetable de `essais/`. Aucune donnée personnelle : déclarant fictif, mairies et monuments publics, statistiques anonymes sur les bâtiments autour.

| Question | Réponse | État |
|---|---|---|
| 1. Le Cerfa se remplit-il ? | Oui, 386 champs. Codes affichés : DPC1, DPC2… | Terminé |
| 2. La carte IGN sort-elle nette et à l'échelle ? | Oui, à 0,1 mm près. Demander 200 points par pouce, pas 300 | Terminé |
| 3. L'image | Quatre points : assez précis si le doigt l'est. IA : pas testée | **En attente de photos et d'une clé** |
| 4. Les bâtiments IGN tombent-ils juste sur le cadastre ? | Pas assez : plus d'un mètre d'écart une fois sur huit | Terminé |
| 5. Les secteurs protégés ressortent-ils tous ? | Presque : 87 monuments sur 90. Le deuxième contrôle est nécessaire | Terminé |
| Page de test en ligne | Prête, pas publiée | **En attente de vos informations** |

## 1. Le Cerfa

Fichier : `ressources/cerfa/cerfa_16702-03.pdf`, 20 pages, téléchargé le 22 décembre 2026.
Empreinte SHA-256 : `a6fbb8d3797d768e3d4a181babd619c939f67d699b93dfe748304761dffcaea1`.

- Formulaire ordinaire (AcroForm), ni chiffré ni XFA : 281 champs de texte, 105 cases. La liste est dans `essais/cerfa-champs.json`.
- Essai : 38 valeurs écrites, 38 relues à l'identique, accents compris. Pages regardées en image.
- Le texte posé par-dessus n'est donc pas nécessaire. Seule la signature est dessinée.

![Cerfa rempli](captures/cerfa-rempli.png)

**Trois pièges, invisibles si on relit seulement les données**
1. Aplatir le formulaire après un premier enregistrement efface le lieu et la date de la page de signature. Il faut aplatir un fichier relu.
2. Les champs n'ont pas de taille de texte : sans réglage, la description sort en énorme.
3. La coche de DPC1 s'affiche mal dans le fichier officiel. Il faut la redessiner.

**Limites du formulaire** : trois parcelles au maximum (au-delà, une annexe), 1 000 caractères de description, 40 caractères pour un nom de voie et pour chaque moitié de l'adresse e-mail.

**Pas vérifié** : l'affichage dans Adobe Acrobat et l'acceptation par une mairie.

## 2. La carte IGN

Couche `GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`, service WMS `data.geopf.fr/wms-r/wms`, directement en Lambert-93.

- Au 1/5 000, les bâtiments de la carte sont comparés à ceux de la BD TOPO sur quatre moitiés d'image : décalage d'un pixel au plus, soit 0,42 m sur le terrain et moins de 0,1 mm sur le papier. Les 1/10 000 et 1/25 000 utilisent le même appel, sans mesure séparée.
- Réponse en 2 à 9 secondes pour 180 × 130 mm à 300 points par pouce.
- À 300 points par pouce, les noms de rues sont trop petits. À 200, ils se lisent et le dessin reste net au 1/5 000. Au 1/25 000, les noms de rues disparaissent.

![Carte aux trois échelles](captures/carte-ign.jpg)
![Lisibilité selon la résolution](captures/carte-lisibilite.jpg)

**Pas vérifié** : une impression papier mesurée à la règle.

## 3. L'image du projet

### La méthode des quatre points, par simulation

250 prises de vue simulées par case. Erreur sur la taille de l'ouvrage dans l'image : valeur médiane, puis valeur tenue 9 fois sur 10.

| Cas | Points précis (3 px) | Points au doigt (12 px) | 26 mm supposé, 24 réel | 26 mm supposé, 28 réel |
|---|---|---|---|---|
| Pergola, baie de 2,40 × 2,15 m | 0,9 / 2,3 % | 4,5 / 13,7 % | 3,1 / 4,3 % | 3,4 / 4,7 % |
| Pergola, fenêtre de 1,20 × 1,15 m | 2,1 / 6,3 % | 12,5 / 28,3 % | 3,6 / 6,1 % | 4,2 / 7,4 % |
| Clim, fenêtre de 1,20 × 1,15 m | 2,4 / 8,3 % | 11,6 / 26,0 % | 2,9 / 8,2 % | 2,1 / 6,4 % |
| Abri, quatre repères au sol | 0,2 / 0,6 % | 1,1 / 2,4 % | 1,9 / 3,1 % | 1,8 / 2,9 % |

Pixels comptés sur une photo de 4 032 px de large. À retenir :
- la précision du doigt compte plus que la focale : **une loupe est indispensable** pour placer les points ;
- prendre la plus grande ouverture du mur, pas une petite fenêtre ;
- les repères au sol, posés aux coins de l'ouvrage, donnent le meilleur résultat.

C'est une simulation : elle ignore la déformation de l'objectif, les photos recadrées et les erreurs de mètre. Les vraies photos doivent la confirmer.

### Les modèles d'IA

Les quatre modèles du cahier sont au catalogue de Vercel AI Gateway, aux prix annoncés. **Aucun n'a été essayé** : il faut les 20 photos, une clé et un accord sur la dépense (environ 5 $ pour 80 images). On ne sait donc pas encore s'ils respectent une zone à modifier.

## 4. Bâtiments de l'IGN et cadastre

Tous les bâtiments dans un carré de 600 m autour de dix mairies : Arras, Cesson-Sévigné, Saint-Avertin, Ozoir-la-Ferrière, Gujan-Mestras, Guéret, Mende, Les Sables-d'Olonne, Ajain (rural), Arfeuille-Châtain (rural, sans PLU).

| Mesure | Médiane | 9 fois sur 10, moins de |
|---|---|---|
| Écart entre les deux contours (3 322 bâtiments) | 0,26 m | 0,89 m |
| Écart sur la distance à la limite (621 bâtiments en retrait d'au moins 1 m) | 0,18 m | 1,02 m |

- **34 % des distances à la limite diffèrent de plus de 50 cm, 13 % de plus d'un mètre**, avec un maximum de 5,77 m.
- 2,4 % des bâtiments du cadastre manquent à l'IGN (101 sur 4 279), 1,1 % dans l'autre sens (45 sur 4 202).
- 5,4 % des parcelles d'au moins 100 m² ont une surface dessinée à plus de 5 % de la surface officielle (199 sur 3 669).
- Cas extrême hors des dix : à Giverny, les deux sources sont décalées d'environ 3,60 m. Sur la photo aérienne, l'IGN suit les toits et c'est le cadastre qui est décalé.

![Giverny et Cesson-Sévigné](captures/batiments-cadastre.jpg)

**Conclusion.** Il ne faut pas mesurer une distance entre une maison de l'IGN et une limite du cadastre. Le cadastre publie aussi ses propres bâtiments (`CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment`), cohérents avec ses parcelles. L'IGN garde un intérêt pour la hauteur. Ces chiffres comparent deux cartes, pas une carte au terrain : la mesure sur place reste obligatoire.

## 5. Les secteurs protégés

- **Cinq adresses proches d'un monument : 5 sur 5 signalées** (Vézelay, Carnac, Sarlat, Arles, Giverny).
- **Les dix adresses** : cinq sont signalées (Arras, Saint-Avertin, Guéret, Mende, Ajain). Pour les cinq autres, la liste nationale ne donne aucun monument localisé à moins de 500 m.
- **Test plus dur** : 90 monuments tirés au sort dans six départements (29, 33, 44, 59, 63, 71), interrogés à leur propre emplacement. 85 ressortent en AC1, 2 seulement en AC4, **3 ne ressortent pas du tout** : un calvaire à Brignogan-Plage, un immeuble à Bordeaux, un château à La Chapelle-de-Bragny.
- AC2 et AC4 répondent. AC3 répond sur quatre réserves sur cinq (rien au point choisi en baie de Somme, qui était peut-être hors de la réserve).

Il faut toujours interroger AC1 **et** AC4 : à Arras, seul AC4 (et le site AC2) répond.

**La liste nationale** a changé d'adresse. Elle est sur data.gouv.fr, « Immeubles protégés au titre des Monuments Historiques », 46 816 notices, mise à jour le 17 décembre 2026. Sur 297 monuments lus, 14 (5 %) n'ont pas de position : ils ne peuvent être repérés que par la commune. L'API qui l'interroge en direct a souvent coupé pendant les essais : mieux vaut copier la liste chez nous chaque mois.

**Pas vérifié** : la précision du bord des périmètres de 500 m.

### Découverte : une zone de PLU vide

Bordeaux, Vannes, Vézelay et Ajain ne renvoient aucune zone, aucun document et aucune carte communale, sans être déclarées « sans PLU ». Une réponse vide ne veut donc pas dire « commune sans PLU ». Seul l'indicateur `is_rnu` de l'appel `gpu/municipality` le dit (vrai pour Arfeuille-Châtain).

### Annuaire des mairies

15 mairies trouvées sur 15, avec adresse, e-mail et téléphone, par le code de la commune (`api-lannuaire.service-public.gouv.fr`). Attention aux communes fusionnées : Les Sables-d'Olonne renvoient aussi une mairie déléguée.

## 6. Les quatre points sur la photo, en simulation

Mesuré le 22 décembre 2026 avec un appareil simulé. On décale chaque point au hasard, puis on compare la taille de l'ouvrage dessiné à la vraie. Photo de 26 mm.

| Points touchés | Décalage de 3 points d'image : médiane / 9 fois sur 10 | Décalage de 12 : médiane / 9 fois sur 10 |
|---|---|---|
| **Les quatre coins du mur** | 0,3 % / 0,9 % | 1,2 % / 3,5 % |
| Une baie | 0,7 % / 1,9 % | 3,0 % / 7,7 % |
| Une fenêtre | 2,4 % / 7,6 % | 11,6 % / 37,2 % |
| Une fenêtre, pour une clim | 1,4 % / 3,8 % | 5,6 % / 17,1 % |
| Quatre repères au sol, pour un abri | 0,4 % / 0,8 % | 1,5 % / 3,4 % |

- Le mur entier est le meilleur repère. Une petite fenêtre ne convient pas : l'écran prévient.
- Le calcul suppose un téléphone tenu vers 1,60 m de haut, à peu près droit. C'est une aide souple, pas une contrainte. Sans elle, les écarts sont nettement plus grands.

**Pas vérifié** : la méthode sur de vraies photos, avec la déformation de l'objectif et un sol en pente.

---

## Ce qui a changé dans le cahier des charges

Changements validés et appliqués le 22 décembre 2026 (version 1.1).

| Partie | Avant | Maintenant | Pourquoi |
|---|---|---|---|
| 6 | Papier : 2 exemplaires | 2 dossiers complets, **plus 2 exemplaires supplémentaires de DPC1 et de DPC2** | Bordereau du Cerfa |
| 8 | Codes DP1, DP2… | Codes DPC1, DPC2… sur les pièces | Imprimés sur le formulaire, qui demande de les reporter |
| 8 | Photos DP7 et DP8 : « en principe toujours » | Exigées si le projet est visible de l'espace public ou en secteur protégé. On les joint quand même | Bordereau du Cerfa |
| 8 | Notice jointe | La garder, sans cocher DPC11, réservée aux secteurs protégés | Bordereau du Cerfa |
| 9 | Résolution de la carte non précisée | 200 points par pouce, 1/5 000 par défaut | Noms de rues lisibles |
| 10 | Se remplit ou texte par-dessus | Se remplit. Noter les trois pièges et la limite de trois parcelles | Mesuré |
| 11 | Quatre points touchés | Ajouter une loupe et le conseil « la plus grande ouverture » | Erreur divisée par cinq environ |
| 11 | La plus grande ouverture | Les quatre coins du mur d'abord, l'ouverture en secours | Partie 6 : 3,5 % d'écart au lieu de 7,7 % (baie) ou 37,2 % (fenêtre), 9 fois sur 10 |
| 12 | Bâtiments : BD TOPO | Contours du **cadastre**, hauteur de la BD TOPO | Écart de plus d'un mètre une fois sur huit |
| 12 | Zone vide non traitée | Vide et pas `is_rnu` : « zone non publiée, à vérifier en mairie » | Bordeaux, Vannes, Vézelay, Ajain |
| 12 | Liste des monuments à prévoir | Copie mensuelle chez nous. Monument sans position dans la commune : contrôle manuel | 3 oublis sur 90, API instable |

## Ce que j'attends de vous

1. **20 photos** : 10 pour des pergolas, 5 pour des abris, 5 pour des clims, sans visage ni plaque, avec les dimensions d'une ouverture ou des repères au sol. À joindre à la conversation. Elles iront dans `essais/fichiers/`, qui n'est pas versionné.
2. **Le comparatif d'IA** : un accord pour environ 5 $ et une clé Vercel AI Gateway, par le formulaire sécurisé.
3. **La page de test** : éditeur, contact, hébergeur, et votre feu vert avant toute mise en ligne.
