-- Seed del menú cíclico (RF04): para CADA régimen, 10 listas de ALMUERZO y 10 de CENA.
-- Cada lista es un día del ciclo; los platos y alimentos se repiten entre listas y regímenes.
--
-- Criterios por régimen:
--   GENERAL             principal + entrada/guarnición + postre, sin restricciones.
--   LIQUIDO             siempre sopa/caldo + gelatina de postre (almuerzo y cena).
--   BLANDO              cocciones simples (hervido, vapor, horno), verduras cocidas, sin frituras ni crudos.
--   BLANDO_CON_POLLO    igual que blando, con pollo como proteína en todas las comidas.
--   BLANDO_MASTICATORIO texturas que no requieren masticar: purés, desmenuzados, budines, cremas.
--   HIPOSODICO          preparaciones sin sal agregada y sin quesos.
--   DIABETICO           sin azúcar: postres con edulcorante, gelatina dietética o fruta fresca.
--   CELIACO             sin TACC: sin harina de trigo, pan rallado común ni fideos de trigo.
--   INDIVIDUAL          se copia el menú GENERAL como base; el nutricionista lo adapta por paciente
--                       (las preferencias/alergias y el matching marcan qué reemplazar).
--
-- Correr DESPUÉS de esquema_bd.sql (en una base existente: migracion_regimen_menus.sql y
-- migracion_categoria_plato.sql).
-- Es idempotente: se puede correr más de una vez, y también antes o después de
-- datos_demo_regimen.sql sin duplicar nada (todo usa ON CONFLICT DO NOTHING).
-- Las listas 1 y 2 de almuerzo y la 1 de cena respetan el escenario de demo del matching
-- de datos_demo_regimen.sql (milanesa + ensalada mixta + flan, etc.).

BEGIN;

-- ============================================================
-- 1. Alimentos (catálogo base sobre el que se cargan preferencias/alergias)
-- ============================================================
INSERT INTO alimento (nombre) VALUES
  ('Carne vacuna'), ('Carne picada'), ('Pollo'), ('Pescado'), ('Huevo'),
  ('Leche'), ('Manteca'), ('Queso'), ('Ricota'),
  ('Harina de trigo'), ('Pan rallado'), ('Fideos'), ('Arroz'), ('Lentejas'),
  ('Papa'), ('Batata'), ('Calabaza'), ('Zapallito'), ('Zanahoria'), ('Cebolla'),
  ('Morrón'), ('Tomate'), ('Lechuga'), ('Espinaca'), ('Acelga'), ('Remolacha'),
  ('Arvejas'), ('Choclo'),
  ('Manzana'), ('Banana'), ('Naranja'), ('Pera'), ('Durazno en almíbar'),
  ('Azúcar'), ('Gelatina'), ('Aceite de girasol'),
  -- Para regímenes especiales
  ('Harina de maíz'), ('Edulcorante'), ('Gelatina dietética'),
  ('Pan rallado sin TACC'), ('Fideos de arroz'), ('Premezcla sin TACC')
ON CONFLICT (nombre) DO NOTHING;

-- ============================================================
-- 2. Platos, con su categoría (ENTRADA / PRINCIPAL / POSTRE) que define el orden dentro del menú.
--    Si el plato ya existía (ej: cargado por datos_demo_regimen.sql), se le completa la categoría.
-- ============================================================
INSERT INTO plato (nombre, categoria) VALUES
  -- Principales
  ('Milanesa de carne con puré', 'PRINCIPAL'),
  ('Pollo al horno con calabaza', 'PRINCIPAL'),
  ('Fideos con salsa bolognesa', 'PRINCIPAL'),
  ('Merluza al horno con papas', 'PRINCIPAL'),
  ('Guiso de lentejas', 'PRINCIPAL'),
  ('Pastel de papa', 'PRINCIPAL'),
  ('Suprema de pollo con arroz primavera', 'PRINCIPAL'),
  ('Tarta de espinaca y ricota', 'PRINCIPAL'),
  ('Carne al horno con batatas', 'PRINCIPAL'),
  ('Ravioles de ricota con salsa fileto', 'PRINCIPAL'),
  ('Arroz con queso', 'PRINCIPAL'),
  ('Tortilla de papa', 'PRINCIPAL'),
  ('Pescado al vapor con arroz', 'PRINCIPAL'),
  ('Suprema de pollo con puré mixto', 'PRINCIPAL'),
  ('Budín de acelga', 'PRINCIPAL'),
  ('Fideos con manteca y queso', 'PRINCIPAL'),
  ('Tarta de zapallito', 'PRINCIPAL'),
  ('Albóndigas con arroz', 'PRINCIPAL'),
  ('Revuelto de zapallitos', 'PRINCIPAL'),
  -- Entradas / guarniciones / sopas
  ('Ensalada mixta', 'ENTRADA'),
  ('Ensalada de zanahoria y lechuga', 'ENTRADA'),
  ('Ensalada de remolacha y zanahoria', 'ENTRADA'),
  ('Sopa de verduras', 'ENTRADA'),
  ('Caldo de pollo con fideos', 'ENTRADA'),
  ('Crema de calabaza', 'ENTRADA'),
  -- Postres
  ('Flan casero', 'POSTRE'),
  ('Manzana asada', 'POSTRE'),
  ('Gelatina de frutilla', 'POSTRE'),
  ('Arroz con leche', 'POSTRE'),
  ('Durazno en almíbar', 'POSTRE'),
  ('Ensalada de frutas', 'POSTRE'),
  ('Naranja', 'POSTRE'),
  ('Banana', 'POSTRE'),
  ('Pera', 'POSTRE'),
  -- Líquido
  ('Caldo de verduras colado', 'ENTRADA'),
  ('Caldo de pollo colado', 'ENTRADA'),
  ('Sopa crema de zanahoria', 'ENTRADA'),
  ('Sopa crema de zapallito', 'ENTRADA'),
  -- Blando / blando con pollo / blando masticatorio
  ('Carne magra con puré de calabaza', 'PRINCIPAL'),
  ('Zanahoria y zapallito hervidos', 'ENTRADA'),
  ('Puré de calabaza', 'ENTRADA'),
  ('Pera asada', 'POSTRE'),
  ('Pollo hervido con arroz', 'PRINCIPAL'),
  ('Fideos con pollo', 'PRINCIPAL'),
  ('Pollo desmenuzado con puré de papa', 'PRINCIPAL'),
  ('Budín de pollo y zapallito', 'PRINCIPAL'),
  ('Pescado desmenuzado con puré de calabaza', 'PRINCIPAL'),
  ('Carne picada con puré de papa', 'PRINCIPAL'),
  ('Polenta blanda con queso', 'PRINCIPAL'),
  ('Puré de manzana', 'POSTRE'),
  -- Hiposódico
  ('Pollo al horno sin sal con papas', 'PRINCIPAL'),
  ('Carne al horno sin sal con calabaza', 'PRINCIPAL'),
  ('Merluza al horno sin sal con puré', 'PRINCIPAL'),
  ('Fideos sin sal con salsa de tomate natural', 'PRINCIPAL'),
  ('Arroz primavera sin sal con pollo', 'PRINCIPAL'),
  ('Tarta de verduras sin sal', 'PRINCIPAL'),
  ('Guiso de lentejas sin sal', 'PRINCIPAL'),
  ('Sopa de verduras sin sal', 'ENTRADA'),
  -- Diabético
  ('Gelatina dietética', 'POSTRE'),
  ('Flan dietético', 'POSTRE'),
  ('Manzana', 'POSTRE'),
  -- Celíaco
  ('Milanesa de pollo sin TACC con puré', 'PRINCIPAL'),
  ('Fideos de arroz con salsa fileto', 'PRINCIPAL'),
  ('Tarta de verduras sin TACC', 'PRINCIPAL')
