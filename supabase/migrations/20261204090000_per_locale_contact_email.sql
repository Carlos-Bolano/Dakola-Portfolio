-- The public contact email is written per language (the studio's Settings
-- shows "Contact email shown · EN / ES"). It moves from the singleton
-- `settings` row to `settings_translations`; visitors see the address written
-- for their language, falling back to the other one.

alter table public.settings_translations
  add column contact_email text not null default ''
  check (char_length(contact_email) <= 320);

-- Keep whatever address was already published, in both languages.
update public.settings_translations
set contact_email = coalesce(
  (select s.contact_email from public.settings s where s.id),
  ''
);

alter table public.settings drop column contact_email;
