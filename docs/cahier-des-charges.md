# Préalable, cahier des charges

Version 1.4, 22 décembre 2026. Corrigée après la phase 0, voir `docs/verifications.md`, puis après la phase 1 (carte, partie 15) et avec le plan de la phase 2 (parties 4 et 11), et pendant le lot B (partie 11, coins du mur).

Les parties 1 à 6 se lisent en dix minutes et décrivent le produit. Les parties 7 à 18 servent à le construire. La partie 21 liste ce que je n'ai pas pu vérifier.

---

## 1. L'essentiel

**Le produit.** Une application web, pensée pour le téléphone, qui fabrique le dossier de déclaration préalable de travaux à partir d'une adresse, de quelques cotes et de trois photos : Cerfa rempli, plans à l'échelle, image du projet, notice, marche à suivre pour déposer.

**Pour qui.** D'abord les poseurs de pergolas, d'abris et de clims. Ensuite les particuliers qui cherchent comment faire leur déclaration.

**L'idée qui nous distingue.** Le poseur sort du rendez-vous avec le dossier signé. Je n'ai vu cette promesse chez aucun des huit concurrents regardés.

**Pourquoi maintenant.**
- Environ 85 000 recherches par mois en France sur une soixantaine de requêtes liées (Semrush), avec un pic de février à avril.
- Un seul gros acteur, Urbassist, à 139 € le dossier, qui affiche Desjoyaux, Waterair ou Leroy Merlin parmi ses références. Son trafic a baissé d'un tiers en un an. Les autres sont petits.
- Les données utiles (cadastre, PLU, secteurs protégés, bâtiments) sont publiques et accessibles gratuitement.

**Réussite au 31 mars 2027** (mes objectifs, à confirmer) : 5 dossiers réels acceptés, 10 poseurs payants, moins de 15 minutes entre l'adresse et le PDF.

---

## 2. Mes choix, à confirmer ou à changer

| Sujet | Mon choix | Pourquoi | Si tu changes |
|---|---|---|---|
| Nom | Préalable | Choisi le 22 décembre 2026 à la place d'Avant-Pose, trop proche d'« Avant / Après® » (avantapres.fr), service en ligne concurrent. prealable.fr est libre ce jour-là, prealable.com est pris. Recherche à l'INPI faite à la main par toi le 22 décembre 2026 : rien de gênant. **Reste à faire : acheter prealable.fr.** Mot courant : marque difficile à protéger seule. Les noms techniques internes (`avant-pose`) ne changent pas. | Rechercher-remplacer dans la page et les textes |
| Prix poseur | 79 € HT par mois, 10 dossiers compris, 9 € HT le dossier en plus | Moins cher qu'un seul dossier Urbassist | Page de test et Stripe |
| Prix particulier | 59 € TTC le dossier, payé après l'avoir vu | Entre les petits acteurs (39 €) et Urbassist (139 €) | Page de test et Stripe |
| Cas couverts à l'ouverture | Pergola et carport, abri de jardin, clim et pompe à chaleur | Peu de pièces, des plans faciles à dessiner, la même formalité | Règles, dessins, textes |
| Limites à l'ouverture | Maison individuelle, 20 m² maximum, métropole, hors secteurs protégés | Une seule formalité, un seul formulaire | Partie 7 |
| Qui signe le Cerfa | Le client, toujours. Le poseur a un mandat pour déposer et échanger | Une société doit déposer en ligne dans les communes de plus de 3 500 habitants, un particulier a le choix | Parties 6 et 10 |
| Conservation | Brouillon non terminé : 30 jours. Dossier : 24 mois après la dernière activité | Garder le moins possible | Partie 13 |
| Calendrier | Partie 17 | Calé sur le délai d'un mois des mairies, pas sur tes heures disponibles, que je ne connais pas | Décaler les phases |

**Ce que tu as décidé :** ce produit plutôt que les autres pistes, 100 € par mois maximum avant les premiers clients, un lancement début 2027 construit avec Claude Code, la page de test et ce cahier des charges avant tout démarchage.

---

## 3. Objectifs, limites, échecs

**Objectifs**
1. Un poseur fait un dossier complet chez son client en moins de 15 minutes, au téléphone.
2. La mairie juge le dossier complet du premier coup : au moins 4 fois sur 5 sur les premiers dossiers réels.
3. Moins de 0,50 € de services payants par dossier.
4. Moins de 100 € de charges par mois tant qu'il n'y a pas de clients.

**Ce qu'on suit dans l'application** : durée entre l'adresse et le PDF, étape où les gens s'arrêtent, coût d'image par dossier, issue de chaque dossier.

**Pas à l'ouverture** : permis de construire, secteurs protégés, copropriétés, panneaux solaires, piscines, clôtures, fenêtres, lecture automatique du règlement du PLU, dépôt automatique en mairie, application à installer depuis un store.

**Ce serait un échec même si tout fonctionne**
- Un plan joli mais faux. Une distance erronée peut coûter un refus, ou un litige avec le voisin.
- Une image qui montre autre chose que l'ouvrage vendu.
- Passer pour un site officiel, ou promettre un accord. C'est la mairie qui décide.
- Un outil qu'il faut apprendre. Le poseur l'ouvre debout, dehors, avec un client à côté.

---

## 4. Le test avant de tout construire

La page est dans `landing/`. Elle a deux entrées : `#poseur` et `#particulier`.

Design validé le 22 décembre 2026, pour la page et l'application : grand bloc jaune, coins arrondis, vrais écrans et pages de l'exemple fictif, barre d'étapes en haut de l'application. À garder pour les prochains écrans. Pour relire la page en privé : `/accueil` sur le projet Vercel verrouillé, formulaire débranché. Si l'application ou l'exemple change, refaire les images de `landing/images/`.

