-- Migración: observación del paciente para cocina y camareros (planilla de cocina, RF06).
--
-- Para bases YA creadas (ej: la de Neon). Una base nueva no lo necesita: esquema_bd.sql ya trae la columna.
--
-- IMPORTANTE: correrla ANTES de arrancar/desplegar el backend nuevo. El backend valida el esquema al
-- iniciar (ddl-auto=validate) y no levanta si la columna paciente.observacion_cocina no existe.
--
-- No borra datos y se puede correr más de una vez.

ALTER TABLE paciente ADD COLUMN IF NOT EXISTS observacion_cocina VARCHAR(300);
