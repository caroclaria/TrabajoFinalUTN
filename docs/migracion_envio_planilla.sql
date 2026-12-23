-- Migración: envío de la planilla a cocina por comida y totalizaciones (RF06).
--
-- Para bases YA creadas (ej: la de Neon). Una base nueva no lo necesita: esquema_bd.sql ya trae las tablas.
--
-- IMPORTANTE: correrla ANTES de arrancar/desplegar el backend nuevo. El backend valida el esquema al
-- iniciar (ddl-auto=validate) y no levanta si las tablas envio_planilla* no existen.
--
-- No borra datos y se puede correr más de una vez.

-- Envío de la planilla de un sector a cocina para una comida del día (RF06).
-- Una vez enviada queda cerrada: un único envío por día + comida + sector.
CREATE TABLE IF NOT EXISTS envio_planilla (
    id                BIGSERIAL PRIMARY KEY,
    fecha             DATE NOT NULL,
    turno             VARCHAR(30) NOT NULL
                      CHECK (turno IN ('DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA')),
    sector            VARCHAR(30) NOT NULL
                      CHECK (sector IN ('PEDIATRIA', 'MATERNIDAD', 'CIRUGIA', 'CLINICA',
                                        'TERAPIA', 'TRAUMATOLOGIA', 'UROLOGIA')),
    fecha_hora_envio  TIMESTAMP NOT NULL,
    nutricionista_id  BIGINT NOT NULL REFERENCES nutricionista(usuario_id),   -- "firma" de quien envió
    UNIQUE (fecha, turno, sector)
);

-- Foto de cada cama del sector al momento del envío. Son copias (sin FK a cama ni a paciente):
-- si después el paciente cambia de régimen, de cama o recibe el alta, lo enviado no cambia.
CREATE TABLE IF NOT EXISTS envio_planilla_cama (
    id               BIGSERIAL PRIMARY KEY,
    envio_id         BIGINT NOT NULL REFERENCES envio_planilla(id) ON DELETE CASCADE,
    cama_id          BIGINT NOT NULL,
    cama_numero      VARCHAR(20) NOT NULL,
    piso             INTEGER NOT NULL,
    estado           VARCHAR(30) NOT NULL
                     CHECK (estado IN ('DISPONIBLE', 'OCUPADA', 'MANTENIMIENTO', 'BLOQUEADA')),
    paciente_id      BIGINT,                 -- NULL si la cama estaba vacía
    paciente_nombre  VARCHAR(210),
    tipo_regimen     VARCHAR(30)
                     CHECK (tipo_regimen IN ('GENERAL', 'LIQUIDO', 'BLANDO', 'BLANDO_CON_POLLO',
                                             'HIPOSODICO', 'BLANDO_MASTICATORIO', 'DIABETICO',
                                             'CELIACO', 'INDIVIDUAL')),
    observacion      VARCHAR(300)
);

-- Alertas alimentarias (alergias, intolerancias, rechazos) de cada cama enviada
CREATE TABLE IF NOT EXISTS envio_planilla_alerta (
    envio_cama_id    BIGINT NOT NULL REFERENCES envio_planilla_cama(id) ON DELETE CASCADE,
    orden            INTEGER NOT NULL,
    alimento_id      BIGINT NOT NULL,
    alimento_nombre  VARCHAR(100) NOT NULL,
    tipo             VARCHAR(30) NOT NULL
                     CHECK (tipo IN ('ACEPTADO', 'RECHAZO', 'ALERGIA', 'INTOLERANCIA')),
    PRIMARY KEY (envio_cama_id, orden)
);

CREATE INDEX IF NOT EXISTS idx_envio_planilla_fecha ON envio_planilla(fecha, turno);
CREATE INDEX IF NOT EXISTS idx_envio_planilla_cama_envio ON envio_planilla_cama(envio_id);