Logo « L'accent », choisi le 22 décembre 2026 : l'accent de Préalable devient le toit d'une maison, et le « é » du nom reprend la même pente. Fichiers dans `marque/` (noir, blanc, icône jaune, onglet). Noir sur blanc ou sur jaune, blanc ou jaune sur noir, jamais en rouge. Ne pas le déformer. Recherche de logos proches à l'INPI : à faire.

**La mettre en ligne**
1. Fait le 22 décembre 2026 : projet Supabase « avant-pose », gratuit, à Paris, avec la table de `landing/supabase.sql`.
2. Remplir `landing/config.js` : adresse du projet, clé publique, éditeur, contact, hébergeur. Puis `npm run page` : il dit ce qui manque, et refuse une clé secrète.
3. Déployer le dossier `landing/` tel quel, fichier `.htaccess` compris, sans étape de construction. L'offre gratuite de Vercel est réservée à un usage non commercial : elle ne convient pas à cette page.
4. S'inscrire une fois soi-même, vérifier la ligne dans Supabase, la supprimer.
5. Au plus tard le 30 juin 2027, effacer les inscriptions, comme la page l'annonce.

**Ce qu'on mesure** : visites, utilisation du mètre, clics sur les prix, inscriptions, réponse à « vous prenez ? ». Les noms des événements sont dans `page.js`.

Les textes à envoyer et l'annonce sont prêts dans `docs/textes-du-test.md`. Décision du 22 décembre 2026 : les poseurs d'abord, la publicité pour les particuliers attend.

**Quand décider** (mes seuils) : le 17 janvier 2027.

| Public | Comment l'amener | On continue | On change l'angle |
|---|---|---|---|
| Poseurs | Page envoyée à 100 poseurs : e-mail professionnel (avec ton nom et un moyen de dire non), messages directs, groupes du métier | 10 inscrits ou plus, dont 4 « Oui » à 79 € | 3 inscrits ou moins |
| Particuliers | 80 € de Google Ads, une seule fois : environ 100 visites, le clic étant estimé autour de 1 $ sur ces requêtes | 5 inscrits ou plus | 1 inscrit ou aucun |

Entre les deux, on prolonge. Cent visites suffisent à écarter une page qui n'intéresse personne, pas à mesurer un taux précis : une page qui convertit réellement 2 % des visiteurs n'atteindrait 5 inscrits que 5 fois sur 100.

Les phases 0 et 1 avancent pendant le test. La suite attend la décision du 17 janvier, sauf le lot A de la phase 2 (`docs/plan-phase-2.md`), sans photo ni dépense, puis le lot B, avec les photos : exceptions acceptées le 22 décembre 2026. Dans le lot B, l'essai de l'IA attend toujours un accord sur la dépense. Le lot A de la phase 3 (`docs/plan-phase-3.md`), sans compte extérieur ni dépense, a la même exception.

---

## 5. Les façons de faire que j'ai comparées

**Forme du produit**

| Option | Pour | Contre |
|---|---|---|
| **Application web mobile (retenue)** | Un seul code, un lien suffit, mise à jour immédiate | Accès plus limité à l'appareil photo et à la boussole |
| Application iPhone et Android | Meilleur accès au téléphone, hors connexion | Deux stores à satisfaire, plus lent à corriger. À revoir si les poseurs le demandent |
| Service fait à la main derrière un formulaire | Vendable tout de suite | Ne tient pas au-delà de quelques dossiers. Sert de filet pour les 5 premiers |

**Dessin des plans**

| Option | Pour | Contre |
|---|---|---|
| **Un SVG en millimètres, le même à l'écran et dans le PDF (retenue)** | Une seule source, vectoriel, échelle vraie, testable | Hachures et textes à tracer soi-même |
| Page web imprimée en PDF par un navigateur | Mise en page facile | Lourd côté serveur, échelle moins sûre |
| Bibliothèque de CAO | Export DXF | Trop pour trois cas simples |

**Image du projet**

| Option | Pour | Contre |
|---|---|---|
| **La géométrie d'abord, l'IA ensuite (retenue)** | Taille et position exactes, résultat garanti même si l'IA échoue | Quatre points à placer sur la photo |
| L'IA seule, avec une consigne écrite | Très rapide à construire | Taille inventée, reste de la photo modifié. Dangereux pour une pièce officielle |
| Dessin seul, sans photo | Simple | Moins parlant pour le client et la mairie |

---

## 6. Les parcours

### Chez le client, avec le poseur

1. **Projet.** Pergola, carport, abri, clim ou pompe à chaleur. Pour les trois premiers : contre la maison ou isolé ?
2. **Adresse.** Saisie avec suggestions, ou « je suis sur place ». La parcelle s'affiche. Le poseur confirme et peut ajouter les parcelles voisines qui font partie du même terrain.
3. **Contrôles.** Zone du PLU, monuments historiques, sites, patrimoine. Quatre issues possibles :
   - « Déclaration préalable » : on continue.
   - « Rien à déposer » : on le dit, on donne la source, on ne compte pas de dossier.
   - « On ne fait pas ce cas » (permis, secteur protégé, copropriété) : on explique, on donne le lien officiel, on propose d'être prévenu.
   - « Contrôle impossible » (service en panne) : on demande une vérification manuelle sur le Géoportail de l'urbanisme. Une panne ne veut jamais dire « rien à signaler ».
