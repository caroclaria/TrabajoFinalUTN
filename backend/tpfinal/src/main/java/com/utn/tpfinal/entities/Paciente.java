package com.utn.tpfinal.entities;

import com.utn.tpfinal.enums.TipoRegimen;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "paciente")
@Getter
@Setter
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, length = 100)
    private String apellido;

    // Diagnóstico médico de base (RF03)
    @Column(name = "diagnostico_base", columnDefinition = "TEXT")
    private String diagnosticoBase;

    // 1 a 1: al guardar el paciente por primera vez, JPA guarda también su historia clínica
    @OneToOne(cascade = CascadeType.PERSIST, optional = false)
    @JoinColumn(name = "historia_clinica_id", nullable = false, unique = true)
    private HistoriaClinica historiaClinica;

    @Column(name = "fecha_ingreso", nullable = false)
    private LocalDate fechaIngreso;

    // null mientras el paciente sigue internado
    @Column(name = "fecha_alta")
    private LocalDate fechaAlta;

    // Régimen dietoterápico indicado por el nutricionista (RF04/RF05).
    // null hasta que se le indique uno. Define qué menú le corresponde al paciente.
    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_regimen", length = 30)
    private TipoRegimen tipoRegimen;

    // Nota libre del nutricionista para cocina y camareros (RF06), ej: "cortar la carne", "sin gelatina roja".
    // Se ve en la planilla de cocina y en el PDF. null si no hay ninguna.
    @Column(name = "observacion_cocina", length = 300)
    private String observacionCocina;
}
