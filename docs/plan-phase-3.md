# Plan de la phase 3 : comptes, paiement, suivi

À valider avant d'écrire du code. Périmètre : partie 17 du cahier des charges.

**À la fin** : un poseur se connecte, retrouve tous ses dossiers, paie, et suit la réponse de la mairie. Un particulier paie son dossier sans créer de compte.

## Deux exceptions au cahier

1. La partie 4 fait attendre la décision du 17 janvier.
2. La phase 2 n'est pas finie : l'image du projet attend 20 photos, l'IA attend un accord, et les cinq dossiers réels ne sont pas déposés. `CLAUDE.md` demande une phase à la fois.

**Ma proposition** : faire seulement le lot A, qui servira quelle que soit l'offre retenue. Le lot B, avec les prix et les comptes extérieurs, attend la décision du 17 janvier.

**Le risque** : si la page de test montre que personne n'en veut, le lot A est perdu. La mettre en ligne reste la chose la plus utile à faire.

## Pas dans cette phase

Écran d'administration, invitation de collègues, facturation électronique, pages publiques, vrais paiements, e-mails à de vraies personnes.

## Les étapes

### Lot A. Sans compte extérieur, sans dépense

| # | Étape | Terminé quand |
|---|---|---|
| 1 | **La base de données**, avec une sécurité par ligne sur chaque table. Tests écrits d'abord, sur une base locale | Sur chaque table, l'organisation A ne peut ni lire, ni ajouter, ni modifier, ni supprimer chez B. Une table ajoutée sans protection fait échouer les tests |
| 2 | **Plusieurs dossiers sur l'appareil**, avec une liste : client, projet, statut, prochaine date | Un poseur passe d'un dossier à l'autre sans rien perdre. Le brouillon actuel est repris |
| 3 | **Le suivi après dépôt** : date et numéro de dossier, statuts, pièce demandée, accord, refus | Le statut ne change que sur une action de l'utilisateur. L'application n'annonce jamais un accord d'elle-même |
| 4 | **Les échéances** : calcul des dates, chacune avec sa source et sa date de vérification | Fins de mois, années bissextiles et changements d'heure testés. Rappel prévu trois jours avant et le jour même |
| 5 | **Le décompte des dossiers** : un dossier compte à son premier PDF final, ses corrections sont gratuites | Deux demandes au même instant ne comptent qu'une fois. Le onzième dossier du mois propose l'achat à 9 € HT |

### Lot B. Avec les comptes extérieurs, après le 17 janvier

| # | Étape | Terminé quand |
|---|---|---|
| 6 | **Connexion** par code reçu par e-mail, envoi des dossiers et des photos, reprise après une coupure de réseau | Un dossier commencé au téléphone se retrouve sur l'ordinateur. Les tests d'isolation passent aussi sur la vraie base et sur les fichiers |
| 7 | **PDF final fabriqué par le serveur**, livré par un lien de 10 minutes | Sans paiement, le serveur refuse le PDF final |
| 8 | **Paiement en mode test** : abonnement, dossier en plus, dossier à l'unité, résiliation | Un paiement de test débloque le PDF. Un même avis de paiement reçu deux fois ne compte qu'une fois |
| 9 | **Rappels par e-mail**, envoyés à une adresse de test seulement | Un rappel part à la bonne date, une seule fois |
| 10 | **Suppression des données** : à la demande, et automatique selon les durées du cahier | Il ne reste rien, ni dans la base ni dans les fichiers. Rien n'est activé sans votre accord |

## Mes choix, à confirmer

1. **Le PDF final passe sur le serveur au lot B.** Aujourd'hui, il est fabriqué sur le téléphone, et on pourrait l'obtenir sans payer. L'aperçu reste sur l'appareil. Conséquence : l'identité du client et les photos quittent le téléphone. Les écrans qui disent le contraire seront corrigés au même moment.
2. **L'aperçu ne sera pas inviolable.** Une personne très à l'aise en informatique pourrait en tirer les plans sans filigrane. Je propose de l'accepter au début.
3. **Un dossier signé ne change plus.** Une correction crée une nouvelle version, à relire et à signer.
4. **Le silence de la mairie.** Après la date limite, l'écran dit « Délai passé, vérifiez auprès de la mairie », jamais « accordé ». Le délai peut être prolongé.
5. **Au lot A, tout reste encore sur l'appareil.** La base est prête et testée, mais rien n'y est branché.

## Risques

- **La base locale n'est pas exactement celle de Supabase.** Les tests d'isolation seront rejoués sur la vraie base au lot B.
- **Téléphone perdu** : jusqu'au lot B, les dossiers non exportés sont perdus avec lui. L'écran le dira.
- **Prix hors taxes ou toutes taxes** : dépend de votre régime de TVA, à régler avant l'ouverture.

## Ce que j'attendrai de vous

| Quoi | Pour | Bloque |
|---|---|---|
| Votre accord sur ce plan et sur les deux exceptions | maintenant | lot A |
| Page de test en ligne : éditeur, contact, hébergeur | maintenant | la décision du 17 janvier |
| Comptes Supabase, Stripe (mode test) et Resend, clés par formulaire sécurisé | lot B | étapes 6 à 9 |
| Accord pour Supabase payant, 25 $ par mois | avant le premier dossier réel sur le serveur | rien pendant les tests |
| Accord sur la suppression automatique : 30 jours pour un brouillon, 24 mois pour un dossier | étape 10 | son activation |