4. **Cotes et matériaux.** Voir le tableau ci-dessous.
5. **Plan.** L'ouvrage apparaît sur le terrain. On le glisse au bon endroit, puis on saisit les distances mesurées sur place : elles priment sur celles calculées par la carte. L'emprise de la maison se corrige en touchant un mur et en tapant sa vraie longueur.
6. **Trois photos.** L'emplacement, la maison, la rue. Position et direction sont relevées, et corrigeables à la main sur le plan.
7. **Façade** (pergola accolée, clim). Largeur, hauteur, forme du toit, puis portes et fenêtres posées depuis une palette, avec la photo de la maison en fond et leurs dimensions réelles.
8. **Image du projet.** Partie 11.
9. **Le client.** Identité, naissance, adresse, e-mail, téléphone. Il relit tout le dossier, puis signe le Cerfa et le mandat à l'écran.
10. **Le dossier.** Un PDF, la liste des pièces cochée, l'envoi au client, la marche à suivre pour déposer.

| Projet | Ce qu'on demande |
|---|---|
| Pergola, carport | Largeur, avancée, hauteur au mur, hauteur côté jardin, poteaux, structure et teinte, couverture, mur concerné et décalage, distances aux deux limites les plus proches |
| Abri | Longueur, profondeur, hauteur au faîtage et à l'égout, toit (un pan, deux pans, plat), murs et teinte, couverture, distances aux deux limites les plus proches |
| Clim, pompe à chaleur | Largeur, hauteur, profondeur du groupe, fixé au mur ou posé au sol, hauteur de pose, mur et position, habillage et teinte, visible depuis la rue ou chez le voisin, distance à la limite |

**Une cote qui figure sur un plan a été saisie ou confirmée par une personne.** Tant qu'une distance vient seulement de la carte, elle s'affiche avec « ≈ » et le PDF final reste bloqué.

Le réseau peut manquer dans un jardin : le brouillon et les photos sont gardés sur le téléphone et envoyés au retour de la connexion.

**La marche à suivre pour déposer**
- En ligne : le service de la commune, ou le service national AD'AU sur service-public.gouv.fr. À Paris, c'est la seule voie.
- Par e-mail ou formulaire de contact, si la commune l'accepte.
- Sur papier : recommandé avec accusé de réception ou guichet : 2 dossiers complets, plus 2 exemplaires supplémentaires du plan de situation (DPC1) et du plan de masse (DPC2).
- L'application affiche les coordonnées de la mairie et garde la date de dépôt.

### Seul, en tant que particulier

Mêmes étapes, sans compte au départ. À la fin : aperçu de toutes les pages, en images avec filigrane et jamais en PDF, puis e-mail, paiement de 59 €, PDF sans filigrane et lien de retour par e-mail. Une correction demandée par la mairie est refaite sans supplément.

### Après le dépôt

L'utilisateur saisit la date de dépôt et le numéro de dossier. L'application suit :
- le délai d'un mois pour répondre ou demander une pièce ;
- si une pièce est demandée : trois mois pour compléter, correction dans l'application, nouveau PDF ;
- après l'accord : panneau à afficher (plus de 80 cm), validité de trois ans, déclaration d'achèvement en fin de chantier.

Rappels par e-mail à l'auteur du dossier, trois jours avant et le jour de chaque échéance. Chaque issue (accord, pièce demandée, refus) est enregistrée : c'est notre taux de réussite, et la meilleure preuve commerciale.

**Statuts d'un dossier** : brouillon, à signer, prêt, déposé, pièce demandée, accordé, refusé, abandonné. Pas d'écran d'administration à l'ouverture, le tableau de bord Supabase suffit.

---

## 7. Les règles d'urbanisme

Un seul fichier de règles, en données, avec pour chacune sa source et sa date de vérification. Aucun seuil ailleurs dans le code. La page de test applique déjà les mêmes seuils (`landing/page.js`, fonction `formalite`).

| Cas | Condition | Résultat | Source |
|---|---|---|---|
| Pergola, carport isolé | jusqu'à 5 m² | Aucune formalité | F36773 |
| Pergola, carport isolé | plus de 5, jusqu'à 20 m² | Déclaration | F36773 |
| Pergola, carport accolé | jusqu'à 20 m², même sous 5 m² (l'aspect de la maison change) | Déclaration | F36773 |
| Pergola, carport | plus de 20 m² | Hors offre. En droit : permis, sauf accolé jusqu'à 40 m² en zone urbaine d'un PLU | F36773 |
| Abri isolé | jusqu'à 5 m² | Aucune formalité | F662 |
| Abri | plus de 5, jusqu'à 20 m² | Déclaration | F662 |
| Abri accolé | jusqu'à 5 m² | Déclaration, car l'aspect du bâtiment change | F662, vérifié le 22 décembre 2026 |
| Abri | plus de 20 m² | Hors offre | F662 |
| Clim | change l'aspect extérieur (fixée en façade, par exemple) | Déclaration | F36778 |
| Clim | ne change pas l'aspect extérieur | Aucune formalité | F36778 |
| Pompe à chaleur | visible de l'espace public ou d'un bâtiment voisin | Déclaration | F36778 |
| Pompe à chaleur | non visible | Aucune formalité | F36778 |
| Tous | secteur protégé | Hors offre. Les exemptions ci-dessus ne s'y appliquent pas | F36773, F36778 |

Les fiches sont sur `https://www.service-public.gouv.fr/particuliers/vosdroits/` suivi du numéro.

**Alerte de recul.** Sans règle particulière du PLU, l'ouvrage est en limite de terrain ou à 3 m au moins (F36773). Entre les deux, on affiche un avertissement, sans bloquer.

**Le PLU.** À l'ouverture, avec un maximum de 20 m², la zone ne change aucun résultat du tableau. L'application l'affiche avec le lien vers le règlement et cinq points à vérifier : recul, emprise maximale, hauteur, teintes et matériaux, espaces verts. Elle ne prétend pas avoir lu le règlement.

**Calcul.** Cotes stockées en centimètres entiers, surfaces en cm² entiers. Pas de comparaison sur des nombres à virgule.

**Cas de test obligatoires**

