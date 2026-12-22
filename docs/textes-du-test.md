# Textes du test : poseurs et particuliers

Brouillons du 22 décembre 2026. **Rien n'est envoyé ni acheté.** À utiliser une fois la page en ligne sur prealable.fr. Remplacer ce qui est entre crochets.

## 1. Poseurs : l'e-mail

**À qui.** 100 poseurs de pergolas, de clims et d'abris, à leur adresse générale (`contact@…`, `info@…`), tirée de l'annuaire public des entreprises RGE (ADEME, licence ouverte). La CNIL ne demande ni accord préalable ni droit d'opposition pour ces adresses. On laisse quand même un moyen de dire non. Pas d'adresse du type `prenom.nom@…` : les règles y sont plus strictes.

**Comment.** Un par un, depuis votre adresse, 20 par jour au plus. Pas de pièce jointe, pas d'image, pas de suivi d'ouverture. **Pas avec Brevo** : il interdit les listes collectées sur internet et demande la preuve de l'accord de chaque contact ([règles de Brevo](https://www.brevo.com/fr/legal/antispampolicy)). Brevo pourra servir pour l'e-mail d'ouverture, aux inscrits de la page.

**Objet, au choix**
- Vos dossiers de mairie pour les pergolas
- Qui fait vos déclarations de travaux ?

**Message**

> Bonjour,
>
> Vous posez des pergolas à [ville]. Qui prépare le dossier de mairie : vous, votre client, ou quelqu'un d'autre ?
>
> Je construis Préalable, un outil sur téléphone pour le faire pendant le rendez-vous. Vous donnez l'adresse, les cotes et trois photos. Il remplit le Cerfa, dessine les plans et place l'ouvrage sur la photo. Le client signe, il reste à déposer.
>
> L'ouverture est prévue en mars 2027. Avant de finir, je veux savoir si cela vous servirait vraiment. La page montre le principe et le prix :
>
> https://prealable.fr/?utm_source=email&utm_campaign=poseurs#poseur
>
> Si cela ne vous sert à rien, dites-moi pourquoi en une ligne : cela m'aide autant.
>
> [Prénom Nom]
> Préalable, service privé, [téléphone]
>
> J'ai trouvé votre adresse dans l'annuaire public des entreprises RGE. Répondez « non » et je ne vous écrirai plus.

**Selon le métier**, l'objet et la première phrase changent :
- Stores et vérandas : « Si vous posez aussi des pergolas à [ville], qui prépare le dossier de mairie ? »
- Clim : « Vous posez des clims à [ville]. Qui prépare le dossier de mairie pour l'unité extérieure ? »
- Abri : « Vous posez des abris de jardin à [ville]. Qui prépare le dossier de mairie ? »

**La plaquette PDF** (une feuille recto verso) : pas dans le premier message, où une pièce jointe augmente le risque de finir en indésirables. Pour ceux qui répondent. Se fabrique avec `node scripts/plaquette.mjs sortie.pdf adresse-de-contact`. Message qui l'accompagne :

> Bonjour,
>
> Merci pour votre réponse. Voici Préalable en deux pages : le principe, un exemple fictif et le prix. Quelle est la dernière déclaration qui vous a fait perdre du temps ?

**Répartition des 100 envois** : 55 stores, pergolas et vérandas, 35 clims, 10 abris. La liste est gardée hors du dépôt.

**Relance, une seule, une semaine après, sauf réponse**

> Bonjour,
>
> Je reviens vers vous une seule fois au sujet des dossiers de mairie. Une question suffit : combien en faites-vous par mois, et combien de temps vous prend chacun ?
>
> La page est ici si vous voulez voir : https://prealable.fr/?utm_source=email&utm_campaign=relance#poseur
>
> [Prénom Nom], Préalable
>
> Répondez « non » et je ne vous écrirai plus.

## 2. Poseurs : message direct

> Bonjour, vous posez des pergolas à [ville] ? Je construis un outil sur téléphone qui prépare le dossier de mairie pendant le rendez-vous : Cerfa, plans, image. Qui s'en occupe chez vous aujourd'hui ? Si le sujet vous parle : https://prealable.fr/?utm_source=message&utm_campaign=poseurs#poseur

## 3. Poseurs : groupes du métier

Demander d'abord à l'administrateur si ce type de message est accepté.

