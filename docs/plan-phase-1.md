# Plan de la phase 1 : le moteur, sur une pergola

À valider avant d'écrire du code. Périmètre : partie 17 du cahier des charges.

**À la fin** : on tape une adresse, on répond à quelques questions sur une seule page, et on obtient un PDF avec le Cerfa rempli, le plan de situation, le plan de masse et les façades.

## Pas dans cette phase

Photos, image du projet, notice, signature, mandat, abri et clim à l'écran, comptes, paiement. Rien n'est mis en ligne.

## Les étapes, dans l'ordre

| # | Étape | Terminé quand |
|---|---|---|
| 1 | **Règles d'urbanisme.** Un seul fichier de données, avec source et date. Il couvre tous les types, même si l'écran ne propose que la pergola et le carport | Les 16 cas de la partie 7 passent |
| 2 | **Géométrie.** Cotes en centimètres entiers, Lambert-93, distances aux limites, placement contre un mur ou isolé | Les distances d'un terrain fictif calculées à la main sont retrouvées |
| 3 | **Plan de masse (DPC2)**, à l'écran et dans le PDF | Traits relus dans le PDF à 0,2 mm près. Aucun texte ne se chevauche sur la plus petite et la plus grande pergola |
| 4 | **Services publics** : adresse, parcelle, bâtiments, PLU, secteurs protégés, monuments, mairie | Un service coupé, une zone vide ou un monument proche demandent un contrôle manuel, jamais « rien à signaler » |
| 5 | **Plan de situation (DPC1) et façades (DPC4)**, avant et après | Échelle vérifiée, pages regardées |
| 6 | **Cerfa** : table de correspondance séparée, liste « à compléter » | Valeurs relues, pages regardées. Une donnée inconnue reste vide |
| 7 | **La page**, pensée pour le téléphone (360 px, boutons de 48 px) | Parcours complet joué automatiquement, de l'adresse au PDF |
| 8 | **Dossier d'exemple** fictif et sa page d'exemple | Chaque page vous est montrée en image |

Les tests sont écrits avant le code pour les étapes 1 à 3.

## Mes choix, à confirmer

1. **Le PDF est fabriqué sur l'appareil, pas sur un serveur.** Le nom, la naissance et les coordonnées du client ne quittent pas le téléphone pendant cette phase. Le brouillon y reste aussi. Pas besoin de Supabase avant la phase 3, donc aucune dépense.
2. **Le PDF final est bloqué** tant qu'une distance affiche « ≈ ». Un aperçu marqué « Brouillon » reste possible.
3. **La maison vient du cadastre**, et sa vraie longueur se corrige à la main. Seule la hauteur vient de l'IGN, à confirmer.
4. **L'exemple utilise un terrain et une carte inventés**, signalés comme fictifs. Une vraie carte montrerait la parcelle de quelqu'un. Le vrai plan de situation est testé sur une mairie.
5. **Les monuments** : un fichier réduit (position, commune, référence), tiré de la liste nationale et rangé dans le projet. Son téléchargement demande d'autoriser un site de plus, `ministere-culture.s3.sbg.io.cloud.ovh.net`.

## Risques

- **Façades** : c'est la saisie la plus longue pour le poseur. En phase 1 elle reste simple : murs droits, toit à deux pans, quatre pans ou plat, portes et fenêtres rectangulaires.
- **Terrains compliqués** (plusieurs parcelles, forme en L) : testés sur des formes fictives, sans promettre tous les cas.
- **Monuments sans position** : on mesure combien de communes passent en contrôle manuel.

## Ce qui restera à faire par vous

- Imprimer le PDF à 100 % et mesurer les cotes à la règle.
- L'ouvrir dans Adobe Acrobat.
- Relire le dossier d'exemple.

## Résultat

Les huit étapes sont faites. Pour refaire les contrôles :

- `npm test` : règles, géométrie, plans, Cerfa, services simulés ;
- `npm run e2e` : le parcours au format téléphone, de l'adresse au PDF ;
- `NODE_USE_ENV_PROXY=1 npm run reel` : les vrais services publics, sur des lieux publics ;
- `npm run exemple` : le dossier d'exemple et ses images, dans `public/exemple-pergola/`.

Reste à faire par une personne : imprimer à 100 % et mesurer la barre d'échelle à la règle, ouvrir le PDF dans Adobe Acrobat.

La carte simple du cadastre, à la place de MapLibre, est validée et inscrite dans le cahier (version 1.2).

Écarts avec le cahier, à trancher :

- le plan de masse ne montre ni les arbres ni les points de vue des photos, qui viennent avec la phase 2 ;
- un terrain qui s'étend à plus de 250 m de l'adresse bloque le PDF final : des bâtiments pourraient manquer.
