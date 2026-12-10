package com.equiprent.shared.security;

import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class DispositivoActual {
    private final JdbcTemplate jdbc;

    public DispositivoActual(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void registrarInstalacion(String dispositivoId) {
        jdbc.update("""
                INSERT INTO equiprent.dispositivo_movil (dispositivo_id) VALUES (?)
                ON CONFLICT (dispositivo_id) DO NOTHING
                """, dispositivoId);
    }

    public Optional<String> id() {
        var autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion instanceof JwtAuthenticationToken jwt && jwt.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("SCOPE_dispositivo"))) {
            return Optional.of(jwt.getToken().getSubject());
        }
        return Optional.empty();
    }

    // Los adaptadores llaman a este método dentro de la misma transacción que el cambio.
    public void registrar(String entidad, long registroId, String accion, String referencia) {
        id().ifPresent(id -> jdbc.update("""
                INSERT INTO equiprent.cambio_dispositivo (dispositivo_id, entidad, registro_id, accion, referencia)
                VALUES (?, ?, ?, ?, ?)
                """, id, entidad, registroId, accion, referencia));
    }
}
