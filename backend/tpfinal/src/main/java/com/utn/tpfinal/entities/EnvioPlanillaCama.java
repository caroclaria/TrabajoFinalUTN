package com.utn.tpfinal.entities;

import com.utn.tpfinal.enums.EstadoCama;
import com.utn.tpfinal.enums.TipoRegimen;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.Immutable;

import java.util.ArrayList;
import java.util.List;

// Una fila de la planilla tal como estaba en el momento del envío.
// Guarda copias (número de cama, nombre, régimen...) y no referencias: si después el paciente cambia de
// régimen, de cama o recibe el alta, lo enviado a cocina para esa comida no cambia.
@Entity
@Table(name = "envio_planilla_cama")
@Immutable
@Getter
@Setter
public class EnvioPlanillaCama {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "envio_id", nullable = false, updatable = false)
    private EnvioPlanilla envio;

    @Column(name = "cama_id", nullable = false, updatable = false)
    private Long camaId;

    @Column(name = "cama_numero", nullable = false, updatable = false, length = 20)
    private String camaNumero;

    @Column(nullable = false, updatable = false)
    private int piso;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    private EstadoCama estado;

    @Column(name = "paciente_id", updatable = false)
    private Long pacienteId;            // null si la cama estaba vacía

    @Column(name = "paciente_nombre", updatable = false, length = 210)
    private String pacienteNombre;      // "Apellido, Nombre"

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_regimen", updatable = false, length = 30)
    private TipoRegimen tipoRegimen;

    @Column(updatable = false, length = 300)
    private String observacion;

    // Alergias, intolerancias y rechazos del paciente al momento del envío (ya ordenadas por gravedad)
    @ElementCollection
    @CollectionTable(name = "envio_planilla_alerta", joinColumns = @JoinColumn(name = "envio_cama_id"))
    @OrderColumn(name = "orden")
    @BatchSize(size = 100)
    private List<AlertaEnviada> alertas = new ArrayList<>();
}