> Question aux poseurs de pergolas, de clims et d'abris : qui fait le dossier de mairie chez vous, et combien de temps cela prend ?
>
> Je construis un outil qui le prépare sur téléphone, chez le client. Il ouvre en mars 2027. Je cherche des avis francs, y compris « ça ne sert à rien ».
>
> La page, avec le prix : https://prealable.fr/?utm_source=groupe&utm_campaign=poseurs#poseur

## 4. Réponses prêtes

- **« Combien ça coûte ? »** 79 € HT par mois, 10 dossiers compris, puis 9 € HT le dossier en plus. Sans engagement. Rien à payer avant l'ouverture.
- **« Je peux l'essayer ? »** Pas encore. L'ouverture est prévue en mars 2027. Laissez votre e-mail sur la page, vous recevrez un seul message ce jour-là.
- **« La mairie va accepter ? »** Personne ne peut le promettre : c'est la mairie qui décide. L'outil sert à lui remettre un dossier complet et lisible.
- **« Mon client s'en occupe. »** Est-ce que des chantiers prennent du retard à cause de cela ?
- **« Non. »** C'est noté, je ne vous écrirai plus. Bonne journée. *(Puis noter l'adresse dans la liste « ne plus écrire ».)*

La liste des poseurs contient des données personnelles : la garder hors de ce dépôt, qui est public.

## 5. Particuliers : annonce Google

**Mise en attente le 22 décembre 2026** : on commence par les poseurs seulement.

**À vérifier avant de payer.** Google encadre les annonces sur les documents et services publics. Je n'ai pas pu établir si l'aide à une déclaration de travaux est concernée. Lire la [liste de Google](https://support.google.com/adspolicy/answer/13156083?hl=fr). Si l'annonce est refusée, demander l'exclusion par leur formulaire, sans chercher à contourner. Tant qu'elle n'est pas acceptée, rien n'est dépensé.

**Page visée** : `https://prealable.fr/?utm_source=google&utm_campaign=particuliers#particulier`

**Titres** (30 caractères au plus)
- Dossier de mairie pour pergola
- Déclaration préalable, plans
- Cerfa et plans de vos travaux
- Pergola : le dossier complet
- Abri de jardin : le dossier
- Clim : le dossier de mairie
- Plan de masse à vos cotes
- 59 € TTC le dossier
- Voir le dossier avant de payer
- Ouverture en mars 2027
- Service privé, sans abonnement

**Descriptions** (90 caractères au plus)
- Une adresse, vos cotes, trois photos : le Cerfa et les plans de votre projet sont prêts.
- Service privé, sans lien avec l'administration. Ouverture en mars 2027, laissez un e-mail.
- Pergola, abri ou clim. Vous relisez, vous signez, vous déposez. La mairie décide.
- Vous voyez le dossier complet avant de payer 59 € TTC. Sans abonnement.

Épingler « Ouverture en mars 2027 » en deuxième position : personne ne doit cliquer en croyant l'outil déjà ouvert.

**Mots visés** (expression exacte)
- "déclaration préalable pergola"
- "déclaration préalable abri de jardin"
- "déclaration préalable climatisation"
- "déclaration préalable carport"
- "dossier mairie pergola"
- "plan de masse pergola"
- "plan de masse abri de jardin"

**Mots exclus** : permis de construire, piscine, clôture, panneau solaire, véranda, emploi, formation, prix pose, acheter, service-public, suivi de dossier.

**Réglages** : réseau de recherche seul (ni partenaires, ni Display), France métropolitaine, français, « maximiser les clics » avec 1 € par clic au plus, 8 € par jour pendant 10 jours, **date de fin obligatoire**. Refuser les recommandations automatiques. Arrêter à la main à 80 €.

## 6. Calendrier proposé

| Quand | Quoi |
|---|---|
| Avant le 4 janvier | Page en ligne, une inscription d'essai vérifiée puis effacée |
| 4 au 8 janvier | 100 e-mails, 20 par jour. |
| 11 au 16 janvier | Relances, puis lecture des résultats |
| 17 janvier | Décision, avec les seuils de la partie 4 du cahier |

Si la page sort après le 4 janvier, décaler la décision d'autant.

Résultats par origine, dans Supabase :

```sql
select source->>'utm_source' as origine, profil, prix, count(*) from public.inscriptions_uniques group by 1, 2, 3 order by 4 desc;
```

Sources : CNIL, [prospection par courrier électronique](https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique) et [règles d'or](https://www.cnil.fr/fr/les-regles-dor-de-la-prospection-par-courrier-electronique-0). Contenu relevé par une recherche le 22 décembre 2026, pages non ouvertes.
