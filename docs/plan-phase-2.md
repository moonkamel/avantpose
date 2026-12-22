# Plan de la phase 2 : un dossier complet et réel

Validé le 22 décembre 2026 : lot A tout de suite, lots B et C après la décision du 17 janvier. Le même jour, vous avez demandé de lancer aussi le lot B sans attendre. Périmètre : partie 17 du cahier des charges.

**À la fin** : un dossier complet pour une pergola, un carport, un abri, une clim ou une pompe à chaleur, avec photos, image du projet, notice et signature. Cinq dossiers réels sont déposés dans cinq communes.

## Une condition du cahier n'est pas remplie

La partie 4 dit : « La suite attend la décision du 17 janvier. » Cette décision repose sur la page de test, qui n'est pas encore en ligne. Sans elle, on construit sans savoir si des poseurs en veulent.

**Ma proposition** : mettre la page de test en ligne en premier. Pendant qu'elle tourne, faire seulement le lot A. Les lots B et C attendent la décision. C'est une exception au cahier, à accepter ou à refuser.

## Pas dans cette phase

Comptes, paiement, suivi après dépôt, rappels, e-mails envoyés par l'application, lecture du règlement du PLU, secteurs protégés, terrassement.

## Les étapes

### Lot A. Sans photo, sans dépense

