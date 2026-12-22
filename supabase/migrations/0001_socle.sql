-- Base de Préalable. Une organisation ne voit que ses lignes : la protection est portée par chaque table.
-- Vérifié par tests/isolation.test.ts. Rien n'est encore installé sur un vrai serveur.
create schema if not exists prive;
revoke all on schema prive from public;
grant usage on schema prive to authenticated;

create table organisations (
  id uuid primary key default gen_random_uuid(),
  profil text not null check (profil in ('poseur', 'particulier')),
  nom text not null check (char_length(nom) between 1 and 120),
  siret text check (siret ~ '^\d{14}$'),
  logo text,
  -- Écrits par le serveur seulement, d'après les avis de paiement.
  client_stripe text unique,
  abonne boolean not null default false,
  cree_le timestamptz not null default now()
);
create table membres (
  organisation_id uuid not null references organisations on delete cascade,
  utilisateur_id uuid not null references auth.users on delete cascade,
  primary key (organisation_id, utilisateur_id)
);
create index on membres (utilisateur_id);

-- Hors du schéma public, donc jamais appelable de l'extérieur. Évite une règle qui se lirait elle-même.
create function prive.mes_organisations() returns setof uuid language sql stable security definer set search_path = '' as
  $$ select organisation_id from public.membres where utilisateur_id = (select auth.uid()) $$;
revoke all on function prive.mes_organisations() from public;
grant execute on function prive.mes_organisations() to authenticated;

create table dossiers (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations on delete cascade,
  type text not null check (type in ('pergola', 'carport', 'abri', 'clim', 'pac')),
  -- Le statut après dépôt se déduit des événements.
  avancement text not null default 'brouillon' check (avancement in ('brouillon', 'a_signer', 'pret')),
  saisie jsonb not null default '{}',
  version int not null default 1 check (version > 0),
  numero text check (char_length(numero) <= 40),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (id, organisation_id)
);
create index on dossiers (organisation_id, modifie_le desc);