ON CONFLICT (nombre) DO UPDATE SET categoria = EXCLUDED.categoria;

-- ============================================================
-- 3. Ingredientes de cada plato (cantidad por porción)
-- ============================================================
INSERT INTO plato_ingrediente (plato_id, alimento_id, cantidad, unidad_medida)
SELECT p.id, a.id, v.cantidad, v.unidad
FROM (VALUES
  -- Principales
  ('Milanesa de carne con puré',           'Carne vacuna',      150, 'g'),
  ('Milanesa de carne con puré',           'Huevo',               1, 'unidad'),
  ('Milanesa de carne con puré',           'Pan rallado',        40, 'g'),
  ('Milanesa de carne con puré',           'Papa',              200, 'g'),
  ('Milanesa de carne con puré',           'Leche',              50, 'ml'),

  ('Pollo al horno con calabaza',          'Pollo',             180, 'g'),
  ('Pollo al horno con calabaza',          'Calabaza',          150, 'g'),
  ('Pollo al horno con calabaza',          'Aceite de girasol',  10, 'ml'),

  ('Fideos con salsa bolognesa',           'Fideos',            100, 'g'),
  ('Fideos con salsa bolognesa',           'Carne picada',      100, 'g'),
  ('Fideos con salsa bolognesa',           'Tomate',            100, 'g'),
  ('Fideos con salsa bolognesa',           'Cebolla',            30, 'g'),
  ('Fideos con salsa bolognesa',           'Aceite de girasol',  10, 'ml'),
  ('Fideos con salsa bolognesa',           'Queso',              15, 'g'),

  ('Merluza al horno con papas',           'Pescado',           160, 'g'),
  ('Merluza al horno con papas',           'Papa',              200, 'g'),
  ('Merluza al horno con papas',           'Cebolla',            30, 'g'),
  ('Merluza al horno con papas',           'Aceite de girasol',  10, 'ml'),

  ('Guiso de lentejas',                    'Lentejas',           80, 'g'),
  ('Guiso de lentejas',                    'Carne vacuna',       80, 'g'),
  ('Guiso de lentejas',                    'Papa',              100, 'g'),
  ('Guiso de lentejas',                    'Zanahoria',          50, 'g'),
  ('Guiso de lentejas',                    'Cebolla',            30, 'g'),
  ('Guiso de lentejas',                    'Morrón',             20, 'g'),
  ('Guiso de lentejas',                    'Tomate',             50, 'g'),

  ('Pastel de papa',                       'Carne picada',      120, 'g'),
  ('Pastel de papa',                       'Papa',              200, 'g'),
  ('Pastel de papa',                       'Cebolla',            30, 'g'),
  ('Pastel de papa',                       'Huevo',               1, 'unidad'),
  ('Pastel de papa',                       'Leche',              50, 'ml'),
  ('Pastel de papa',                       'Manteca',            10, 'g'),
  ('Pastel de papa',                       'Queso',              15, 'g'),

  ('Suprema de pollo con arroz primavera', 'Pollo',             180, 'g'),
  ('Suprema de pollo con arroz primavera', 'Arroz',              70, 'g'),
  ('Suprema de pollo con arroz primavera', 'Arvejas',            30, 'g'),
  ('Suprema de pollo con arroz primavera', 'Zanahoria',          30, 'g'),
  ('Suprema de pollo con arroz primavera', 'Choclo',             30, 'g'),
  ('Suprema de pollo con arroz primavera', 'Aceite de girasol',  10, 'ml'),

  ('Tarta de espinaca y ricota',           'Harina de trigo',    50, 'g'),
  ('Tarta de espinaca y ricota',           'Manteca',            15, 'g'),
  ('Tarta de espinaca y ricota',           'Espinaca',          120, 'g'),
  ('Tarta de espinaca y ricota',           'Ricota',             80, 'g'),
  ('Tarta de espinaca y ricota',           'Huevo',               1, 'unidad'),
  ('Tarta de espinaca y ricota',           'Cebolla',            30, 'g'),

  ('Carne al horno con batatas',           'Carne vacuna',      160, 'g'),
  ('Carne al horno con batatas',           'Batata',            200, 'g'),
  ('Carne al horno con batatas',           'Cebolla',            30, 'g'),
  ('Carne al horno con batatas',           'Aceite de girasol',  10, 'ml'),

  ('Ravioles de ricota con salsa fileto',  'Harina de trigo',    80, 'g'),
  ('Ravioles de ricota con salsa fileto',  'Huevo',               1, 'unidad'),
  ('Ravioles de ricota con salsa fileto',  'Ricota',             60, 'g'),
  ('Ravioles de ricota con salsa fileto',  'Tomate',            120, 'g'),
  ('Ravioles de ricota con salsa fileto',  'Cebolla',            30, 'g'),
  ('Ravioles de ricota con salsa fileto',  'Aceite de girasol',  10, 'ml'),
  ('Ravioles de ricota con salsa fileto',  'Queso',              15, 'g'),

  ('Arroz con queso',                      'Arroz',              80, 'g'),
  ('Arroz con queso',                      'Queso',              30, 'g'),
  ('Arroz con queso',                      'Manteca',            10, 'g'),

  ('Tortilla de papa',                     'Papa',              200, 'g'),
  ('Tortilla de papa',                     'Huevo',               2, 'unidad'),
  ('Tortilla de papa',                     'Cebolla',            40, 'g'),
  ('Tortilla de papa',                     'Aceite de girasol',  15, 'ml'),

  ('Pescado al vapor con arroz',           'Pescado',           160, 'g'),
  ('Pescado al vapor con arroz',           'Arroz',              70, 'g'),

  ('Suprema de pollo con puré mixto',      'Pollo',             180, 'g'),
  ('Suprema de pollo con puré mixto',      'Papa',              100, 'g'),
  ('Suprema de pollo con puré mixto',      'Calabaza',          100, 'g'),
  ('Suprema de pollo con puré mixto',      'Leche',              50, 'ml'),
  ('Suprema de pollo con puré mixto',      'Manteca',            10, 'g'),

  ('Budín de acelga',                      'Acelga',            150, 'g'),
  ('Budín de acelga',                      'Huevo',               2, 'unidad'),
  ('Budín de acelga',                      'Queso',              30, 'g'),
  ('Budín de acelga',                      'Leche',              80, 'ml'),

  ('Fideos con manteca y queso',           'Fideos',            100, 'g'),
  ('Fideos con manteca y queso',           'Manteca',            15, 'g'),
  ('Fideos con manteca y queso',           'Queso',              25, 'g'),

  ('Tarta de zapallito',                   'Harina de trigo',    50, 'g'),
  ('Tarta de zapallito',                   'Manteca',            15, 'g'),
  ('Tarta de zapallito',                   'Zapallito',         150, 'g'),
  ('Tarta de zapallito',                   'Huevo',               1, 'unidad'),
  ('Tarta de zapallito',                   'Queso',              30, 'g'),
  ('Tarta de zapallito',                   'Cebolla',            30, 'g'),

  ('Albóndigas con arroz',                 'Carne picada',      130, 'g'),
  ('Albóndigas con arroz',                 'Huevo',               1, 'unidad'),
  ('Albóndigas con arroz',                 'Pan rallado',        20, 'g'),
  ('Albóndigas con arroz',                 'Arroz',              70, 'g'),
  ('Albóndigas con arroz',                 'Tomate',             80, 'g'),
  ('Albóndigas con arroz',                 'Cebolla',            30, 'g'),

  ('Revuelto de zapallitos',               'Zapallito',         180, 'g'),
  ('Revuelto de zapallitos',               'Huevo',               2, 'unidad'),
  ('Revuelto de zapallitos',               'Cebolla',            30, 'g'),
  ('Revuelto de zapallitos',               'Aceite de girasol',  10, 'ml'),

  -- Entradas / guarniciones / sopas
  ('Ensalada mixta',                       'Lechuga',            60, 'g'),
  ('Ensalada mixta',                       'Tomate',             80, 'g'),
  ('Ensalada mixta',                       'Aceite de girasol',  10, 'ml'),

  ('Ensalada de zanahoria y lechuga',      'Zanahoria',          80, 'g'),
  ('Ensalada de zanahoria y lechuga',      'Lechuga',            50, 'g'),

  ('Ensalada de remolacha y zanahoria',    'Remolacha',          80, 'g'),
  ('Ensalada de remolacha y zanahoria',    'Zanahoria',          60, 'g'),
  ('Ensalada de remolacha y zanahoria',    'Aceite de girasol',  10, 'ml'),

  ('Sopa de verduras',                     'Zanahoria',          40, 'g'),
  ('Sopa de verduras',                     'Papa',               60, 'g'),
  ('Sopa de verduras',                     'Zapallito',          40, 'g'),
  ('Sopa de verduras',                     'Calabaza',           40, 'g'),
  ('Sopa de verduras',                     'Cebolla',            20, 'g'),

  ('Caldo de pollo con fideos',            'Pollo',              60, 'g'),
  ('Caldo de pollo con fideos',            'Fideos',             30, 'g'),
  ('Caldo de pollo con fideos',            'Zanahoria',          30, 'g'),
  ('Caldo de pollo con fideos',            'Cebolla',            20, 'g'),

  ('Crema de calabaza',                    'Calabaza',          200, 'g'),
  ('Crema de calabaza',                    'Leche',             100, 'ml'),
  ('Crema de calabaza',                    'Cebolla',            20, 'g'),
  ('Crema de calabaza',                    'Manteca',             5, 'g'),

  -- Postres
  ('Flan casero',                          'Huevo',               2, 'unidad'),
  ('Flan casero',                          'Leche',             150, 'ml'),
  ('Flan casero',                          'Azúcar',             30, 'g'),

  ('Manzana asada',                        'Manzana',             1, 'unidad'),
  ('Manzana asada',                        'Azúcar',             10, 'g'),

  ('Gelatina de frutilla',                 'Gelatina',          120, 'g'),

  ('Arroz con leche',                      'Arroz',              40, 'g'),
  ('Arroz con leche',                      'Leche',             200, 'ml'),
  ('Arroz con leche',                      'Azúcar',             25, 'g'),

  ('Durazno en almíbar',                   'Durazno en almíbar', 120, 'g'),

  ('Ensalada de frutas',                   'Manzana',            60, 'g'),
  ('Ensalada de frutas',                   'Banana',             60, 'g'),
  ('Ensalada de frutas',                   'Naranja',            60, 'g'),
  ('Ensalada de frutas',                   'Azúcar',             10, 'g'),

  ('Naranja',                              'Naranja',             1, 'unidad'),
  ('Banana',                               'Banana',              1, 'unidad'),
  ('Pera',                                 'Pera',                1, 'unidad'),

  -- Líquido
  ('Caldo de verduras colado',             'Zanahoria',          40, 'g'),
  ('Caldo de verduras colado',             'Zapallito',          40, 'g'),
  ('Caldo de verduras colado',             'Calabaza',           40, 'g'),
  ('Caldo de verduras colado',             'Cebolla',            20, 'g'),

  ('Caldo de pollo colado',                'Pollo',              60, 'g'),
  ('Caldo de pollo colado',                'Zanahoria',          30, 'g'),
  ('Caldo de pollo colado',                'Cebolla',            20, 'g'),

  ('Sopa crema de zanahoria',              'Zanahoria',         150, 'g'),
  ('Sopa crema de zanahoria',              'Leche',             100, 'ml'),
  ('Sopa crema de zanahoria',              'Manteca',             5, 'g'),

  ('Sopa crema de zapallito',              'Zapallito',         150, 'g'),
  ('Sopa crema de zapallito',              'Leche',             100, 'ml'),
  ('Sopa crema de zapallito',              'Manteca',             5, 'g'),

  -- Blando / blando con pollo / blando masticatorio
  ('Carne magra con puré de calabaza',     'Carne vacuna',      150, 'g'),
  ('Carne magra con puré de calabaza',     'Calabaza',          200, 'g'),
  ('Carne magra con puré de calabaza',     'Manteca',             5, 'g'),

  ('Zanahoria y zapallito hervidos',       'Zanahoria',          80, 'g'),
  ('Zanahoria y zapallito hervidos',       'Zapallito',          80, 'g'),

  ('Puré de calabaza',                     'Calabaza',          200, 'g'),
  ('Puré de calabaza',                     'Manteca',             5, 'g'),

  ('Pera asada',                           'Pera',                1, 'unidad'),
  ('Pera asada',                           'Azúcar',             10, 'g'),

  ('Pollo hervido con arroz',              'Pollo',             180, 'g'),
  ('Pollo hervido con arroz',              'Arroz',              70, 'g'),
  ('Pollo hervido con arroz',              'Zanahoria',          30, 'g'),

  ('Fideos con pollo',                     'Fideos',            100, 'g'),
  ('Fideos con pollo',                     'Pollo',             100, 'g'),
  ('Fideos con pollo',                     'Manteca',            10, 'g'),

  ('Pollo desmenuzado con puré de papa',   'Pollo',             160, 'g'),
  ('Pollo desmenuzado con puré de papa',   'Papa',              200, 'g'),
  ('Pollo desmenuzado con puré de papa',   'Leche',              50, 'ml'),
  ('Pollo desmenuzado con puré de papa',   'Manteca',            10, 'g'),

  ('Budín de pollo y zapallito',           'Pollo',             120, 'g'),
  ('Budín de pollo y zapallito',           'Zapallito',         100, 'g'),
  ('Budín de pollo y zapallito',           'Huevo',               1, 'unidad'),
  ('Budín de pollo y zapallito',           'Leche',              50, 'ml'),

  ('Pescado desmenuzado con puré de calabaza', 'Pescado',       150, 'g'),
  ('Pescado desmenuzado con puré de calabaza', 'Calabaza',      200, 'g'),
  ('Pescado desmenuzado con puré de calabaza', 'Manteca',         5, 'g'),

  ('Carne picada con puré de papa',        'Carne picada',      120, 'g'),
  ('Carne picada con puré de papa',        'Papa',              200, 'g'),
  ('Carne picada con puré de papa',        'Leche',              50, 'ml'),
  ('Carne picada con puré de papa',        'Manteca',            10, 'g'),

  ('Polenta blanda con queso',             'Harina de maíz',     70, 'g'),
  ('Polenta blanda con queso',             'Leche',             150, 'ml'),
  ('Polenta blanda con queso',             'Queso',              20, 'g'),
  ('Polenta blanda con queso',             'Manteca',            10, 'g'),

  ('Puré de manzana',                      'Manzana',             1, 'unidad'),
  ('Puré de manzana',                      'Azúcar',             10, 'g'),

  -- Hiposódico (sin sal agregada, sin quesos)
  ('Pollo al horno sin sal con papas',     'Pollo',             180, 'g'),
  ('Pollo al horno sin sal con papas',     'Papa',              200, 'g'),
  ('Pollo al horno sin sal con papas',     'Aceite de girasol',  10, 'ml'),

  ('Carne al horno sin sal con calabaza',  'Carne vacuna',      160, 'g'),
  ('Carne al horno sin sal con calabaza',  'Calabaza',          200, 'g'),
  ('Carne al horno sin sal con calabaza',  'Aceite de girasol',  10, 'ml'),

  ('Merluza al horno sin sal con puré',    'Pescado',           160, 'g'),
  ('Merluza al horno sin sal con puré',    'Papa',              200, 'g'),
  ('Merluza al horno sin sal con puré',    'Leche',              50, 'ml'),

  ('Fideos sin sal con salsa de tomate natural', 'Fideos',      100, 'g'),
  ('Fideos sin sal con salsa de tomate natural', 'Tomate',      120, 'g'),
  ('Fideos sin sal con salsa de tomate natural', 'Cebolla',      30, 'g'),
  ('Fideos sin sal con salsa de tomate natural', 'Aceite de girasol', 10, 'ml'),

  ('Arroz primavera sin sal con pollo',    'Arroz',              80, 'g'),
  ('Arroz primavera sin sal con pollo',    'Pollo',             120, 'g'),
  ('Arroz primavera sin sal con pollo',    'Arvejas',            30, 'g'),
  ('Arroz primavera sin sal con pollo',    'Zanahoria',          30, 'g'),
  ('Arroz primavera sin sal con pollo',    'Choclo',             30, 'g'),

  ('Tarta de verduras sin sal',            'Harina de trigo',    50, 'g'),
  ('Tarta de verduras sin sal',            'Aceite de girasol',  15, 'ml'),
  ('Tarta de verduras sin sal',            'Acelga',            120, 'g'),
  ('Tarta de verduras sin sal',            'Huevo',               1, 'unidad'),
  ('Tarta de verduras sin sal',            'Cebolla',            30, 'g'),

  ('Guiso de lentejas sin sal',            'Lentejas',           80, 'g'),
  ('Guiso de lentejas sin sal',            'Carne vacuna',       80, 'g'),
  ('Guiso de lentejas sin sal',            'Papa',              100, 'g'),
  ('Guiso de lentejas sin sal',            'Zanahoria',          50, 'g'),
  ('Guiso de lentejas sin sal',            'Cebolla',            30, 'g'),
  ('Guiso de lentejas sin sal',            'Tomate',             50, 'g'),

  ('Sopa de verduras sin sal',             'Zanahoria',          40, 'g'),
  ('Sopa de verduras sin sal',             'Papa',               60, 'g'),
  ('Sopa de verduras sin sal',             'Zapallito',          40, 'g'),
  ('Sopa de verduras sin sal',             'Calabaza',           40, 'g'),
  ('Sopa de verduras sin sal',             'Cebolla',            20, 'g'),

  -- Diabético (sin azúcar)
  ('Gelatina dietética',                   'Gelatina dietética', 120, 'g'),

  ('Flan dietético',                       'Huevo',               2, 'unidad'),
  ('Flan dietético',                       'Leche',             150, 'ml'),
  ('Flan dietético',                       'Edulcorante',         2, 'g'),

  ('Manzana',                              'Manzana',             1, 'unidad'),

  -- Celíaco (sin TACC)
  ('Milanesa de pollo sin TACC con puré',  'Pollo',             150, 'g'),
  ('Milanesa de pollo sin TACC con puré',  'Huevo',               1, 'unidad'),
  ('Milanesa de pollo sin TACC con puré',  'Pan rallado sin TACC', 40, 'g'),
  ('Milanesa de pollo sin TACC con puré',  'Papa',              200, 'g'),
  ('Milanesa de pollo sin TACC con puré',  'Leche',              50, 'ml'),

  ('Fideos de arroz con salsa fileto',     'Fideos de arroz',   100, 'g'),
  ('Fideos de arroz con salsa fileto',     'Tomate',            120, 'g'),
  ('Fideos de arroz con salsa fileto',     'Cebolla',            30, 'g'),
  ('Fideos de arroz con salsa fileto',     'Aceite de girasol',  10, 'ml'),

  ('Tarta de verduras sin TACC',           'Premezcla sin TACC', 50, 'g'),
  ('Tarta de verduras sin TACC',           'Manteca',            15, 'g'),
  ('Tarta de verduras sin TACC',           'Acelga',            120, 'g'),
  ('Tarta de verduras sin TACC',           'Huevo',               1, 'unidad'),
  ('Tarta de verduras sin TACC',           'Queso',              30, 'g')
) AS v(plato, alimento, cantidad, unidad)
JOIN plato p ON p.nombre = v.plato
JOIN alimento a ON a.nombre = v.alimento
ON CONFLICT (plato_id, alimento_id) DO NOTHING;