| # | Étape | Terminé quand |
|---|---|---|
| 1 | **Abri.** Accolé ou isolé, toit à un pan, deux pans ou plat. Plan de masse, façades de l'abri, cases du Cerfa | Traits relus dans le PDF à 0,2 mm près. Aucun texte ne se chevauche sur le plus petit et le plus grand abri |
| 2 | **Clim et pompe à chaleur.** Au mur ou au sol, habillage, visible ou non. Plan de masse avec un détail, façade avant et après | Mêmes contrôles. Les cas « aucune formalité » s'arrêtent avant le dossier |
| 3 | **Notice** d'une page : matériaux, teintes, implantation | Elle ne contient que des données saisies. Une donnée absente est signalée, jamais inventée |
| 4 | **Relecture, signature, mandat.** Le client relit chaque page, signe au doigt, le PDF porte la date et l'empreinte du document signé. Version à signer sur papier toujours possible | Modifier le dossier après la signature l'annule (phase 3 : il faut d'abord toucher « Corriger »). Le mandat reste facultatif |
| 5 | **Trois exemples fictifs** : la pergola complétée, un abri, une clim | Chaque page vous est montrée en image |

**Réalisé le 22 décembre 2026.** 379 tests, 9 parcours au format téléphone et 5 essais sur les vrais services passent. Les trois exemples ont été regardés page par page.

À savoir :

- `npm run exemple` refait les trois exemples, dans `public/exemple-pergola`, `public/exemple-abri` et `public/exemple-clim`.
- Le mandat attend la relecture d'un juriste.
- La signature est un tracé avec date et empreinte. Ce n'est pas une signature électronique certifiée par un prestataire. L'acceptation par les mairies n'est pas vérifiée.
- Pour une clim ou une pompe à chaleur, la case « emprise créée » du Cerfa reste vide et figure dans « à compléter ».
- Contre une maison, le toit à deux pans avec pointes sur les côtés n'est pas proposé : il verserait l'eau sur le mur.

### Lot B. Avec les photos

| # | Étape | Terminé quand |
|---|---|---|
| 6 | **Trois photos guidées** : l'emplacement, la maison, la rue. Position lue puis effacée du fichier, flou au doigt pour les visages et les plaques | Aucune position ne reste dans le PDF. Une photo sans position se place à la main |
| 7 | **Points de vue** avec leur angle sur les plans de situation et de masse, arbres gardés ou supprimés, pages DPC7 et DPC8 | Symboles bien orientés, aucun chevauchement |
| 8 | **Photo en fond de façade** pour poser portes et fenêtres | Les cotes restent celles qui ont été saisies, jamais celles de la photo |
| 9 | **Image du projet, sans IA.** Quatre points sous une loupe, ouvrage en 3D à la bonne taille, réglage au doigt, validation | Essai sur vos 20 photos : écart de taille mesuré, photo par photo |
| 10 | **Image avec IA**, sur demande : lumière et matières dans une zone, trois essais au plus, photo d'origine recollée autour | Quatre modèles comparés. En dehors de la zone, l'image est identique au point près. Moins de 0,30 $ par dossier |

L'étape 9 suffit pour déposer. Si aucun modèle d'IA ne convient, on s'en passe.

**État au 22 décembre 2026.** Étapes 6, 7 et 8 réalisées. Étape 9 construite, **pas validée** : elle attend vos 20 photos. Étape 10 pas commencée : elle attend votre accord sur la dépense. 458 tests, 17 parcours au format téléphone et 5 essais sur les vrais services passent.

**Photos mises de côté** à votre demande le 22 décembre 2026. L'étape 9 reste ouverte et l'étape 10 attend.

À savoir :

- Les essais utilisent un décor dessiné, pas de vraies photos. Le comportement sur un vrai téléphone reste à vérifier.
- Poids mesuré : environ 2,2 Mo pour un dossier complet avec trois décors dessinés. De vraies photos pèseront plus lourd. La limite des sites de dépôt n'est toujours pas vérifiée.
- Une photo prise à plus de 500 m du terrain est signalée, et sa position est ignorée.
- L'ouvrage est dessiné par-dessus toute la photo, même une plante placée devant. L'écran le dit.
- Modifier une cote, une photo ou un point annule la validation de l'image.

**Correction du cahier validée le 22 décembre 2026 (partie 11).** Le cahier demandait de toucher « la plus grande porte ou fenêtre ». La simulation montre que les quatre coins du mur sont bien plus précis (`docs/verifications.md`, partie 6). L'écran propose donc les coins du mur en premier, et garde les ouvertures en secours.

### Lot C. Le réel

| # | Étape | Terminé quand |
|---|---|---|
| 11 | **Parcours chronométré sur un vrai téléphone**, étape par étape, puis correction de la plus lente | Temps notés dans `docs/chronometrage.md` |
| 12 | **Cinq dossiers réels**, relus ligne à ligne par vous, puis déposés | Cinq dépôts dans cinq communes |

Les tests sont écrits avant le code pour les plans, la notice, la signature, les points de vue et la méthode des quatre points.

## Mes choix, à confirmer

1. **Tout reste sur l'appareil**, comme en phase 1 : photos, identité, signature. Le PDF part par le bouton de partage du téléphone. Supabase attend la phase 3.
2. **Une seule exception, l'IA** : la partie utile de la photo part chez un prestataire. L'écran le dit avant l'envoi et demande l'accord. Ni nom ni adresse ne partent avec.
3. **La mention sous l'image dépend de ce qu'on a fait.** Le cahier et `CLAUDE.md` imposent « Simulation, image modifiée par IA » partout. Sans IA, ce serait faux. Je propose « Simulation, ouvrage dessiné sur la photo » dans ce cas. Les deux textes seraient à corriger.
4. **Le mandat est un modèle court** : déposer le dossier et échanger avec la mairie, pour ce projet seulement. Je le rédige, vous le faites relire par un juriste avant le premier vrai client.
5. **Version papier prévue dès le départ** : nous ne savons pas si les mairies acceptent une signature tracée à l'écran.

## Risques

- **Dates.** Décision le 17 janvier, dépôts avant le 31 : deux semaines pour les lots B et C. Trouver les cinq propriétaires est le plus long. Avec moins de cinq, je conseille de déposer ceux qui sont prêts plutôt que d'attendre.
- **Taille de l'image.** La méthode des quatre points n'est vérifiée qu'en simulation. Si l'écart est trop grand sur vos photos, on garde le réglage à la main.
- **Poids du PDF.** Les photos l'alourdissent, et la limite des sites de dépôt n'est pas vérifiée. À mesurer à l'étape 7.
- **Perte du téléphone.** Tant que rien n'est sauvegardé ailleurs, un dossier effacé est perdu. Pour les cinq dossiers réels, gardez une copie du PDF.
- **Accès protégé.** L'essai sur un vrai téléphone demande une adresse en ligne. Je propose un accès réservé, sans page publique. Je vous demanderai votre accord à ce moment-là, avec le coût éventuel.

## Ce que j'attends de vous

| Quoi | Pour | Bloque |
|---|---|---|
| Éditeur, contact, hébergeur et feu vert pour la page de test | maintenant | la décision du 17 janvier |
| Mesure à la règle du PDF d'exemple, essai dans Adobe Acrobat | maintenant | la fin de la phase 1 |
| Cinq propriétaires avec un vrai projet, d'accord pour servir d'exemple | à chercher dès maintenant | étape 12 |
| 20 photos (10 pergolas, 5 abris, 5 clims) avec les dimensions, sans visage ni plaque | étape 6 | étapes 9 et 10 |
| Accord pour environ 5 $ d'essais et clé Vercel AI Gateway, par formulaire sécurisé | étape 10 | étape 10 seulement |
| Relecture du mandat | étape 12 | le premier vrai client |
