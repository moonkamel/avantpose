-- Inscriptions de la page de test.
-- À coller dans l'éditeur SQL de Supabase. Les visiteurs peuvent ajouter une ligne, rien d'autre :
-- ni lire, ni modifier, ni supprimer. La lecture se fait depuis le tableau de bord.

create table if not exists public.inscriptions (
  id        uuid primary key default gen_random_uuid(),
  cree_le   timestamptz not null default now(),
  profil    text not null check (profil in ('poseur', 'particulier')),
  email     text not null check (char_length(email) between 6 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  chantier  text check (chantier in ('pergola', 'abri', 'clim', 'solaire', 'menuiserie', 'piscine', 'autre')),
  volume    text check (volume in ('0', '1-3', '4-10', '11+')),
  prix      text check (prix in ('oui', 'a-voir', 'trop-cher')),
  essai     jsonb not null default '{}'::jsonb check (pg_column_size(essai) < 1000),
  source    jsonb not null default '{}'::jsonb check (pg_column_size(source) < 2000)
);

-- Une réponse laissée vide est acceptée, même si la table existait déjà.
alter table public.inscriptions alter column chantier drop not null;

alter table public.inscriptions enable row level security;

revoke all on table public.inscriptions from anon, authenticated;
grant insert (profil, email, chantier, volume, prix, essai, source) on table public.inscriptions to anon;
grant select, delete on table public.inscriptions to service_role;

drop policy if exists "un visiteur peut s'inscrire" on public.inscriptions;
create policy "un visiteur peut s'inscrire" on public.inscriptions
  for insert to anon with check (true);

-- Lecture du test : une personne inscrite deux fois compte une fois, sa dernière réponse fait foi.
create or replace view public.inscriptions_uniques with (security_invoker = true) as
  select distinct on (lower(email)) *
  from public.inscriptions
  order by lower(email), cree_le desc;

revoke all on public.inscriptions_uniques from anon, authenticated;
grant select on public.inscriptions_uniques to service_role;

-- Exemples :
-- select profil, count(*) from public.inscriptions_uniques group by 1;
-- select chantier, volume, prix, count(*) from public.inscriptions_uniques where profil = 'poseur' group by 1, 2, 3 order by 4 desc;
