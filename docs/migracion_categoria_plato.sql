-- Migración: categoría de plato (entrada / principal / postre).
--
-- Sirve para mostrar los platos de cada menú en el orden en que se sirven.
-- Para bases YA creadas (ej: la de Neon). Una base nueva no lo necesita: esquema_bd.sql ya trae la columna.
--
-- IMPORTANTE: correrla ANTES de desplegar el backend nuevo. El backend valida el esquema al arrancar
-- (ddl-auto=validate) y no levanta si la columna plato.categoria no existe.
--
-- No borra datos. Después de correrla, volver a correr seed_menus.sql para que complete la
-- categoría de todos los platos del seed.

ALTER TABLE plato ADD COLUMN IF NOT EXISTS categoria VARCHAR(20)
    CHECK (categoria IN ('ENTRADA', 'PRINCIPAL', 'POSTRE'));
