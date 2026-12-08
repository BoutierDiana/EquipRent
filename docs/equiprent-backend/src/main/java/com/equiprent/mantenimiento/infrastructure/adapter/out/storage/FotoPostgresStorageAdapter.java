package com.equiprent.mantenimiento.infrastructure.adapter.out.storage;

import com.equiprent.mantenimiento.domain.model.FotoEvidencia;
import com.equiprent.mantenimiento.domain.port.out.FotoStoragePort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import com.equiprent.shared.security.DispositivoActual;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "equiprent.fotos.storage", havingValue = "postgres")
public class FotoPostgresStorageAdapter implements FotoStoragePort {

    private final JdbcTemplate jdbc;
    private final DispositivoActual dispositivo;

    public FotoPostgresStorageAdapter(JdbcTemplate jdbc, DispositivoActual dispositivo) {
        this.jdbc = jdbc;
        this.dispositivo = dispositivo;
    }

    @Override
    @Transactional
    public FotoEvidencia guardar(Long mantenimientoId, byte[] bytes, String extension) {
        String nombre = UUID.randomUUID() + "." + extension;
        FotoEvidencia foto = jdbc.queryForObject("""
                INSERT INTO equiprent.foto_mantenimiento (mantenimiento_id, nombre, contenido)
                VALUES (?, ?, ?)
                RETURNING nombre, octet_length(contenido) AS tamano, subida_en
                """, this::aFoto, mantenimientoId, nombre, bytes);
        dispositivo.registrar("foto_mantenimiento", mantenimientoId, "ALTA", nombre);
        return foto;
    }

    @Override
    public List<FotoEvidencia> listar(Long mantenimientoId) {
        return jdbc.query("""
                SELECT nombre, octet_length(contenido) AS tamano, subida_en
                FROM equiprent.foto_mantenimiento
                WHERE mantenimiento_id = ?
                ORDER BY subida_en DESC, nombre
                """, this::aFoto, mantenimientoId);
    }

    @Override
    public Optional<byte[]> leer(Long mantenimientoId, String filename) {
        return jdbc.queryForList("""
                SELECT contenido FROM equiprent.foto_mantenimiento
                WHERE mantenimiento_id = ? AND nombre = ?
                """, byte[].class, mantenimientoId, filename).stream().findFirst();
    }

    private FotoEvidencia aFoto(ResultSet fila, int indice) throws SQLException {
        String nombre = fila.getString("nombre");
        String tipo = nombre.endsWith(".png") ? "image/png" : "image/jpeg";
        return new FotoEvidencia(nombre, fila.getLong("tamano"), tipo, fila.getTimestamp("subida_en").toInstant());
    }
}
