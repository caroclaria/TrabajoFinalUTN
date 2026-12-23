package com.utn.tpfinal.repositories;

import com.utn.tpfinal.entities.EnvioPlanilla;
import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TurnoComida;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface EnvioPlanillaRepository extends JpaRepository<EnvioPlanilla, Long> {

    boolean existsByFechaAndTurnoAndSector(LocalDate fecha, TurnoComida turno, Sector sector);

    // Envíos de un día (todas las comidas), con quién los firmó y sus camas, en una sola consulta
    @Query("""
            select distinct e from EnvioPlanilla e
            join fetch e.nutricionista
            left join fetch e.camas
            where e.fecha = :fecha
            order by e.fechaHoraEnvio
            """)
    List<EnvioPlanilla> findByFechaConCamas(@Param("fecha") LocalDate fecha);

    // Envíos entre dos fechas (inclusive) para la pantalla de registros
    @Query("""
            select distinct e from EnvioPlanilla e
            join fetch e.nutricionista
            left join fetch e.camas
            where e.fecha between :desde and :hasta
            order by e.fecha desc, e.fechaHoraEnvio
            """)
    List<EnvioPlanilla> findEntreFechasConCamas(@Param("desde") LocalDate desde, @Param("hasta") LocalDate hasta);
}
