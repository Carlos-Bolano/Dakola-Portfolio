-- Medium, tools and category are written in the artist's voice and differ per
-- language, so they move from artworks to artwork_translations. Existing
-- values become the English text; dimensions and year stay shared.

alter table public.artwork_translations
  add column category text not null default '',
  add column medium text not null default '',
  add column tools text not null default '';

update public.artwork_translations t
set category = coalesce(a.category, ''),
    medium = coalesce(a.medium, ''),
    tools = coalesce(a.tools, '')
from public.artworks a
where a.id = t.artwork_id and t.locale = 'en';

alter table public.artworks
  drop column category,
  drop column medium,
  drop column tools;
