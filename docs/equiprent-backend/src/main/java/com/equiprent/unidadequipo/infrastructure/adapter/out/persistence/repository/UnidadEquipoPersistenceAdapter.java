package com.equiprent.unidadequipo.infrastructure.adapter.out.persistence.repository;

import com.equiprent.unidadequipo.domain.exception.UnidadEquipoConDependenciasException;
import com.equiprent.unidadequipo.domain.model.UnidadEquipo;
import com.equiprent.unidadequipo.domain.port.out.UnidadEquipoRepositoryPort;
import com.equiprent.unidadequipo.infrastructure.adapter.out.persistence.entity.UnidadEquipoJpaEntity;
import com.equiprent.unidadequipo.infrastructure.adapter.out.persistence.mapper.UnidadEquipoPersistenceMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import com.equiprent.shared.security.DispositivoActual;
import com.equiprent.unidadequipo.domain.exception.UnidadEquipoNoEncontradaException;

import java.util.List;
import java.util.Optional;

@Component
public class UnidadEquipoPersistenceAdapter implements UnidadEquipoRepositoryPort {

    private final SpringDataUnidadEquipoRepository repository;
    private final DispositivoActual dispositivo;

    public UnidadEquipoPersistenceAdapter(SpringDataUnidadEquipoRepository repository, DispositivoActual dispositivo) {
        this.repository = repository;
        this.dispositivo = dispositivo;
    }

    @Override
    public UnidadEquipo guardar(UnidadEquipo domain) {
        UnidadEquipoJpaEntity jpaEntity = UnidadEquipoPersistenceMapper.toJpaEntity(domain);
        if (domain.getId() == null) dispositivo.id().ifPresent(jpaEntity::setDispositivoId);
        // saveAndFlush: si PostgreSQL rechaza el INSERT/UPDATE (FK, CHECK, UNIQUE),
        // el error aparece aquí y no recién al confirmar la transacción.
        UnidadEquipoJpaEntity saved = repository.saveAndFlush(jpaEntity);
        dispositivo.registrar("unidad_equipo", saved.getId(), domain.getId() == null ? "ALTA" : "EDICION",
                saved.getNumeroSerie());
        return UnidadEquipoPersistenceMapper.toDomain(saved);
    }

    @Override
    public Optional<UnidadEquipo> buscarPorId(Long id) {
        return buscarVisible(id).map(UnidadEquipoPersistenceMapper::toDomain);
    }

    private Optional<UnidadEquipoJpaEntity> buscarVisible(Long id) {
        var instalacion = dispositivo.id();
        return instalacion.isPresent() ? repository.findByIdAndDispositivoId(id, instalacion.get())
                : repository.findById(id);
    }

    @Override
    public List<UnidadEquipo> listarTodos() {
        return dispositivo.id().map(repository::findByDispositivoIdOrderByIdDesc)
                .orElseGet(repository::findAll).stream()
                .map(UnidadEquipoPersistenceMapper::toDomain)
                .toList();
    }

    @Override
    public boolean existePorNumeroSerie(String numeroSerie) {
        return repository.existsByNumeroSerie(numeroSerie);
    }

    @Override
    public boolean existePorNumeroSerieEnOtraUnidad(String numeroSerie, Long idExcluido) {
        return repository.existsByNumeroSerieAndIdNot(numeroSerie, idExcluido);
    }

    @Override
    public boolean existePorId(Long id) {
        return buscarVisible(id).isPresent();
    }

    @Override
    public void eliminarPorId(Long id) {
        try {
            var unidad = buscarVisible(id).orElseThrow(() -> new UnidadEquipoNoEncontradaException(id));
            repository.delete(unidad);
            // flush fuerza el DELETE ahora: si hay hijos, la FK ON DELETE RESTRICT falla aquí
            // y el adaptador traduce el error técnico a una excepción del dominio (409).
            repository.flush();
            dispositivo.registrar("unidad_equipo", id, "BAJA", unidad.getNumeroSerie());
        } catch (DataIntegrityViolationException ex) {
            throw new UnidadEquipoConDependenciasException(id);
        }
    }
}