-- Chaque ligne liée porte son organisation, et la base refuse de l'accrocher au dossier d'une autre.
create table declarants (
  dossier_id uuid primary key, organisation_id uuid not null,
  identite jsonb not null,
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
create table photos (
  id uuid primary key default gen_random_uuid(), dossier_id uuid not null, organisation_id uuid not null,
  role text not null check (role in ('emplacement', 'maison', 'rue')),
  fichier text not null unique, position jsonb, direction int check (direction between 0 and 360),
  unique (dossier_id, role),
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
create table rendus (
  id uuid primary key default gen_random_uuid(), dossier_id uuid not null, organisation_id uuid not null,
  fichier text not null unique, modele text, cout_microdollars int not null default 0 check (cout_microdollars >= 0), valide_le timestamptz,
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
create table documents (
  id uuid primary key default gen_random_uuid(), dossier_id uuid not null, organisation_id uuid not null,
  version int not null check (version > 0), fichier text not null unique, empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  filigrane boolean not null, cree_le timestamptz not null default now(),
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
create table signatures (
  id uuid primary key default gen_random_uuid(), dossier_id uuid not null, organisation_id uuid not null,
  version int not null default 1, trace jsonb not null, signe_le timestamptz not null, empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  unique (dossier_id, version),
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
create table evenements (
  id uuid primary key default gen_random_uuid(), dossier_id uuid not null, organisation_id uuid not null,
  quoi text not null check (quoi in ('depot', 'piece', 'complement', 'accord', 'refus', 'abandon')), le date not null,
  cree_le timestamptz not null default now(),
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete cascade
);
-- Un dossier en plus, payé à part. Une référence de paiement ne sert qu'une fois.
create table achats (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references organisations on delete cascade,
  reference text not null unique, cree_le timestamptz not null default now()
);
-- Survit à l'effacement du dossier : sinon, effacer remettrait le compteur à zéro.
create table decomptes (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references organisations on delete cascade,
  dossier_id uuid unique, mois date not null check (extract(day from mois) = 1), achat_id uuid unique references achats,
  cree_le timestamptz not null default now(),
  foreign key (dossier_id, organisation_id) references dossiers (id, organisation_id) on delete set null (dossier_id)
);
create index on decomptes (organisation_id, mois);
create table cache_geo (cle text primary key, reponse jsonb not null, expire_le timestamptz not null);
create index on photos (organisation_id); create index on rendus (organisation_id); create index on rendus (dossier_id);
create index on documents (organisation_id); create index on documents (dossier_id); create index on signatures (organisation_id);
create index on evenements (organisation_id); create index on evenements (dossier_id); create index on declarants (organisation_id); create index on achats (organisation_id);

-- Tout fermer, puis n'ouvrir que le nécessaire.
do $$ declare t text; begin
  foreach t in array array['organisations','membres','dossiers','declarants','photos','rendus','documents','signatures','evenements','achats','decomptes','cache_geo'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  -- Lire ses lignes.
  foreach t in array array['dossiers','declarants','photos','rendus','documents','signatures','evenements','achats','decomptes'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "lire chez soi" on public.%I for select to authenticated using (organisation_id in (select prive.mes_organisations()))', t);
  end loop;
  -- Écrire ses lignes.
  foreach t in array array['dossiers','declarants','photos','evenements'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "ajouter chez soi" on public.%I for insert to authenticated with check (organisation_id in (select prive.mes_organisations()))', t);
    execute format('create policy "modifier chez soi" on public.%I for update to authenticated using (organisation_id in (select prive.mes_organisations())) with check (organisation_id in (select prive.mes_organisations()))', t);
    execute format('create policy "supprimer chez soi" on public.%I for delete to authenticated using (organisation_id in (select prive.mes_organisations()))', t);
  end loop;
end $$;
-- Une signature s'ajoute, puis ne se retouche plus. Elle part avec son dossier.
grant insert on signatures to authenticated;
create policy "signer chez soi" on signatures for insert to authenticated with check (organisation_id in (select prive.mes_organisations()));
grant select on organisations, membres to authenticated;
grant update (nom, siret, logo) on organisations to authenticated;
create policy "lire la sienne" on organisations for select to authenticated using (id in (select prive.mes_organisations()));
create policy "modifier la sienne" on organisations for update to authenticated using (id in (select prive.mes_organisations())) with check (id in (select prive.mes_organisations()));
create policy "lire son appartenance" on membres for select to authenticated using (utilisateur_id = (select auth.uid()));

create function creer_organisation(profil text, nom text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); o uuid;
begin
  if u is null then raise exception 'Connexion nécessaire'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  if exists (select 1 from public.membres where utilisateur_id = u) then raise exception 'Vous avez déjà une organisation'; end if;
  insert into public.organisations (profil, nom) values (creer_organisation.profil, creer_organisation.nom) returning id into o;
  insert into public.membres values (o, u); return o;
end $$;

-- Appelée par le serveur, au moment de produire un PDF sans filigrane.
-- 'deja_compte' : correction gratuite. 'compte' : dans les 10 du mois. 'achete' : un achat est utilisé. 'a_acheter' : refuser le PDF.
create function compter_dossier(dossier uuid) returns text language plpgsql security definer set search_path = '' as $$
declare o public.organisations; m date := date_trunc('month', now() at time zone 'Europe/Paris')::date; a uuid;
begin
  -- Le verrou met en file les demandes d'une même organisation.
  select g.* into o from public.organisations g join public.dossiers x on x.organisation_id = g.id where x.id = dossier for update of g;
  if not found then raise exception 'Dossier inconnu'; end if;
  if exists (select 1 from public.decomptes where dossier_id = dossier) then return 'deja_compte'; end if;
  if o.abonne and (select count(*) from public.decomptes where organisation_id = o.id and mois = m and achat_id is null) < 10 then
    insert into public.decomptes (organisation_id, dossier_id, mois) values (o.id, dossier, m); return 'compte';
  end if;
  select id into a from public.achats x where x.organisation_id = o.id and not exists (select 1 from public.decomptes where achat_id = x.id) order by x.cree_le limit 1;
  if a is null then return 'a_acheter'; end if;
  insert into public.decomptes (organisation_id, dossier_id, mois, achat_id) values (o.id, dossier, m, a); return 'achete';
end $$;
revoke all on function creer_organisation(text, text), compter_dossier(uuid) from public, anon, authenticated;
grant execute on function creer_organisation(text, text) to authenticated;
grant execute on function compter_dossier(uuid) to service_role;