-- ============================================================
-- 4. Menús: listas 1 a 10 de ALMUERZO y CENA para cada régimen
-- ============================================================
INSERT INTO menu (numero_lista, tipo_regimen, turno)
SELECT lista, regimen, turno
FROM generate_series(1, 10) AS lista
CROSS JOIN (VALUES ('GENERAL'), ('LIQUIDO'), ('BLANDO'), ('BLANDO_CON_POLLO'), ('BLANDO_MASTICATORIO'),
                   ('HIPOSODICO'), ('DIABETICO'), ('CELIACO'), ('INDIVIDUAL')) AS r(regimen)
CROSS JOIN (VALUES ('ALMUERZO'), ('CENA')) AS t(turno)
ON CONFLICT (numero_lista, tipo_regimen, turno) DO NOTHING;

-- ============================================================
-- 5. Platos de cada menú: una fila por menú (régimen, lista, turno, platos)
-- ============================================================
INSERT INTO menu_plato (menu_id, plato_id)
SELECT m.id, p.id
FROM (VALUES
  -- ---------------- GENERAL ----------------
  ('GENERAL',  1, 'ALMUERZO', ARRAY['Milanesa de carne con puré', 'Ensalada mixta', 'Flan casero']),
  ('GENERAL',  2, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Ensalada de zanahoria y lechuga', 'Manzana asada']),
  ('GENERAL',  3, 'ALMUERZO', ARRAY['Fideos con salsa bolognesa', 'Ensalada mixta', 'Gelatina de frutilla']),
  ('GENERAL',  4, 'ALMUERZO', ARRAY['Merluza al horno con papas', 'Ensalada de zanahoria y lechuga', 'Naranja']),
  ('GENERAL',  5, 'ALMUERZO', ARRAY['Guiso de lentejas', 'Ensalada mixta', 'Banana']),
  ('GENERAL',  6, 'ALMUERZO', ARRAY['Pastel de papa', 'Ensalada de remolacha y zanahoria', 'Arroz con leche']),
  ('GENERAL',  7, 'ALMUERZO', ARRAY['Suprema de pollo con arroz primavera', 'Ensalada mixta', 'Durazno en almíbar']),
  ('GENERAL',  8, 'ALMUERZO', ARRAY['Tarta de espinaca y ricota', 'Ensalada de remolacha y zanahoria', 'Flan casero']),
  ('GENERAL',  9, 'ALMUERZO', ARRAY['Carne al horno con batatas', 'Ensalada de zanahoria y lechuga', 'Ensalada de frutas']),
  ('GENERAL', 10, 'ALMUERZO', ARRAY['Ravioles de ricota con salsa fileto', 'Ensalada mixta', 'Gelatina de frutilla']),
  ('GENERAL',  1, 'CENA',     ARRAY['Sopa de verduras', 'Arroz con queso', 'Manzana asada']),
  ('GENERAL',  2, 'CENA',     ARRAY['Caldo de pollo con fideos', 'Tortilla de papa', 'Pera']),
  ('GENERAL',  3, 'CENA',     ARRAY['Sopa de verduras', 'Pescado al vapor con arroz', 'Gelatina de frutilla']),
  ('GENERAL',  4, 'CENA',     ARRAY['Crema de calabaza', 'Suprema de pollo con puré mixto', 'Durazno en almíbar']),
  ('GENERAL',  5, 'CENA',     ARRAY['Caldo de pollo con fideos', 'Budín de acelga', 'Arroz con leche']),
  ('GENERAL',  6, 'CENA',     ARRAY['Sopa de verduras', 'Fideos con manteca y queso', 'Naranja']),
  ('GENERAL',  7, 'CENA',     ARRAY['Crema de calabaza', 'Tarta de zapallito', 'Ensalada de frutas']),
  ('GENERAL',  8, 'CENA',     ARRAY['Sopa de verduras', 'Albóndigas con arroz', 'Flan casero']),
  ('GENERAL',  9, 'CENA',     ARRAY['Caldo de pollo con fideos', 'Merluza al horno con papas', 'Manzana asada']),
  ('GENERAL', 10, 'CENA',     ARRAY['Crema de calabaza', 'Revuelto de zapallitos', 'Pera']),

  -- ---------------- LIQUIDO: siempre sopa + gelatina ----------------
  ('LIQUIDO',  1, 'ALMUERZO', ARRAY['Caldo de verduras colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  2, 'ALMUERZO', ARRAY['Caldo de pollo colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  3, 'ALMUERZO', ARRAY['Crema de calabaza', 'Gelatina de frutilla']),
  ('LIQUIDO',  4, 'ALMUERZO', ARRAY['Sopa crema de zanahoria', 'Gelatina de frutilla']),
  ('LIQUIDO',  5, 'ALMUERZO', ARRAY['Sopa crema de zapallito', 'Gelatina de frutilla']),
  ('LIQUIDO',  6, 'ALMUERZO', ARRAY['Caldo de verduras colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  7, 'ALMUERZO', ARRAY['Caldo de pollo colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  8, 'ALMUERZO', ARRAY['Crema de calabaza', 'Gelatina de frutilla']),
  ('LIQUIDO',  9, 'ALMUERZO', ARRAY['Sopa crema de zanahoria', 'Gelatina de frutilla']),
  ('LIQUIDO', 10, 'ALMUERZO', ARRAY['Sopa crema de zapallito', 'Gelatina de frutilla']),
  ('LIQUIDO',  1, 'CENA',     ARRAY['Crema de calabaza', 'Gelatina de frutilla']),
  ('LIQUIDO',  2, 'CENA',     ARRAY['Sopa crema de zanahoria', 'Gelatina de frutilla']),
  ('LIQUIDO',  3, 'CENA',     ARRAY['Sopa crema de zapallito', 'Gelatina de frutilla']),
  ('LIQUIDO',  4, 'CENA',     ARRAY['Caldo de verduras colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  5, 'CENA',     ARRAY['Caldo de pollo colado', 'Gelatina de frutilla']),
  ('LIQUIDO',  6, 'CENA',     ARRAY['Crema de calabaza', 'Gelatina de frutilla']),
  ('LIQUIDO',  7, 'CENA',     ARRAY['Sopa crema de zanahoria', 'Gelatina de frutilla']),
  ('LIQUIDO',  8, 'CENA',     ARRAY['Sopa crema de zapallito', 'Gelatina de frutilla']),
  ('LIQUIDO',  9, 'CENA',     ARRAY['Caldo de verduras colado', 'Gelatina de frutilla']),
  ('LIQUIDO', 10, 'CENA',     ARRAY['Caldo de pollo colado', 'Gelatina de frutilla']),

  -- ---------------- BLANDO ----------------
  ('BLANDO',  1, 'ALMUERZO', ARRAY['Pescado al vapor con arroz', 'Zanahoria y zapallito hervidos', 'Manzana asada']),
  ('BLANDO',  2, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Sopa de verduras', 'Gelatina de frutilla']),
  ('BLANDO',  3, 'ALMUERZO', ARRAY['Carne magra con puré de calabaza', 'Zanahoria y zapallito hervidos', 'Flan casero']),
  ('BLANDO',  4, 'ALMUERZO', ARRAY['Fideos con manteca y queso', 'Sopa de verduras', 'Durazno en almíbar']),
  ('BLANDO',  5, 'ALMUERZO', ARRAY['Merluza al horno con papas', 'Zanahoria y zapallito hervidos', 'Pera asada']),
  ('BLANDO',  6, 'ALMUERZO', ARRAY['Suprema de pollo con puré mixto', 'Sopa de verduras', 'Arroz con leche']),
  ('BLANDO',  7, 'ALMUERZO', ARRAY['Budín de acelga', 'Puré de calabaza', 'Manzana asada']),
  ('BLANDO',  8, 'ALMUERZO', ARRAY['Carne magra con puré de calabaza', 'Sopa de verduras', 'Gelatina de frutilla']),
  ('BLANDO',  9, 'ALMUERZO', ARRAY['Pescado al vapor con arroz', 'Puré de calabaza', 'Durazno en almíbar']),
  ('BLANDO', 10, 'ALMUERZO', ARRAY['Arroz con queso', 'Zanahoria y zapallito hervidos', 'Flan casero']),
  ('BLANDO',  1, 'CENA',     ARRAY['Sopa de verduras', 'Revuelto de zapallitos', 'Pera asada']),
  ('BLANDO',  2, 'CENA',     ARRAY['Crema de calabaza', 'Pescado al vapor con arroz', 'Gelatina de frutilla']),
  ('BLANDO',  3, 'CENA',     ARRAY['Sopa de verduras', 'Budín de acelga', 'Manzana asada']),
  ('BLANDO',  4, 'CENA',     ARRAY['Crema de calabaza', 'Fideos con manteca y queso', 'Durazno en almíbar']),
  ('BLANDO',  5, 'CENA',     ARRAY['Sopa de verduras', 'Suprema de pollo con puré mixto', 'Flan casero']),
  ('BLANDO',  6, 'CENA',     ARRAY['Crema de calabaza', 'Arroz con queso', 'Pera asada']),
  ('BLANDO',  7, 'CENA',     ARRAY['Sopa de verduras', 'Merluza al horno con papas', 'Gelatina de frutilla']),
  ('BLANDO',  8, 'CENA',     ARRAY['Crema de calabaza', 'Carne magra con puré de calabaza', 'Arroz con leche']),
  ('BLANDO',  9, 'CENA',     ARRAY['Sopa de verduras', 'Revuelto de zapallitos', 'Manzana asada']),
  ('BLANDO', 10, 'CENA',     ARRAY['Crema de calabaza', 'Pollo al horno con calabaza', 'Durazno en almíbar']),

  -- ---------------- BLANDO_CON_POLLO ----------------
  ('BLANDO_CON_POLLO',  1, 'ALMUERZO', ARRAY['Pollo hervido con arroz', 'Zanahoria y zapallito hervidos', 'Manzana asada']),
  ('BLANDO_CON_POLLO',  2, 'ALMUERZO', ARRAY['Suprema de pollo con puré mixto', 'Sopa de verduras', 'Gelatina de frutilla']),
  ('BLANDO_CON_POLLO',  3, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Zanahoria y zapallito hervidos', 'Flan casero']),
  ('BLANDO_CON_POLLO',  4, 'ALMUERZO', ARRAY['Fideos con pollo', 'Sopa de verduras', 'Durazno en almíbar']),
  ('BLANDO_CON_POLLO',  5, 'ALMUERZO', ARRAY['Pollo desmenuzado con puré de papa', 'Zanahoria y zapallito hervidos', 'Pera asada']),
  ('BLANDO_CON_POLLO',  6, 'ALMUERZO', ARRAY['Budín de pollo y zapallito', 'Puré de calabaza', 'Arroz con leche']),
  ('BLANDO_CON_POLLO',  7, 'ALMUERZO', ARRAY['Pollo hervido con arroz', 'Sopa de verduras', 'Gelatina de frutilla']),
  ('BLANDO_CON_POLLO',  8, 'ALMUERZO', ARRAY['Suprema de pollo con puré mixto', 'Zanahoria y zapallito hervidos', 'Manzana asada']),
  ('BLANDO_CON_POLLO',  9, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Sopa de verduras', 'Durazno en almíbar']),
  ('BLANDO_CON_POLLO', 10, 'ALMUERZO', ARRAY['Fideos con pollo', 'Zanahoria y zapallito hervidos', 'Flan casero']),
  ('BLANDO_CON_POLLO',  1, 'CENA',     ARRAY['Caldo de pollo colado', 'Budín de pollo y zapallito', 'Pera asada']),
  ('BLANDO_CON_POLLO',  2, 'CENA',     ARRAY['Sopa de verduras', 'Pollo desmenuzado con puré de papa', 'Gelatina de frutilla']),
  ('BLANDO_CON_POLLO',  3, 'CENA',     ARRAY['Crema de calabaza', 'Pollo hervido con arroz', 'Manzana asada']),
  ('BLANDO_CON_POLLO',  4, 'CENA',     ARRAY['Caldo de pollo colado', 'Suprema de pollo con puré mixto', 'Durazno en almíbar']),
  ('BLANDO_CON_POLLO',  5, 'CENA',     ARRAY['Sopa de verduras', 'Fideos con pollo', 'Arroz con leche']),
  ('BLANDO_CON_POLLO',  6, 'CENA',     ARRAY['Crema de calabaza', 'Pollo al horno con calabaza', 'Flan casero']),
  ('BLANDO_CON_POLLO',  7, 'CENA',     ARRAY['Caldo de pollo colado', 'Budín de pollo y zapallito', 'Gelatina de frutilla']),
  ('BLANDO_CON_POLLO',  8, 'CENA',     ARRAY['Sopa de verduras', 'Pollo hervido con arroz', 'Pera asada']),
  ('BLANDO_CON_POLLO',  9, 'CENA',     ARRAY['Crema de calabaza', 'Pollo desmenuzado con puré de papa', 'Manzana asada']),
  ('BLANDO_CON_POLLO', 10, 'CENA',     ARRAY['Caldo de pollo colado', 'Fideos con pollo', 'Durazno en almíbar']),

  -- ---------------- BLANDO_MASTICATORIO ----------------
  ('BLANDO_MASTICATORIO',  1, 'ALMUERZO', ARRAY['Pastel de papa', 'Sopa crema de zanahoria', 'Flan casero']),
  ('BLANDO_MASTICATORIO',  2, 'ALMUERZO', ARRAY['Pollo desmenuzado con puré de papa', 'Crema de calabaza', 'Puré de manzana']),
  ('BLANDO_MASTICATORIO',  3, 'ALMUERZO', ARRAY['Pescado desmenuzado con puré de calabaza', 'Sopa crema de zapallito', 'Gelatina de frutilla']),
  ('BLANDO_MASTICATORIO',  4, 'ALMUERZO', ARRAY['Carne picada con puré de papa', 'Sopa crema de zanahoria', 'Arroz con leche']),
  ('BLANDO_MASTICATORIO',  5, 'ALMUERZO', ARRAY['Budín de acelga', 'Puré de calabaza', 'Durazno en almíbar']),
  ('BLANDO_MASTICATORIO',  6, 'ALMUERZO', ARRAY['Budín de pollo y zapallito', 'Crema de calabaza', 'Flan casero']),
  ('BLANDO_MASTICATORIO',  7, 'ALMUERZO', ARRAY['Polenta blanda con queso', 'Sopa crema de zapallito', 'Puré de manzana']),
  ('BLANDO_MASTICATORIO',  8, 'ALMUERZO', ARRAY['Pastel de papa', 'Crema de calabaza', 'Gelatina de frutilla']),
  ('BLANDO_MASTICATORIO',  9, 'ALMUERZO', ARRAY['Pescado desmenuzado con puré de calabaza', 'Sopa crema de zanahoria', 'Pera asada']),
  ('BLANDO_MASTICATORIO', 10, 'ALMUERZO', ARRAY['Carne picada con puré de papa', 'Sopa crema de zapallito', 'Arroz con leche']),
  ('BLANDO_MASTICATORIO',  1, 'CENA',     ARRAY['Crema de calabaza', 'Revuelto de zapallitos', 'Gelatina de frutilla']),
  ('BLANDO_MASTICATORIO',  2, 'CENA',     ARRAY['Sopa crema de zanahoria', 'Budín de acelga', 'Flan casero']),
  ('BLANDO_MASTICATORIO',  3, 'CENA',     ARRAY['Sopa crema de zapallito', 'Pollo desmenuzado con puré de papa', 'Puré de manzana']),
  ('BLANDO_MASTICATORIO',  4, 'CENA',     ARRAY['Crema de calabaza', 'Polenta blanda con queso', 'Durazno en almíbar']),
  ('BLANDO_MASTICATORIO',  5, 'CENA',     ARRAY['Sopa crema de zanahoria', 'Pescado desmenuzado con puré de calabaza', 'Arroz con leche']),
  ('BLANDO_MASTICATORIO',  6, 'CENA',     ARRAY['Sopa crema de zapallito', 'Budín de pollo y zapallito', 'Gelatina de frutilla']),
  ('BLANDO_MASTICATORIO',  7, 'CENA',     ARRAY['Crema de calabaza', 'Carne picada con puré de papa', 'Pera asada']),
  ('BLANDO_MASTICATORIO',  8, 'CENA',     ARRAY['Sopa crema de zanahoria', 'Revuelto de zapallitos', 'Flan casero']),
  ('BLANDO_MASTICATORIO',  9, 'CENA',     ARRAY['Sopa crema de zapallito', 'Pastel de papa', 'Puré de manzana']),
  ('BLANDO_MASTICATORIO', 10, 'CENA',     ARRAY['Crema de calabaza', 'Budín de acelga', 'Arroz con leche']),

  -- ---------------- HIPOSODICO ----------------
  ('HIPOSODICO',  1, 'ALMUERZO', ARRAY['Pollo al horno sin sal con papas', 'Ensalada mixta', 'Ensalada de frutas']),
  ('HIPOSODICO',  2, 'ALMUERZO', ARRAY['Carne al horno sin sal con calabaza', 'Ensalada de zanahoria y lechuga', 'Manzana asada']),
  ('HIPOSODICO',  3, 'ALMUERZO', ARRAY['Fideos sin sal con salsa de tomate natural', 'Ensalada de remolacha y zanahoria', 'Gelatina de frutilla']),
  ('HIPOSODICO',  4, 'ALMUERZO', ARRAY['Merluza al horno sin sal con puré', 'Ensalada mixta', 'Naranja']),
  ('HIPOSODICO',  5, 'ALMUERZO', ARRAY['Guiso de lentejas sin sal', 'Ensalada de zanahoria y lechuga', 'Banana']),
  ('HIPOSODICO',  6, 'ALMUERZO', ARRAY['Arroz primavera sin sal con pollo', 'Ensalada mixta', 'Durazno en almíbar']),
  ('HIPOSODICO',  7, 'ALMUERZO', ARRAY['Tarta de verduras sin sal', 'Ensalada de remolacha y zanahoria', 'Flan casero']),
  ('HIPOSODICO',  8, 'ALMUERZO', ARRAY['Pollo al horno sin sal con papas', 'Ensalada de zanahoria y lechuga', 'Pera']),
  ('HIPOSODICO',  9, 'ALMUERZO', ARRAY['Carne al horno sin sal con calabaza', 'Ensalada mixta', 'Arroz con leche']),
  ('HIPOSODICO', 10, 'ALMUERZO', ARRAY['Merluza al horno sin sal con puré', 'Ensalada de remolacha y zanahoria', 'Gelatina de frutilla']),
  ('HIPOSODICO',  1, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Tarta de verduras sin sal', 'Manzana asada']),
  ('HIPOSODICO',  2, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Merluza al horno sin sal con puré', 'Banana']),
  ('HIPOSODICO',  3, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Arroz primavera sin sal con pollo', 'Gelatina de frutilla']),
  ('HIPOSODICO',  4, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Fideos sin sal con salsa de tomate natural', 'Pera']),
  ('HIPOSODICO',  5, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Pollo al horno sin sal con papas', 'Arroz con leche']),
  ('HIPOSODICO',  6, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Carne al horno sin sal con calabaza', 'Naranja']),
  ('HIPOSODICO',  7, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Tarta de verduras sin sal', 'Durazno en almíbar']),
  ('HIPOSODICO',  8, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Guiso de lentejas sin sal', 'Flan casero']),
  ('HIPOSODICO',  9, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Merluza al horno sin sal con puré', 'Ensalada de frutas']),
  ('HIPOSODICO', 10, 'CENA',     ARRAY['Sopa de verduras sin sal', 'Arroz primavera sin sal con pollo', 'Manzana asada']),

  -- ---------------- DIABETICO (sin azúcar) ----------------
  ('DIABETICO',  1, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Ensalada mixta', 'Gelatina dietética']),
  ('DIABETICO',  2, 'ALMUERZO', ARRAY['Merluza al horno con papas', 'Ensalada de zanahoria y lechuga', 'Naranja']),
  ('DIABETICO',  3, 'ALMUERZO', ARRAY['Guiso de lentejas', 'Ensalada mixta', 'Flan dietético']),
  ('DIABETICO',  4, 'ALMUERZO', ARRAY['Suprema de pollo con arroz primavera', 'Ensalada de remolacha y zanahoria', 'Pera']),
  ('DIABETICO',  5, 'ALMUERZO', ARRAY['Carne magra con puré de calabaza', 'Ensalada mixta', 'Manzana']),
  ('DIABETICO',  6, 'ALMUERZO', ARRAY['Tarta de espinaca y ricota', 'Ensalada de zanahoria y lechuga', 'Gelatina dietética']),
  ('DIABETICO',  7, 'ALMUERZO', ARRAY['Pescado al vapor con arroz', 'Ensalada mixta', 'Naranja']),
  ('DIABETICO',  8, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Ensalada de remolacha y zanahoria', 'Flan dietético']),
  ('DIABETICO',  9, 'ALMUERZO', ARRAY['Guiso de lentejas', 'Ensalada de zanahoria y lechuga', 'Pera']),
  ('DIABETICO', 10, 'ALMUERZO', ARRAY['Merluza al horno con papas', 'Ensalada mixta', 'Manzana']),
  ('DIABETICO',  1, 'CENA',     ARRAY['Sopa de verduras', 'Budín de acelga', 'Pera']),
  ('DIABETICO',  2, 'CENA',     ARRAY['Sopa de verduras', 'Revuelto de zapallitos', 'Gelatina dietética']),
  ('DIABETICO',  3, 'CENA',     ARRAY['Sopa de verduras', 'Pescado al vapor con arroz', 'Manzana']),
  ('DIABETICO',  4, 'CENA',     ARRAY['Sopa de verduras', 'Tarta de espinaca y ricota', 'Flan dietético']),
  ('DIABETICO',  5, 'CENA',     ARRAY['Sopa de verduras', 'Carne magra con puré de calabaza', 'Naranja']),
  ('DIABETICO',  6, 'CENA',     ARRAY['Sopa de verduras', 'Suprema de pollo con arroz primavera', 'Gelatina dietética']),
  ('DIABETICO',  7, 'CENA',     ARRAY['Sopa de verduras', 'Budín de acelga', 'Manzana']),
  ('DIABETICO',  8, 'CENA',     ARRAY['Sopa de verduras', 'Pollo al horno con calabaza', 'Pera']),
  ('DIABETICO',  9, 'CENA',     ARRAY['Sopa de verduras', 'Revuelto de zapallitos', 'Flan dietético']),
  ('DIABETICO', 10, 'CENA',     ARRAY['Sopa de verduras', 'Merluza al horno con papas', 'Naranja']),

  -- ---------------- CELIACO (sin TACC) ----------------
  ('CELIACO',  1, 'ALMUERZO', ARRAY['Milanesa de pollo sin TACC con puré', 'Ensalada mixta', 'Flan casero']),
  ('CELIACO',  2, 'ALMUERZO', ARRAY['Pollo al horno con calabaza', 'Ensalada de zanahoria y lechuga', 'Manzana asada']),
  ('CELIACO',  3, 'ALMUERZO', ARRAY['Fideos de arroz con salsa fileto', 'Ensalada mixta', 'Gelatina de frutilla']),
  ('CELIACO',  4, 'ALMUERZO', ARRAY['Merluza al horno con papas', 'Ensalada de remolacha y zanahoria', 'Naranja']),
  ('CELIACO',  5, 'ALMUERZO', ARRAY['Guiso de lentejas', 'Ensalada mixta', 'Banana']),
  ('CELIACO',  6, 'ALMUERZO', ARRAY['Pastel de papa', 'Ensalada de zanahoria y lechuga', 'Arroz con leche']),
  ('CELIACO',  7, 'ALMUERZO', ARRAY['Suprema de pollo con arroz primavera', 'Ensalada mixta', 'Durazno en almíbar']),
  ('CELIACO',  8, 'ALMUERZO', ARRAY['Tarta de verduras sin TACC', 'Ensalada de remolacha y zanahoria', 'Flan casero']),
  ('CELIACO',  9, 'ALMUERZO', ARRAY['Carne al horno con batatas', 'Ensalada de zanahoria y lechuga', 'Ensalada de frutas']),
  ('CELIACO', 10, 'ALMUERZO', ARRAY['Fideos de arroz con salsa fileto', 'Ensalada mixta', 'Gelatina de frutilla']),
  ('CELIACO',  1, 'CENA',     ARRAY['Sopa de verduras', 'Arroz con queso', 'Manzana asada']),
  ('CELIACO',  2, 'CENA',     ARRAY['Crema de calabaza', 'Tortilla de papa', 'Pera']),
  ('CELIACO',  3, 'CENA',     ARRAY['Sopa de verduras', 'Pescado al vapor con arroz', 'Gelatina de frutilla']),
  ('CELIACO',  4, 'CENA',     ARRAY['Crema de calabaza', 'Suprema de pollo con puré mixto', 'Durazno en almíbar']),
  ('CELIACO',  5, 'CENA',     ARRAY['Sopa de verduras', 'Budín de acelga', 'Arroz con leche']),
  ('CELIACO',  6, 'CENA',     ARRAY['Crema de calabaza', 'Polenta blanda con queso', 'Naranja']),
  ('CELIACO',  7, 'CENA',     ARRAY['Sopa de verduras', 'Tarta de verduras sin TACC', 'Ensalada de frutas']),
  ('CELIACO',  8, 'CENA',     ARRAY['Crema de calabaza', 'Milanesa de pollo sin TACC con puré', 'Flan casero']),
  ('CELIACO',  9, 'CENA',     ARRAY['Sopa de verduras', 'Merluza al horno con papas', 'Manzana asada']),
  ('CELIACO', 10, 'CENA',     ARRAY['Crema de calabaza', 'Revuelto de zapallitos', 'Pera'])
) AS v(regimen, lista, turno, platos)
CROSS JOIN LATERAL unnest(v.platos) AS pl(nombre)
JOIN menu m ON m.numero_lista = v.lista AND m.tipo_regimen = v.regimen AND m.turno = v.turno
JOIN plato p ON p.nombre = pl.nombre
ON CONFLICT (menu_id, plato_id) DO NOTHING;

-- INDIVIDUAL: arranca como copia del GENERAL; el nutricionista lo adapta a cada paciente.
INSERT INTO menu_plato (menu_id, plato_id)
SELECT mi.id, mp.plato_id
FROM menu mg
JOIN menu_plato mp ON mp.menu_id = mg.id
JOIN menu mi ON mi.numero_lista = mg.numero_lista AND mi.turno = mg.turno AND mi.tipo_regimen = 'INDIVIDUAL'
WHERE mg.tipo_regimen = 'GENERAL'
  AND mg.turno IN ('ALMUERZO', 'CENA')
ON CONFLICT (menu_id, plato_id) DO NOTHING;

COMMIT;
