package com.equiprent.mantenimiento.infrastructure.adapter.out.persistence.repository;

import com.equiprent.mantenimiento.domain.model.Mantenimiento;
import com.equiprent.mantenimiento.domain.port.out.MantenimientoRepositoryPort;
import com.equiprent.mantenimiento.infrastructure.adapter.out.persistence.entity.MantenimientoJpaEntity;
import com.equiprent.mantenimiento.infrastructure.adapter.out.persistence.mapper.MantenimientoPersistenceMapper;
import com.equiprent.unidadequipo.infrastructure.adapter.out.persistence.entity.UnidadEquipoJpaEntity;
import com.equiprent.unidadequipo.infrastructure.adapter.out.persistence.repository.SpringDataUnidadEquipoRepository;
import org.springframework.stereotype.Component;
import com.equiprent.shared.security.DispositivoActual;
import com.equiprent.mantenimiento.domain.exception.MantenimientoNoEncontradoException;

import java.util.List;
import java.util.Optional;

@Component
public class MantenimientoPersistenceAdapter implements MantenimientoRepositoryPort {

    private final SpringDataMantenimientoRepository repository;
    private final SpringDataUnidadEquipoRepository unidadEquipoRepository;
    private final DispositivoActual dispositivo;

    public MantenimientoPersistenceAdapter(SpringDataMantenimientoRepository repository,
                                           SpringDataUnidadEquipoRepository unidadEquipoRepository,
                                           DispositivoActual dispositivo) {
        this.repository = repository;
        this.unidadEquipoRepository = unidadEquipoRepository;
        this.dispositivo = dispositivo;
    }

    @Override
    public Mantenimiento guardar(Mantenimiento domain) {
        if (domain.getDanoId() != null && dispositivo.id().isPresent()) {
            throw new IllegalArgumentException("La app móvil registra órdenes sin un daño externo");
        }
        // Se obtiene una referencia diferida sin consultar la base completa (lazy reference)
        UnidadEquipoJpaEntity padreRef = unidadEquipoRepository.getReferenceById(domain.getUnidadEquipoId());
        MantenimientoJpaEntity jpaEntity = MantenimientoPersistenceMapper.toJpaEntity(domain, padreRef);
        // Con id -> UPDATE (incluido el cambio de unidad_equipo_id); sin id -> INSERT.
        MantenimientoJpaEntity saved = repository.saveAndFlush(jpaEntity);
        dispositivo.registrar("mantenimiento", saved.getId(), domain.getId() == null ? "ALTA" : "EDICION",
                domain.getEstado().name());
        return MantenimientoPersistenceMapper.toDomain(saved);
    }

    @Override
    public Optional<Mantenimiento> buscarPorId(Long id) {
        return buscarVisible(id).map(MantenimientoPersistenceMapper::toDomain);
    }

    private Optional<MantenimientoJpaEntity> buscarVisible(Long id) {
        var instalacion = dispositivo.id();
        return instalacion.isPresent() ? repository.findByIdAndUnidadEquipo_DispositivoId(id, instalacion.get())
                : repository.findById(id);
    }

    @Override
    public List<Mantenimiento> listarPorUnidadEquipoId(Long unidadEquipoId) {
        return dispositivo.id().map(id -> repository.findByUnidadEquipo_IdAndUnidadEquipo_DispositivoId(unidadEquipoId, id))
                .orElseGet(() -> repository.findByUnidadEquipo_Id(unidadEquipoId)).stream()
                .map(MantenimientoPersistenceMapper::toDomain)
                .toList();
    }

    @Override
    public List<Mantenimiento> listarTodos() {
        return dispositivo.id().map(repository::findByUnidadEquipo_DispositivoIdOrderByFechaIngresoDesc)
                .orElseGet(repository::findAllByOrderByFechaIngresoDesc).stream()
                .map(MantenimientoPersistenceMapper::toDomain)
                .toList();
    }

    @Override
    public boolean existePorId(Long id) {
        return buscarVisible(id).isPresent();
    }

    @Override
    public void eliminarPorId(Long id) {
        var orden = buscarVisible(id).orElseThrow(() -> new MantenimientoNoEncontradoException(id));
        repository.delete(orden);
        repository.flush();
        dispositivo.registrar("mantenimiento", id, "BAJA", orden.getEstado());
    }
}
