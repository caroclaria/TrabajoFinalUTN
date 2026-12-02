package com.utn.tpfinal.repositories;

import com.utn.tpfinal.entities.Alimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AlimentoRepository extends JpaRepository<Alimento, Long> {

    boolean existsByNombreIgnoreCase(String nombre);

    Optional<Alimento> findByNombreIgnoreCase(String nombre);

    List<Alimento> findAllByOrderByNombreAsc();

    // Alimentos que son ingrediente de al menos un plato que figura en algún menú.
    // Son los únicos sobre los que tiene sentido registrar una preferencia: el matching
    // cruza las preferencias contra los ingredientes del menú del día.
    @Query("""
            SELECT DISTINCT a FROM Menu m
            JOIN m.platos p
            JOIN p.ingredientes i
            JOIN i.alimento a
            ORDER BY a.nombre
            """)
    List<Alimento> findUsadosEnMenus();

    @Query("""
            SELECT CASE WHEN COUNT(m) > 0 THEN true ELSE false END FROM Menu m
            JOIN m.platos p
            JOIN p.ingredientes i
            WHERE i.alimento.id = :alimentoId
            """)
    boolean estaEnAlgunMenu(@Param("alimentoId") Long alimentoId);
}