| Entrée | Attendu |
|---|---|
| Pergola accolée 4,00 × 3,00 | Déclaration |
| Pergola accolée 2,00 × 2,00 | Déclaration |
| Pergola isolée 2,50 × 2,00 (5,00 m²) | Aucune formalité |
| Pergola isolée 2,51 × 2,00 | Déclaration |
| Pergola accolée 5,00 × 4,00 (20,00 m²) | Déclaration |
| Pergola accolée 5,01 × 4,00 | Hors offre |
| Abri isolé 2,50 × 2,00 | Aucune formalité |
| Abri isolé 3,00 × 2,50 | Déclaration |
| Abri isolé 5,01 × 4,00 | Hors offre |
| Clim fixée en façade | Déclaration |
| Clim au sol, façade intacte | Aucune formalité |
| Pompe à chaleur visible depuis la rue | Déclaration |
| Pompe à chaleur non visible | Aucune formalité |
| Abri de 4,50 m² aux abords d'un monument | Hors offre, jamais « aucune formalité » |
| Service des secteurs protégés en panne | Contrôle manuel demandé |
| Commune sans PLU, abri de 8 m² | Déclaration |

---

## 8. Les pièces du dossier

D'après la notice officielle 51434. Le formulaire 16702*03 imprime les codes DPC1, DPC2… et demande de les reporter sur chaque pièce : ce sont eux qui figurent sur les pièces. Ils restent configurables. Dans ce cahier, « DP1 » désigne la pièce DPC1, et ainsi de suite.

| Pièce | Quand la mairie l'exige | Pergola | Abri | Clim |
|---|---|---|---|---|
| Cerfa 16702*03 | Toujours | oui | oui | oui |
| DP1 Plan de situation | Toujours. Montre l'endroit et l'angle des photos | oui | oui | oui |
| DP2 Plan de masse coté | Construction créée ou volume modifié | oui | oui | oui, pour situer le groupe |
| DP3 Coupe | Profil du terrain modifié | non | non, sauf terrassement : hors offre à l'ouverture | non |
| DP4 Façades et toitures | Si modifiées. État actuel et état futur | oui | oui, celles de l'abri | oui |
| DP6 Insertion | Visible de l'espace public, ou secteur protégé | oui | oui | oui |
| DP7 Photo proche | Visible de l'espace public, ou secteur protégé | oui | oui | oui |
| DP8 Photo lointaine | Visible de l'espace public, ou secteur protégé | oui | oui | oui |
| Notice | Facultative ici, une page : matériaux, teintes, implantation | oui | oui | oui |
| Mandat | Quand le poseur dépose ou échange pour le client | oui | oui | oui |

DP5 ne sert que si DP4 ne suffit pas à montrer l'aspect extérieur, DP11 seulement en secteur protégé.

On joint DP6, DP7, DP8 et la notice même quand elles ne sont pas exigées : elles ne coûtent rien et évitent une demande de complément. La case DPC11 du bordereau reste vide : cette notice-là ne concerne que les secteurs protégés.

---

## 9. Les plans

**Ce que j'ai mesuré le 22 décembre** avec `@cantoo/pdf-lib` 2.11.1 : un rectangle de 20 × 15 mm dessiné en SVG ressort à 20 × 15 mm dans le PDF, à 0,1 mm près, en vectoriel, accents compris. Un motif de hachures `<pattern>` fait planter la bibliothèque : tracer les hachures ligne par ligne.

**Règles communes**
- Un dessin est un SVG dont l'unité est le millimètre de papier.
- A4 paysage par défaut, A3 si le terrain ne tient pas. Échelle : la plus grande parmi 1/100, 1/200, 1/250, 1/500 qui montre tout le terrain. Au-delà, 1/1000 avec un détail au 1/200.
- L'existant en noir, hachuré pour les bâtiments. Le projet en rouge.
- Cartouche : pièce, adresse, parcelles, échelle et règle graphique, nord, date, nom ou logo du poseur, mention « établi d'après les cotes fournies par le déclarant ».
- Aucun texte ne chevauche un autre texte ou une cote. À vérifier sur le plus petit et le plus grand projet de chaque type.

**DP1.** Carte IGN au 1/5 000 par défaut, jusqu'au 1/25 000, demandée à 200 points par pouce (à 300, les noms de rues sont illisibles), terrain repéré, nord, échelle, points de vue des photos avec leur angle, mention de la source.

**DP2.** Limites et surface du terrain, parcelles voisines en gris, rue, bâtiments existants, projet avec longueur, largeur et hauteur, distances aux deux limites les plus proches et à la maison si l'ouvrage est isolé, arbres gardés ou supprimés, points de vue DP7 et DP8 avec leur angle.

**DP4.** Avant et après sur la même page, hauteurs, matériaux et teintes en toutes lettres.

**Test de référence.** Un terrain fictif enregistré, un projet connu : on génère le PDF, on relit les coordonnées des traits, on compare aux cotes à 0,2 mm près.

---

## 10. Le Cerfa

- Formulaire : `https://www.formulaires.service-public.gouv.fr/gf/cerfa_16702.do`. Version 16702*03, en vigueur le 22 décembre 2026.
- À enregistrer dans `ressources/cerfa/` avec sa date de téléchargement et son empreinte.
- Le PDF se remplit : 386 champs ordinaires, ni chiffrés ni XFA, listés dans `essais/cerfa-champs.json`. Trois pièges : aplatir seulement un fichier enregistré puis relu, sinon le lieu et la date disparaissent ; fixer la taille du texte de la description ; redessiner la coche de DPC1.
- Trois parcelles au maximum sur le formulaire. Au-delà, il faut l'annexe « Références cadastrales complémentaires ».
- Une table de correspondance « champ du formulaire, donnée du dossier », séparée du code.
- Ce qu'on ne sait pas reste vide et apparaît dans une liste « à compléter ». On n'invente jamais une case.
- Données à prévoir : identité et naissance du déclarant, coordonnées, accord pour recevoir les courriers par e-mail, adresse du terrain, références cadastrales de toutes les parcelles et surface, nature des travaux, description courte, surfaces avant et après, résidence principale ou non, date, lieu, signature. Liste à caler sur le PDF.
- Une vérification automatique mensuelle alerte si le numéro de version change sur le site officiel.
- La signature est un tracé à l'écran, posé sur le PDF, avec date et empreinte du document signé.

