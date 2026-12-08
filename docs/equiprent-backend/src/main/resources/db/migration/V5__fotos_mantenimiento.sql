CREATE TABLE equiprent.foto_mantenimiento (
    mantenimiento_id BIGINT NOT NULL REFERENCES equiprent.mantenimiento (mantenimiento_id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    contenido BYTEA NOT NULL CHECK (octet_length(contenido) BETWEEN 1 AND 4000000),
    subida_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (mantenimiento_id, nombre)
);
