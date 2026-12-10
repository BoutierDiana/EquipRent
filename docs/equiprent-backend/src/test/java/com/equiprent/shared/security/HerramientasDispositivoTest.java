package com.equiprent.shared.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "equiprent.security.required=true")
@AutoConfigureMockMvc
@Transactional
class HerramientasDispositivoTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;

    JsonNode sesion(Map<String, String> datos) throws Exception {
        var respuesta = mvc.perform(post("/api/auth/dispositivo").contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(datos)))
                .andExpect(status().isOk()).andReturn().getResponse();
        return json.readTree(respuesta.getContentAsByteArray());
    }

    @Test
    void mismaInstalacionRecuperaHerramientasYRegistraCambiosEnLaMismaTransaccion() throws Exception {
        var primera = sesion(Map.of());
        var otra = sesion(Map.of());
        var renovada = sesion(Map.of("claveInstalacion", primera.get("claveInstalacion").asText()));
        String dispositivo = primera.get("dispositivoId").asText();
        assertThat(renovada.get("dispositivoId").asText()).isEqualTo(dispositivo);
        assertThat(otra.get("dispositivoId").asText()).isNotEqualTo(dispositivo);
        assertThat(db.queryForObject("SELECT count(*) FROM equiprent.dispositivo_movil WHERE dispositivo_id IN (?, ?)",
                Long.class, dispositivo, otra.get("dispositivoId").asText())).isEqualTo(2L);
        assertThat(db.queryForObject("SELECT count(*) FROM equiprent.cambio_dispositivo WHERE dispositivo_id = ?",
                Long.class, dispositivo)).isZero();
        String token = "Bearer " + renovada.get("accessToken").asText();
        String serie = "TEST-" + UUID.randomUUID();
        String ruta = "/api/unidades-equipo";
        var datos = json.createObjectNode().put("equipoId", 1).put("numeroSerie", serie)
                .put("estadoOperativo", "DISPONIBLE").put("metricaUsoAcumulada", 0);
        var respuesta = mvc.perform(post(ruta).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(datos)))
                .andExpect(status().isCreated()).andReturn().getResponse();
        long unidad = json.readTree(respuesta.getContentAsByteArray()).get("id").asLong();
        mvc.perform(get(ruta).header("Authorization", "Bearer " + otra.get("accessToken").asText()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(put(ruta + "/" + unidad).header("Authorization", token).contentType(APPLICATION_JSON)
                        .content(json.writeValueAsBytes(datos.put("notasEstado", "Revisada"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.notasEstado").value("Revisada"));
        assertThat(db.queryForObject("SELECT dispositivo_id FROM equiprent.unidad_equipo WHERE unidad_equipo_id=?",
                String.class, unidad)).isEqualTo(dispositivo);
        assertThat(db.queryForList("SELECT accion FROM equiprent.cambio_dispositivo WHERE dispositivo_id=? ORDER BY cambio_id",
                String.class, dispositivo)).containsExactly("ALTA", "EDICION");
    }
}