---

## 11. L'image du projet

La taille et la position viennent de la géométrie, jamais de l'IA.

1. L'utilisateur touche quatre points dont on connaît les distances réelles, avec une loupe sous le doigt : un point mal placé fausse la taille de plus de 25 % dans les pires cas.
   - Pergola accolée, clim : les quatre coins du mur, dont la longueur et la hauteur sont saisies à l'étape façade. C'est le repère le plus précis en simulation (`docs/verifications.md`, partie 6). S'ils ne sont pas tous visibles : les quatre coins de la plus grande porte ou fenêtre, avec un avertissement si elle est petite.
   - Abri, ouvrage isolé : quatre repères posés au sol à ses coins avant la photo (un pot, une chaise, un trait de craie).
2. Avec ces points et la focale lue dans la photo (26 mm par défaut si l'information manque), on calcule la position de l'appareil et on affiche l'ouvrage en 3D, à la bonne taille et au bon endroit. Un réglage fin reste possible au doigt.
3. Cette première version est déjà utilisable. Elle ne coûte rien et reste disponible quoi qu'il arrive.
4. Sur demande, une IA règle la lumière, les ombres et les matières, uniquement dans une zone autour de l'ouvrage.
5. On recolle toujours la photo d'origine en dehors de cette zone. Le reste du terrain ne peut donc pas changer.
6. L'utilisateur compare avec le tracé et valide. Sans validation, pas d'image dans le dossier. Trois essais au maximum.
7. La page porte la mention « Simulation, image modifiée par IA » si l'IA est passée, « Simulation, ouvrage dessiné sur la photo » sinon. Le règlement européen sur l'IA demande de signaler ce type d'image depuis le 2 août 2026.

**Choix du modèle** en phase 0, sur 20 photos (10 pergolas, 5 abris, 5 clims) : taille respectée, réalisme, moins de 20 secondes, prix. À comparer via Vercel AI Gateway, prix relevés le 22 décembre : `bytedance/seedream-5.5` (0,02 à 0,035 $), `bfl/flux-3.1-image` (0,015 à 0,03 $), `klingai/kling-image-4.0` (0,063 $), `bfl/flux-3-image` (0,048 à 0,10 $). Plafond : 0,30 $ par dossier.

---

## 12. Les données publiques

Toutes ont répondu correctement les 21 et 22 décembre 2026.

| Besoin | Appel | Ce qu'on lit |
|---|---|---|
| Adresse | `https://data.geopf.fr/geocodage/search?q=…&limit=5` | `label`, `postcode`, `citycode`, `x`, `y` (Lambert-93), coordonnées GPS |
| Parcelle | `https://apicarto.ign.fr/api/cadastre/parcelle?geom={"type":"Point","coordinates":[lon,lat]}` | contour (GPS), `section`, `numero`, `idu`, `contenance` (m²), `code_insee` |
| Zone du PLU | `https://apicarto.ign.fr/api/gpu/zone-urba?geom=…` | `typezone`, `libelle`, `libelong`, `partition`, `gpu_doc_id`, `nomfic` |
| Secteurs protégés | `https://apicarto.ign.fr/api/gpu/assiette-sup-s?geom=…&categorie=AC1` (monuments, testé), puis `AC2` (sites), `AC3` (réserves naturelles) et `AC4` (sites patrimoniaux), testés. Toujours interroger les quatre | `suptype`, `typeass`, `nomsuplitt` |
| Altitude | `https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=…&lat=…&resource=ign_rge_alti_wld&zonly=false` | `z` |
| Contour des bâtiments | Même appel que la ligne suivante, avec `TYPENAMES=CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment` | contour, cohérent avec les parcelles |
| Hauteur des bâtiments | `https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&COUNT=50&BBOX=xmin,ymin,xmax,ymax,EPSG:2154` | `hauteur`, altitudes. Pas le contour |
| Fond de carte du plan de situation | WMS `https://data.geopf.fr/wms-r/wms`, couche `GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`, `CRS=EPSG:2154` | image à l'échelle, testée |
| Commune sans PLU | `https://apicarto.ign.fr/api/gpu/municipality?insee=…` | `is_rnu` |
| Coordonnées de la mairie | `https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records`, par code de commune | adresse, e-mail, téléphone, horaires. Une commune fusionnée renvoie aussi ses mairies déléguées |
| Monuments historiques | data.gouv.fr, « Immeubles protégés au titre des Monuments Historiques », copié chez nous chaque mois | position, commune, type de protection |

**Règlement du PLU** : `https://data.geopf.fr/annexes/gpu/documents/{partition}/{gpu_doc_id}/{nomfic}`. Pour une des communes testées, ce fichier n'était qu'une note renvoyant ailleurs : toujours proposer aussi le lien vers le Géoportail de l'urbanisme.

**Le piège des secteurs protégés.** Une réponse vide veut dire « rien de publié ici », pas « rien de protégé » : toutes les servitudes ne sont pas forcément en ligne. En phase 0, 3 monuments sur 90 ne ressortaient pas. Deuxième contrôle obligatoire : la liste nationale des monuments historiques. S'il y en a un à moins de 500 m, ou un sans position dans la commune, on demande une vérification manuelle. L'écran dit « aucun secteur protégé trouvé dans les données publiées », jamais « vous n'êtes pas en secteur protégé ».

**Le piège de la zone vide.** Bordeaux, Vannes, Vézelay et Ajain ne renvoient aucune zone sans être « sans PLU ». Zone vide et `is_rnu` faux : l'écran dit « zone non publiée, à vérifier en mairie ».

**Le piège des deux cartes.** Une distance ne se calcule jamais entre un bâtiment de l'IGN et une limite du cadastre : l'écart dépasse 1 m une fois sur huit.

**Précautions**
- Appels depuis le serveur, 8 secondes maximum, deux nouvelles tentatives, réponses gardées 30 jours.
- La réponse sur les secteurs protégés a pesé 816 Ko dans un centre-ville : ne garder que les attributs, jamais les contours.
- Mesures et distances en Lambert-93 (EPSG:2154), jamais en degrés.
- Comparer la surface calculée du contour avec `contenance`. Plus de 5 % d'écart : avertir.
- Le cadastre ne fait pas foi pour les limites de propriété : d'où les distances mesurées sur place.
- Un téléphone peut retirer la position d'une photo à l'envoi. Dans ce cas, l'utilisateur place le point de vue sur le plan.

---

## 13. Données et sécurité

| Table | Contenu |
|---|---|
| `organisations` | Poseur ou particulier, nom, SIRET, logo, client Stripe |
| `membres` | Qui appartient à quelle organisation. Prêt pour plusieurs utilisateurs, écran d'invitation plus tard |
| `dossiers` | Statut, type, adresse, parcelles, contrôles, cotes, implantation, dates de dépôt et de réponse |
| `declarants` | Identité du client, séparée du reste pour être effacée seule |
| `photos` | Rôle, fichier, position, direction |
| `rendus` | Images générées, modèle, coût, validation |
| `signatures` | Tracé, date, empreinte du document signé |
| `documents` | Versions du PDF, empreinte, avec ou sans filigrane |
| `evenements` | Déposé, pièce demandée, accord, refus |
| `cache_geo` | Réponses des services publics, date d'expiration |

**Accès**
- Sécurité par ligne sur toutes les tables : on ne voit que son organisation. Un test automatique prouve qu'un compte A ne lit rien du compte B.
- Fichiers privés, liens temporaires de 10 minutes.
- Les photos vont du téléphone directement au stockage par lien signé : une fonction Vercel refuse les envois de plus de 4,5 Mo. Même chose pour livrer le PDF.
- Le brouillon d'un particulier sans compte est lié à un cookie sécurisé, jamais à un numéro devinable dans l'adresse.
- Clés secrètes côté serveur uniquement. Limite de débit sur l'adresse, l'image et l'envoi d'e-mails.

**Vie privée**
- Hébergement des données et des fonctions en Europe.
- Position lue dans la photo, puis métadonnées effacées du fichier.
- Visages et plaques : consigne de cadrage à la prise de vue, outil de flou simple.
- Aucune donnée personnelle dans les journaux ni dans la mesure d'audience. Pas de cookie publicitaire.
- Pour un poseur, nous sommes sous-traitant de ses données clients : clause à prévoir dans les conditions. Pour un particulier, nous sommes responsables.
- Suppression complète depuis le compte.

---

## 14. Paiement

- Stripe Checkout et portail client. Aucun numéro de carte ne passe chez nous.
- Un dossier compte quand le PDF sans filigrane est produit la première fois. Les corrections du même projet sont gratuites.
- À 10 dossiers dans le mois : achat d'un dossier en plus à 9 € HT, en un clic, sans changer d'abonnement.
- Résiliation en ligne, effet à la fin du mois payé.
- L'affichage HT ou TTC dépend du régime de TVA choisi : à régler avant l'ouverture.

---

## 15. Technique

Versions stables relevées sur npm le 22 décembre 2026. Prendre la version corrective la plus récente de chaque version majeure.

| Rôle | Choix | Version |
|---|---|---|
| Application | Next.js (App Router), React, TypeScript | 16.5, 19.3, 7.1 |
| Base, comptes, fichiers | Supabase, région européenne | supabase-js 2.121, ssr 0.12 |
| Styles | Tailwind CSS, avec les couleurs et polices de la page de test | 4.3 |
| Carte | dessin SVG du cadastre, fait par l'application, sans bibliothèque ni vue aérienne | sans objet |
| Géométrie | proj4, Turf | 2.23, 7.5 |
| PDF et Cerfa | `@cantoo/pdf-lib`. L'original `pdf-lib` n'a plus de version depuis 2021 | 2.11 |
| Image | three.js pour la 3D, sharp pour les fichiers, AI SDK pour le modèle | 0.188, 0.35, 7.1 |
| Validation des données | Zod | 4.6 |
| Paiement, e-mails | Stripe, Resend | 23.4, 6.50 |
| Hors connexion | Brouillon dans IndexedDB, Serwist pour le cache | idb 8.0, 9.6 |
| Tests | Vitest, Playwright | 5.1, 1.66 |

- Fonctions Vercel dans une région européenne, proche de la base. La région par défaut est aux États-Unis.
- Projet Vercel « avant-pose », créé le 22 décembre 2026 : fonctions à Paris, Node 22, aucune clé. Il est verrouillé en entier (connexion Vercel demandée) et non relié à GitHub : la branche principale du dépôt étant celle du travail en cours, chaque envoi deviendrait la version en ligne. Avant toute ouverture au public ou vente : passer à l'offre Pro, puis lever le verrou.
- Connexion par code reçu par e-mail, sans mot de passe.
- Cibles : Safari iPhone et Chrome Android, deux dernières versions, à partir de 360 px de large. Utilisable d'une main, en plein soleil : contrastes forts, boutons de 48 px.

---

## 16. Être trouvé

Volumes mensuels et difficulté sur 100, France, Semrush, décembre 2026.

| Page (dans `landing/`) | Requêtes visées |
|---|---|
| Accueil, pour les poseurs | nom du service, logiciel de déclaration préalable |
| Guide de la déclaration préalable | déclaration préalable de travaux (12 100, 25), déclaration préalable (5 400, 27) |
| Le Cerfa 16702 | cerfa déclaration préalable (3 600, 13), cerfa 16702 (2 900, 10), dpc1 (880, 12) |
| Exemple pergola | exemple déclaration préalable pergola (480, 15) |
| Exemple abri de jardin | déclaration abri de jardin (880, 19), exemple abri de jardin pdf (590, 19) |
| Exemple carport | carport permis de construire (720, 18), déclaration préalable carport (170, 9) |
| Exemple climatisation | déclaration préalable climatisation (140, 19) |
| Plan de masse | plan de masse (14 800, 19), plan de masse gratuit (1 300, 25), exemple plan de masse (1 300, 19) |
| Plan de situation | plan de situation (6 600, 31) |
| Plan des façades | plan des façades et des toitures (590, 19), plan de façade (390, 20) |
| Plan de coupe | plan de coupe (2 900, 14) |

- Les pages sont prêtes depuis le 22 décembre 2026. Leurs textes sont dans `scripts/pages-publiques.ts`, leurs seuils viennent de `regles.json`. Après un changement : `npm run pages`. Si un exemple change : `npm run exemple`, puis `python3 scripts/images-accueil.py`, puis `npm run pages`.
- L'outil gratuit donnerait le plan du terrain existant, à l'échelle, depuis l'adresse. Il attend la décision du 17 janvier. Concurrent déjà en place : plan-de-masse.fr, deuxième sur « plan de masse ».
- Les exemples sont sur un terrain fictif, signalé comme tel. Les vrais dossiers les remplacent dès qu'on a l'accord écrit des propriétaires, noms et adresses masqués.
- « Préalable » est un mot courant : toujours écrire prealable.fr dans les messages.
- Pas de page par ville ni d'articles en série.
- À l'ouverture : déclarer le site dans la Search Console de Google (gratuite) et y envoyer `sitemap.xml`.
- Chaque page montre toutes les pièces en image : « exemple » et « pdf » sont les mots que les gens tapent.

---

## 17. Les phases

Le code ira vite. Ce qui fixe les dates, ce sont les mairies (un mois de réponse) et les essais sur de vrais terrains. **Pour ouvrir en mars avec des accords à montrer, les 5 dossiers réels doivent être déposés avant le 31 janvier.**

### Phase 0. Lever les doutes (jusqu'au 3 janvier)

Page de test en ligne, et cinq vérifications jetables :
1. Le PDF du Cerfa se remplit-il ? Quels codes de pièces affiche-t-il ?
2. La carte IGN s'exporte-t-elle en image nette à l'échelle ?
3. L'image : la méthode des quatre points et quatre modèles d'IA sur 20 photos.
4. Les bâtiments de l'IGN tombent-ils juste sur le cadastre ? Dix adresses variées, dont une en zone rurale et une sans PLU.
5. Sur ces dix adresses, plus cinq proches d'un monument : les secteurs protégés ressortent-ils tous ?

**Pour toi, dès maintenant :** commencer à chercher 5 propriétaires qui ont un vrai projet de pergola, d'abri ou de clim. C'est ce qui risque de prendre le plus de temps, et rien n'ouvre sans eux.

*Fini quand* : `docs/verifications.md` donne une réponse chiffrée à chaque question, avec les captures.

> Lis CLAUDE.md et docs/cahier-des-charges.md. Fais uniquement la phase 0. Le code est jetable et reste dans essais/. Écris les résultats dans docs/verifications.md, avec ce qui change dans le cahier des charges. Pour les photos et le PDF du Cerfa, dis-moi ce que tu attends de moi et où le déposer.

### Phase 1. Le moteur, sur une pergola (jusqu'au 17 janvier)

De l'adresse au PDF, sur une seule page, sans compte : parcelle, contrôles, règles, cotes, implantation, DP1, DP2, DP4 (façade saisie à la main), Cerfa. Le dossier fictif qui en sort devient la première page d'exemple du site.

*Fini quand* : les 16 cas de test de la partie 7 passent, le test de référence de la partie 9 passe, et le PDF imprimé se mesure à la règle.

> Le cahier des charges et docs/verifications.md sont validés. Écris le plan de développement de la phase 1, fais-le-moi valider, puis réalise-le en commençant par les tests des règles et du plan de masse. À la fin, génère un dossier d'exemple et montre-moi chaque page en image.

### Phase 2. Un dossier complet et réel (dépôts avant le 31 janvier, si le test est positif)

Photos guidées, points de vue, photo en fond de façade, image du projet, notice, signature, mandat. Puis l'abri et la clim, avec leurs pages d'exemple.

*Fini quand* : 5 dossiers réels sont déposés dans 5 communes différentes, relus ligne à ligne par toi avant l'envoi. Gratuits pour les propriétaires, avec leur accord pour servir d'exemple.

> Fais la phase 2 du cahier des charges. Teste le parcours complet sur un vrai téléphone. Chronomètre chaque étape et dis-moi laquelle est la plus lente.

### Phase 3. Comptes, paiement, suivi (jusqu'au 14 février)

Connexion, organisations, liste des dossiers, Stripe, filigrane, échéances et rappels, suppression des données.

*Fini quand* : un paiement de test débloque un PDF, un compte ne voit rien d'un autre, un rappel part à la bonne date.

> Fais la phase 3. Écris d'abord le test qui prouve qu'une organisation ne peut rien lire d'une autre. Utilise Stripe en mode test. N'envoie aucun e-mail à une vraie personne sans me demander.

### Phase 4. Bêta et pages publiques (jusqu'au 28 février)

3 à 5 poseurs l'utilisent en rendez-vous. Outils gratuits « plan de masse » et « plan de situation » en ligne, vrais dossiers à la place des exemples fictifs.

*Fini quand* : 10 dossiers faits par des poseurs sans aide, moins de 15 minutes en médiane.

> Fais la phase 4. Commence par les retours des poseurs dans docs/retours.md, classe-les par fréquence, propose-moi les corrections avant de coder.

### Phase 5. Ouverture (mars)

Un e-mail aux inscrits de la page de test, un seul, comme promis. Ensuite, selon les réponses au formulaire : piscines, panneaux solaires ou menuiseries.

---

## 18. Ce que ça coûte

| Poste | Par mois |
|---|---|
| Vercel Pro (usage commercial) | 20 $ |
| Supabase | 0 $ pendant le test, 25 $ dès le premier dossier réel |
| Nom de domaine | environ 1 € |
| E-mails, mesure d'audience | 0 € à ce volume, seuils gratuits à revérifier |
| **Total avant clients** | **environ 20 € pendant le test, 45 € ensuite** |

En plus : 80 € de publicité une seule fois en janvier, ce qui porte ce mois-là à 100 €, jusqu'à 0,30 $ d'image par dossier, la commission Stripe sur les ventes, et une assurance responsabilité civile professionnelle à partir des premières ventes, à faire chiffrer.

L'offre gratuite de Supabase se met en pause après 7 jours de faible activité. Elle convient à la page de test tant qu'elle reçoit des visites, pas à de vrais dossiers.

---

## 19. Risques et moments où l'on s'arrête

| Risque | Comment on le voit | Ce qu'on fait |
|---|---|---|
| Les poseurs ne paient pas | Test : 3 inscrits ou moins sur 100 contactés | Particuliers d'abord, ou l'autre piste gardée en réserve (factures impayées) |
| Un plan est faux | Écart entre plan et mesure sur place | Cotes confirmées par une personne, assurance, correction immédiate |
| La mairie demande des compléments | 2 dossiers réels sur 5 ou plus, par notre faute | On n'ouvre pas avant d'avoir corrigé |
| La signature à l'écran est refusée | Dossiers réels de la phase 2 | Signature sur papier, le reste ne change pas |
| Une règle change | Vérification mensuelle, date sur chaque règle | Mise à jour d'un seul fichier |
| Un service public tombe | Alerte | Réponses gardées 30 jours, saisie manuelle |
| Urbassist, déjà lié à de grands réseaux, vise les mêmes poseurs | Veille, questions aux inscrits | Les petits poseurs indépendants d'abord, la vitesse en rendez-vous, le prix |
| Un secteur protégé passe inaperçu | Phase 0, puis réponses des mairies | Double contrôle (partie 12) et vérification manuelle |

**Dernier point d'arrêt : le 30 avril 2027.** Moins de 10 clients payants à cette date, en pleine saison : on arrête l'abonnement poseur et on garde seulement ce qui se vend.

---

## 20. À régler en dehors du code

- Statut de l'entreprise et régime de TVA.
- Achat du domaine prealable.fr (recherche à l'INPI faite le 22 décembre 2026).
- Assurance responsabilité civile professionnelle avant la première vente.
- Mentions légales, conditions de vente, politique de confidentialité, clause de sous-traitance pour les poseurs.
- Vente aux particuliers : médiateur de la consommation, accord exprès pour commencer avant la fin du délai de rétractation, fonction de rétractation en ligne (à vérifier).
- Nos propres factures aux professionnels devront être émises au format électronique à partir du 1er septembre 2027.

---

## 21. Ce que je n'ai pas vérifié

- L'affichage du Cerfa rempli dans Adobe Acrobat, et l'impression des plans mesurée à la règle.
- Si les mairies acceptent une signature tracée à l'écran.
- Si les modèles d'image respectent bien une zone à modifier.
- La précision du bord des périmètres de protection. On sait seulement que 3 monuments sur 90 manquent.
- La méthode des quatre points sur de vraies photos : elle n'est testée qu'en simulation.
- La fonction de rétractation en ligne, obligatoire d'après mes connaissances pour les contrats conclus en ligne avec des particuliers depuis juin 2026.
- Que les poseurs font aujourd'hui ces dossiers eux-mêmes et que cela leur coûte du temps. C'est l'hypothèse centrale : la page de test est là pour ça.
- Les seuils gratuits de Resend et de PostHog, la commission Stripe, le prix d'une assurance.

---

## 22. Laissé à celui qui construit

Organisation des dossiers, noms de fichiers, composants d'interface, outils de développement, détail des schémas de données, animations, messages d'erreur (en français simple), tant que les règles de `CLAUDE.md` sont respectées.

---

## Sources

Service-public.gouv.fr : [déclaration préalable](https://www.service-public.gouv.fr/particuliers/vosdroits/F17578), [pergola et carport](https://www.service-public.gouv.fr/particuliers/vosdroits/F36773), [abri de jardin](https://www.service-public.gouv.fr/particuliers/vosdroits/F662), [climatisation et pompe à chaleur](https://www.service-public.gouv.fr/particuliers/vosdroits/F36778), [formulaire 16702](https://www.service-public.gouv.fr/particuliers/vosdroits/R2028). Notice officielle 51434. Code de l'urbanisme, articles R.421-2 à R.421-17, R.431-10, R.431-36. Géoplateforme de l'IGN et API Carto. Semrush, base France, décembre 2026. npm, 22 décembre 2026.
