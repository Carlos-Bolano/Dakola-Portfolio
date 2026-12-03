-- Local seed reproducing the prototype content (Site + Studio design files).
-- Generated once from the design data; image paths stay empty (placeholders).
-- Local test auth users (artist + visitor) are seeded at the end: see docs/local-artist-user.md.

insert into public.collections (id, display_order, room, published) values
  ('c0000000-0000-4000-8000-000000000001', 1, 'mustard', true),
  ('c0000000-0000-4000-8000-000000000002', 2, 'petrol', true),
  ('c0000000-0000-4000-8000-000000000003', 3, 'burnt-orange', true),
  ('c0000000-0000-4000-8000-000000000004', 4, 'dusty-sky', true),
  ('c0000000-0000-4000-8000-000000000005', 5, 'plum', true);

insert into public.collection_translations (collection_id, locale, name, slug, description) values
  ('c0000000-0000-4000-8000-000000000001', 'en', 'Creatures with Hats', 'creatures-with-hats', 'Everyone here dressed up. Nobody will say what for.'),
  ('c0000000-0000-4000-8000-000000000001', 'es', 'Criaturas con sombrero', 'criaturas-con-sombrero', 'Aquí todos se arreglaron. Nadie dice para qué.'),
  ('c0000000-0000-4000-8000-000000000002', 'en', 'Misty Forest', 'misty-forest', 'Ferns, fog, and the ones who only come out when it is quiet.'),
  ('c0000000-0000-4000-8000-000000000002', 'es', 'Bosque de niebla', 'bosque-de-niebla', 'Helechos, niebla y los que solo salen cuando hay silencio.'),
  ('c0000000-0000-4000-8000-000000000003', 'en', 'October Things', 'october-things', 'Pumpkins, small witches, and the 22nd in particular.'),
  ('c0000000-0000-4000-8000-000000000003', 'es', 'Cosas de octubre', 'cosas-de-octubre', 'Calabazas, brujas pequeñas y el día 22 en particular.'),
  ('c0000000-0000-4000-8000-000000000004', 'en', 'Small People', 'small-people', 'Long limbs, small faces, somewhere else to be.'),
  ('c0000000-0000-4000-8000-000000000004', 'es', 'Gente pequeña', 'gente-pequena', 'Piernas largas, caras pequeñas y otro lugar a donde ir.'),
  ('c0000000-0000-4000-8000-000000000005', 'en', 'Night Lights', 'night-lights', 'Fireflies and whoever is still awake to count them.'),
  ('c0000000-0000-4000-8000-000000000005', 'es', 'Luces de noche', 'luces-de-noche', 'Luciérnagas y quien siga despierto para contarlas.');

insert into public.artworks (id, plate_no, year, room, ratio, collection_id, dimensions, status, show_process, show_inspiration, show_artist_note, downloads_enabled, sort, published_at) values
  ('a0000000-0000-4000-8000-000000000014', 14, 2025, 'mustard', '3/4', 'c0000000-0000-4000-8000-000000000001', '21 × 29.7 cm', 'published', true, true, true, true, 1, now() - interval '91 days'),
  ('a0000000-0000-4000-8000-000000000015', 15, 2025, 'burnt-orange', '1/1', 'c0000000-0000-4000-8000-000000000003', '21 × 29.7 cm', 'published', true, true, false, true, 2, now() - interval '84 days'),
  ('a0000000-0000-4000-8000-000000000016', 16, 2024, 'dusty-sky', '4/3', 'c0000000-0000-4000-8000-000000000001', '21 × 29.7 cm', 'published', true, true, false, true, 3, now() - interval '77 days'),
  ('a0000000-0000-4000-8000-000000000017', 17, 2025, 'petrol', '2/3', 'c0000000-0000-4000-8000-000000000004', '21 × 29.7 cm', 'published', true, true, false, true, 4, now() - interval '70 days'),
  ('a0000000-0000-4000-8000-000000000018', 18, 2024, 'plum', '3/4', 'c0000000-0000-4000-8000-000000000003', '21 × 29.7 cm', 'published', true, true, false, true, 5, now() - interval '63 days'),
  ('a0000000-0000-4000-8000-000000000019', 19, 2025, 'sage', '4/3', 'c0000000-0000-4000-8000-000000000002', '21 × 29.7 cm', 'published', true, true, false, true, 6, now() - interval '56 days'),
  ('a0000000-0000-4000-8000-000000000020', 20, 2024, 'petrol', '3/4', 'c0000000-0000-4000-8000-000000000005', '21 × 29.7 cm', 'published', true, true, false, true, 7, now() - interval '49 days'),
  ('a0000000-0000-4000-8000-000000000021', 21, 2025, 'mustard', '1/1', 'c0000000-0000-4000-8000-000000000004', '21 × 29.7 cm', 'published', true, true, false, true, 8, now() - interval '42 days'),
  ('a0000000-0000-4000-8000-000000000022', 22, 2023, 'burnt-orange', '2/3', 'c0000000-0000-4000-8000-000000000003', '21 × 29.7 cm', 'published', true, true, false, true, 9, now() - interval '35 days'),
  ('a0000000-0000-4000-8000-000000000023', 23, 2024, 'deep-moss', '3/4', 'c0000000-0000-4000-8000-000000000002', '21 × 29.7 cm', 'published', true, true, false, true, 10, now() - interval '28 days'),
  ('a0000000-0000-4000-8000-000000000024', 24, 2025, 'plum', '4/3', 'c0000000-0000-4000-8000-000000000005', '21 × 29.7 cm', 'published', true, true, false, true, 11, now() - interval '21 days'),
  ('a0000000-0000-4000-8000-000000000025', 25, 2023, 'dusty-sky', '3/4', 'c0000000-0000-4000-8000-000000000004', '21 × 29.7 cm', 'published', true, true, false, true, 12, now() - interval '14 days'),
  ('a0000000-0000-4000-8000-000000000026', 26, 2026, 'deep-moss', '2/3', 'c0000000-0000-4000-8000-000000000003', '21 × 29.7 cm', 'draft', true, true, false, false, 13, null);

