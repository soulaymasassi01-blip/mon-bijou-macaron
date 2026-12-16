-- Site vitrine : contenu de la page publique (maquette de la propriétaire),
-- modifiable par l'équipe (administrateurs et éditeurs) depuis l'admin.
-- Une valeur vide reprend le contenu par défaut défini dans le code (src/lib/vitrine.ts).

insert into public.site_settings (key, is_public, description, value)
values ('vitrine', true, 'Contenu de la page publique (textes, produits, parfums, boutiques, contact)', '{}'::jsonb)
on conflict (key) do update set is_public = true, description = excluded.description;

drop policy if exists "staff write vitrine" on public.site_settings;
create policy "staff write vitrine" on public.site_settings for insert to authenticated
  with check (key = 'vitrine' and is_public and public.is_staff());

drop policy if exists "staff update vitrine" on public.site_settings;
create policy "staff update vitrine" on public.site_settings for update to authenticated
  using (key = 'vitrine' and public.is_staff())
  with check (key = 'vitrine' and is_public and public.is_staff());
