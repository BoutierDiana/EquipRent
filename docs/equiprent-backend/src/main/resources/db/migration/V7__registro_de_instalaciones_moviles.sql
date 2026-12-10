CREATE TABLE equiprent.dispositivo_movil (
    dispositivo_id varchar(64) PRIMARY KEY,
    primera_actividad timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Para las instalaciones anteriores se conserva la primera actividad conocida.
INSERT INTO equiprent.dispositivo_movil (dispositivo_id, primera_actividad)
SELECT dispositivo_id, min(fecha)
FROM equiprent.cambio_dispositivo
GROUP BY dispositivo_id;
