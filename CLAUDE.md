# Avant-Pose

Application web mobile qui fabrique un dossier de déclaration préalable de travaux (Cerfa, plans, image, notice) à partir d'une adresse, de cotes et de trois photos. Pour les poseurs, puis les particuliers.

Le cahier des charges fait foi : `docs/cahier-des-charges.md`. Lis-le avant de proposer quoi que ce soit. S'il est faux ou incomplet, dis-le et propose la correction, ne la contourne pas dans le code.

## Façon de travailler

- Une phase à la fois (partie 17). Ne prends pas d'avance sur la suivante.
- Avant de coder une phase : un plan court, validé par moi.
- Les tests d'abord pour les règles d'urbanisme, la géométrie et les plans.
- « C'est fini » veut dire : tests passés, PDF généré, ouvert et regardé page par page. Montre-moi les images.
- Explique-moi les choses simplement, en français, sans jargon.

## Demande-moi avant

- toute dépense, tout achat, tout passage à une offre payante ;
- toute mise en ligne visible du public ;
- tout e-mail à une vraie personne ;
- toute suppression de données ou migration qui en supprime ;
- tout changement de prix, de promesse commerciale ou de règle d'urbanisme.

## Règles qui ne bougent pas

**Exactitude**
1. Les seuils d'urbanisme vivent dans un seul fichier de données. Chaque règle a une source et une date de vérification.
2. Cotes en centimètres entiers. Géométrie en Lambert-93 (EPSG:2154), jamais en degrés.
3. Un service en panne ne veut jamais dire « rien à signaler ». On demande un contrôle manuel.
4. Une cote affichée sur un plan a été saisie ou confirmée par une personne. Sinon « ≈ », et le PDF final est bloqué.
5. On ne remplit jamais une case du Cerfa au hasard. Inconnu : vide, et listé dans « à compléter ».

**Dessins et image**

6. Un plan est un SVG en millimètres de papier, le même à l'écran et dans le PDF (`@cantoo/pdf-lib`, `drawSvg`). Pas de `<pattern>` : il fait planter la bibliothèque. Hachures tracées ligne par ligne.
7. Noir pour l'existant, rouge pour le projet.
8. La taille et la position de l'ouvrage sur la photo viennent de la géométrie. L'IA ne touche que la lumière et les matières, dans une zone. En dehors, on recolle la photo d'origine.
9. Pas d'image dans le dossier sans validation de l'utilisateur ni sans sa mention : « Simulation, image modifiée par IA » si l'IA est passée, « Simulation, ouvrage dessiné sur la photo » sinon.

**Sécurité**

10. Sécurité par ligne sur toutes les tables, avec un test qui prouve l'isolation entre organisations.
11. Fichiers privés, liens temporaires. Photos envoyées directement au stockage, sans passer par une fonction (limite de 4,5 Mo).
12. Clés secrètes côté serveur, dans les variables d'environnement. `.env.local` n'est jamais versionné.
13. Aucune donnée personnelle dans les journaux, la mesure d'audience ou les données de test. Terrains fictifs ou bâtiments publics dans les tests.

**Textes**

14. Interface en français, vouvoiement, phrases courtes.
15. Jamais « garanti », « officiel », « agréé » ni « accepté à coup sûr ». Nous sommes un service privé, la mairie décide.
16. Pas de faux avis, de faux chiffres ni de faux clients. Un exemple fictif est signalé comme tel.

## Repères

- Page de test : `landing/`, sans étape de construction. Réglages dans `config.js`, table dans `supabase.sql`. Ses couleurs et ses polices servent de base à l'application : blanc, noir, jaune `#ffd208`, rouge `#d3101d` réservé au projet, Sofia Sans et Sofia Sans Extra Condensed.
- Mots du métier dans le code : `dossier`, `parcelle`, `piece`, `declarant`, `cote`, `emprise`. Sans accents.
- Cible : téléphone d'abord, 360 px de large, une main, plein soleil. Boutons de 48 px.
