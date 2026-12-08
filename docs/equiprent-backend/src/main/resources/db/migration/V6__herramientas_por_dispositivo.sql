ALTER TABLE equiprent.unidad_equipo ADD COLUMN dispositivo_id varchar(64);
CREATE INDEX ix_unidad_equipo_dispositivo ON equiprent.unidad_equipo (dispositivo_id, unidad_equipo_id)
    WHERE dispositivo_id IS NOT NULL;

CREATE TABLE equiprent.cambio_dispositivo (
    cambio_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dispositivo_id varchar(64) NOT NULL,
    fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    entidad varchar(30) NOT NULL,
    registro_id bigint NOT NULL,
    accion varchar(12) NOT NULL CHECK (accion IN ('ALTA', 'EDICION', 'BAJA')),
    referencia text
);
CREATE INDEX ix_cambio_por_dispositivo ON equiprent.cambio_dispositivo (dispositivo_id, cambio_id);
