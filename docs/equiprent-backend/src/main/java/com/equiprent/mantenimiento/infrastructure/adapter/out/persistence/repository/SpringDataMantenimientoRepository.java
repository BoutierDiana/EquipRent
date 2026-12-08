package com.equiprent.mantenimiento.infrastructure.adapter.out.persistence.repository;

import com.equiprent.mantenimiento.infrastructure.adapter.out.persistence.entity.MantenimientoJpaEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SpringDataMantenimientoRepository extends JpaRepository<MantenimientoJpaEntity, Long> {
    Optional<MantenimientoJpaEntity> findByIdAndUnidadEquipo_DispositivoId(Long id, String dispositivoId);
    List<MantenimientoJpaEntity> findByUnidadEquipo_DispositivoIdOrderByFechaIngresoDesc(String dispositivoId);
    List<MantenimientoJpaEntity> findByUnidadEquipo_IdAndUnidadEquipo_DispositivoId(Long id, String dispositivoId);
    List<MantenimientoJpaEntity> findByUnidadEquipo_Id(Long unidadEquipoId);

    // Listado completo ordenado por ingreso (más reciente primero).
    List<MantenimientoJpaEntity> findAllByOrderByFechaIngresoDesc();
}