insert into public.artwork_translations (artwork_id, locale, title, slug, description, story, inspiration, artist_note, alt, category, medium, tools) values
  ('a0000000-0000-4000-8000-000000000014', 'en', 'The Frog Who Dressed Up', 'the-frog-who-dressed-up', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', 'A bow tie in a shop window that nobody was buying.
Three days of rain and one very loud pond.
The feeling of arriving early to a party.', 'I repainted the hat four times. It kept looking too sure of itself.', 'A frog wearing a party hat and bow tie on a flat mustard background.', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000014', 'es', 'La rana que se arregló', 'la-rana-que-se-arreglo', '', '', '', '', '', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000015', 'en', 'Ghost in Overalls', 'ghost-in-overalls', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Ghost in Overalls', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000015', 'es', 'Fantasma en overol', 'fantasma-en-overol', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): Fantasma en overol', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000016', 'en', 'Turtle with Goggles', 'turtle-with-goggles', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Turtle with Goggles', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000016', 'es', 'Tortuga con gafas', 'tortuga-con-gafas', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): Tortuga con gafas', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000017', 'en', 'The Diver and the Fish Hood', 'the-diver-and-the-fish-hood', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: The Diver and the Fish Hood', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000017', 'es', 'El buzo y su capucha de pez', 'el-buzo-y-su-capucha-de-pez', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): El buzo y su capucha de pez', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000018', 'en', 'October 22', 'october-22', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: October 22', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000018', 'es', '22 de octubre', '22-de-octubre', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): 22 de octubre', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000019', 'en', 'The Garden', 'the-garden', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: The Garden', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000019', 'es', 'El jardín', 'el-jardin', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): El jardín', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000020', 'en', 'Firefly Hour', 'firefly-hour', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Firefly Hour', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000020', 'es', 'La hora de las luciérnagas', 'la-hora-de-las-luciernagas', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): La hora de las luciérnagas', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000021', 'en', 'Lemon Thief', 'lemon-thief', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Lemon Thief', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000021', 'es', 'Ladrón de limones', 'ladron-de-limones', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): Ladrón de limones', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000022', 'en', 'Small Witch, Big Hat', 'small-witch-big-hat', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Small Witch, Big Hat', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000022', 'es', 'Bruja pequeña, sombrero grande', 'bruja-pequena-sombrero-grande', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): Bruja pequeña, sombrero grande', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000023', 'en', 'Fern Keeper', 'fern-keeper', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Fern Keeper', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000023', 'es', 'La guardiana de los helechos', 'la-guardiana-de-los-helechos', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): La guardiana de los helechos', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000024', 'en', 'Pumpkin Nap', 'pumpkin-nap', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Pumpkin Nap', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000024', 'es', 'Siesta de calabaza', 'siesta-de-calabaza', '', '', '', '', '', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000025', 'en', 'Blue Cap Boy', 'blue-cap-boy', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Blue Cap Boy', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000025', 'es', 'El niño de la gorra azul', 'el-nino-de-la-gorra-azul', 'Un pequeño residente, vestido para algo importante.', 'A este lo encontré un martes, en la orilla de una página que pensaba dejar vacía.

No pareció molestarle que lo miraran. Se acomodó el sombrero, miró hacia algún punto justo detrás de mí y se quedó exactamente lo que tardó en secar la pintura.

Todavía no sé a dónde iba. Solo sé que se había vestido para la ocasión.', '', '', 'Ilustración (marcador): El niño de la gorra azul', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno'),
  ('a0000000-0000-4000-8000-000000000026', 'en', 'Untitled (tall witch)', 'untitled-tall-witch', 'A small resident, dressed for something important.', 'I found this one on a Tuesday, at the edge of a page I had meant to leave empty.

It did not seem to mind being watched. It adjusted its hat, looked somewhere just past me, and stayed exactly as long as the paint took to dry.

I still don''t know where it was going. I only know it had dressed for the occasion.', '', '', 'Placeholder illustration: Untitled (tall witch)', 'Character design', 'Gouache and colored pencil on paper', 'Two tired brushes, one good one'),
  ('a0000000-0000-4000-8000-000000000026', 'es', 'Sin título (bruja alta)', 'sin-titulo-bruja-alta', '', '', '', '', '', 'Diseño de personajes', 'Gouache y lápices de color sobre papel', 'Dos pinceles cansados y uno bueno');

-- The Frog (plate 14) is the one fully filled artwork: process steps, detail
-- crops with playful captions, and downloads. Every other artwork stays minimal.
-- Image paths stay empty (placeholders) until the media pipeline fills variants.
insert into public.images (id, artwork_id, kind, sort, width, height) values
  ('b0000000-0000-4000-8000-000000000101', 'a0000000-0000-4000-8000-000000000014', 'process', 0, 900, 1200),
  ('b0000000-0000-4000-8000-000000000102', 'a0000000-0000-4000-8000-000000000014', 'process', 1, 900, 1200),
  ('b0000000-0000-4000-8000-000000000103', 'a0000000-0000-4000-8000-000000000014', 'process', 2, 900, 1200),
  ('b0000000-0000-4000-8000-000000000104', 'a0000000-0000-4000-8000-000000000014', 'process', 3, 900, 1200),
  ('b0000000-0000-4000-8000-000000000201', 'a0000000-0000-4000-8000-000000000014', 'detail', 0, 1000, 1000),
  ('b0000000-0000-4000-8000-000000000202', 'a0000000-0000-4000-8000-000000000014', 'detail', 1, 1200, 900),
  ('b0000000-0000-4000-8000-000000000203', 'a0000000-0000-4000-8000-000000000014', 'detail', 2, 900, 1200);

insert into public.image_translations (image_id, locale, caption, alt) values
  ('b0000000-0000-4000-8000-000000000101', 'en', 'Sketch', 'Pencil sketch of the frog'),
  ('b0000000-0000-4000-8000-000000000101', 'es', 'Boceto', 'Boceto a lápiz de la rana'),
  ('b0000000-0000-4000-8000-000000000102', 'en', 'Color study', 'Color study for the frog'),
  ('b0000000-0000-4000-8000-000000000102', 'es', 'Estudio de color', 'Estudio de color de la rana'),
  ('b0000000-0000-4000-8000-000000000103', 'en', 'Development', 'The frog halfway through painting'),
  ('b0000000-0000-4000-8000-000000000103', 'es', 'Desarrollo', 'La rana a medio pintar'),
  ('b0000000-0000-4000-8000-000000000104', 'en', 'Final', 'The finished frog'),
  ('b0000000-0000-4000-8000-000000000104', 'es', 'Final', 'La rana terminada'),
  ('b0000000-0000-4000-8000-000000000201', 'en', 'The hat, obviously', 'Close-up of the frog''s party hat'),
  ('b0000000-0000-4000-8000-000000000201', 'es', 'El sombrero, obviamente', 'Detalle del sombrero de fiesta de la rana'),
  ('b0000000-0000-4000-8000-000000000202', 'en', 'Blush', 'Close-up of the frog''s blushing cheek'),
  ('b0000000-0000-4000-8000-000000000202', 'es', 'Rubor', 'Detalle de la mejilla sonrojada de la rana'),
  ('b0000000-0000-4000-8000-000000000203', 'en', 'One suspicious leaf', 'Close-up of a leaf in the corner'),
  ('b0000000-0000-4000-8000-000000000203', 'es', 'Una hoja sospechosa', 'Detalle de una hoja en la esquina');

insert into public.downloads (artwork_id, kind, path, enabled) values
  ('a0000000-0000-4000-8000-000000000014', 'phone', 'downloads/the-frog-who-dressed-up-phone.png', true),
  ('a0000000-0000-4000-8000-000000000014', 'desktop', 'downloads/the-frog-who-dressed-up-desktop.png', true),
  ('a0000000-0000-4000-8000-000000000014', 'print', 'downloads/the-frog-who-dressed-up-print.pdf', true);

select setval(pg_get_serial_sequence('public.artworks', 'plate_no'), (select max(plate_no) from public.artworks));

update public.collections c set cover_artwork_id = (
  select a.id from public.artworks a
  where a.collection_id = c.id and a.status = 'published'
  order by a.sort limit 1
);

insert into public.sketches (id, ratio, room, tape, sort, published) values
  ('5e000000-0000-4000-8000-000000000001', '4/3', 'sage', true, 1, true),
  ('5e000000-0000-4000-8000-000000000002', '1/1', 'mustard', false, 2, true),
  ('5e000000-0000-4000-8000-000000000003', '3/4', 'dusty-sky', false, 3, true),
  ('5e000000-0000-4000-8000-000000000004', '4/3', 'deep-moss', true, 4, true),
  ('5e000000-0000-4000-8000-000000000005', '2/3', 'plum', false, 5, true),
  ('5e000000-0000-4000-8000-000000000006', '4/3', 'burnt-orange', false, 6, true),
  ('5e000000-0000-4000-8000-000000000007', '3/4', 'petrol', true, 7, true),
  ('5e000000-0000-4000-8000-000000000008', '4/3', 'sage', false, 8, true),
  ('5e000000-0000-4000-8000-000000000009', '1/1', 'dusty-sky', false, 9, true);

insert into public.sketch_translations (sketch_id, locale, caption, alt) values
  ('5e000000-0000-4000-8000-000000000001', 'en', 'Frog, hat options', 'Sketch placeholder: Frog, hat options'),
  ('5e000000-0000-4000-8000-000000000001', 'es', 'Rana, opciones de sombrero', 'Boceto (marcador): Rana, opciones de sombrero'),
  ('5e000000-0000-4000-8000-000000000002', 'en', 'Color test · mustard vs. plum', 'Sketch placeholder: Color test · mustard vs. plum'),
  ('5e000000-0000-4000-8000-000000000002', 'es', 'Prueba de color · mostaza o ciruela', 'Boceto (marcador): Prueba de color · mostaza o ciruela'),
  ('5e000000-0000-4000-8000-000000000003', 'en', 'Ghost, first try', 'Sketch placeholder: Ghost, first try'),
  ('5e000000-0000-4000-8000-000000000003', 'es', 'Fantasma, primer intento', 'Boceto (marcador): Fantasma, primer intento'),
  ('5e000000-0000-4000-8000-000000000004', 'en', 'Lemons ×12', 'Sketch placeholder: Lemons ×12'),
  ('5e000000-0000-4000-8000-000000000004', 'es', 'Limones ×12', 'Boceto (marcador): Limones ×12'),
  ('5e000000-0000-4000-8000-000000000005', 'en', 'WIP · a very tall witch', 'Sketch placeholder: WIP · a very tall witch'),
  ('5e000000-0000-4000-8000-000000000005', 'es', 'En proceso · una bruja muy alta', 'Boceto (marcador): En proceso · una bruja muy alta'),
  ('5e000000-0000-4000-8000-000000000006', 'en', 'Hands (difficult)', 'Sketch placeholder: Hands (difficult)'),
  ('5e000000-0000-4000-8000-000000000006', 'es', 'Manos (difíciles)', 'Boceto (marcador): Manos (difíciles)'),
  ('5e000000-0000-4000-8000-000000000007', 'en', 'Fern study', 'Sketch placeholder: Fern study'),
  ('5e000000-0000-4000-8000-000000000007', 'es', 'Estudio de helechos', 'Boceto (marcador): Estudio de helechos'),
  ('5e000000-0000-4000-8000-000000000008', 'en', 'Turtle goggles, 3 kinds', 'Sketch placeholder: Turtle goggles, 3 kinds'),
  ('5e000000-0000-4000-8000-000000000008', 'es', 'Gafas de tortuga, 3 tipos', 'Boceto (marcador): Gafas de tortuga, 3 tipos'),
  ('5e000000-0000-4000-8000-000000000009', 'en', 'Doodle from a bus', 'Sketch placeholder: Doodle from a bus'),
  ('5e000000-0000-4000-8000-000000000009', 'es', 'Garabato en un autobús', 'Boceto (marcador): Garabato en un autobús');

insert into public.settings (id, artist_name, email, instagram, default_locale)
values (true, 'DAKOLA', 'hello@dakola.studio', '@DAKOLA__', 'en');

insert into public.settings_translations (locale, tagline, site_title, site_description, intro, about_headline, about_artist, about_approach, about_obsessions, available_for, contact_email) values
  ('en', 'Illustrator & Visual Storyteller', 'DAKOLA — A field guide to small residents', 'Little worlds painted in gouache.', 'I''m Dakola. I paint quiet creatures on flat, stubborn colors — a frog in a bow tie, a ghost in overalls, a turtle who never takes off its goggles. This is where I keep track of them.', 'I keep a notebook of creatures who didn''t ask to be noticed.', 'I''m an illustrator and visual storyteller. I grew up collecting leaves I couldn''t name and I still do roughly the same thing, only now the leaves have faces and somewhere to be.', 'One flat color first, always. Then gouache, slowly, until someone appears. I leave the brush marks in; they''re the weather.', array['Fog that behaves like a character', 'Lemons, still', 'Hats that are slightly too big', 'Fireflies at the edge of the page']::text[], 'Book covers and pages, characters who need a face, a portrait of your odd little someone, and things we haven''t thought of yet.', 'hello@dakola.studio'),
  ('es', 'Ilustradora y narradora visual', 'DAKOLA — Guía de campo de pequeños residentes', 'Pequeños mundos pintados con gouache.', 'Soy Dakola. Pinto criaturas calladas sobre colores planos y tercos: una rana con moño, un fantasma en overol, una tortuga que nunca se quita las gafas. Aquí llevo la cuenta de todas.', 'Llevo un cuaderno de criaturas que no pidieron ser vistas.', 'Soy ilustradora y narradora visual. Crecí juntando hojas que no sabía nombrar y sigo haciendo más o menos lo mismo, solo que ahora las hojas tienen cara y algún lugar a donde ir.', 'Primero un color plano, siempre. Después gouache, despacio, hasta que alguien aparece. Dejo las marcas del pincel: son el clima.', array['La niebla que se porta como personaje', 'Los limones, todavía', 'Sombreros un poco demasiado grandes', 'Luciérnagas en la orilla de la página']::text[], 'Portadas y páginas de libros, personajes que necesitan cara, el retrato de ese alguien raro y querido, y cosas que todavía no se nos ocurren.', 'hola@dakola.studio');

-- Local-only test accounts (never run against production; sign-ups stay disabled).
-- Only bcrypt hashes live here; the plain test passwords are in docs/local-artist-user.md.
-- The artist is the only account with app_metadata.role = 'artist'; the visitor
-- is a signed-in non-artist used for negative tests.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-0000000000a1',
   'authenticated', 'authenticated', 'artist@dakola.test',
   '$2a$10$WWfl5CzcMmMZPYef2s2lIOdW0uDcL4nHY0luQbLV/QAyoMj5Bzkvq', now(),
   '{"provider":"email","providers":["email"],"role":"artist"}'::jsonb, '{}'::jsonb, now(), now(),
   '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-0000000000b2',
   'authenticated', 'authenticated', 'visitor@dakola.test',
   '$2a$10$dMOVTgxA/4i2iNnnwOHgJ.te.GFDXBDbA8Uq7s0NS3QMS.AzXzgYS', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
   '', '', '', '');

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values
  ('d1000000-0000-4000-8000-0000000000a1', 'd0000000-0000-4000-8000-0000000000a1',
   'd0000000-0000-4000-8000-0000000000a1', 'email',
   '{"sub":"d0000000-0000-4000-8000-0000000000a1","email":"artist@dakola.test","email_verified":true}'::jsonb,
   now(), now(), now()),
  ('d1000000-0000-4000-8000-0000000000b2', 'd0000000-0000-4000-8000-0000000000b2',
   'd0000000-0000-4000-8000-0000000000b2', 'email',
   '{"sub":"d0000000-0000-4000-8000-0000000000b2","email":"visitor@dakola.test","email_verified":true}'::jsonb,
   now(), now(), now());
