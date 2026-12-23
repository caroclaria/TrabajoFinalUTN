package com.utn.tpfinal.entities;

import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TurnoComida;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Immutable;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// Envío de la planilla de un sector a cocina para una comida del día (RF06).
// Cuando la nutricionista aprieta "Enviar a cocina" se guarda una FOTO de la planilla de ese sector
// (camas, pacientes, régimen, alertas y observaciones): eso es lo que ve cocina y de ahí salen las
// totalizaciones. Una vez enviado queda cerrado: @Immutable + UNIQUE (fecha, turno, sector) en la base.
@Entity
@Table(name = "envio_planilla",
        uniqueConstraints = @UniqueConstraint(columnNames = {"fecha", "turno", "sector"}))
@Immutable
@Getter
@Setter
public class EnvioPlanilla {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private LocalDate fecha;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    private TurnoComida turno;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 30)
    private Sector sector;

    @Column(name = "fecha_hora_envio", nullable = false, updatable = false)
    private LocalDateTime fechaHoraEnvio;

    // "Firma" de quien envió la planilla
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "nutricionista_id", nullable = false, updatable = false)
    private Nutricionista nutricionista;

    @OneToMany(mappedBy = "envio", cascade = CascadeType.PERSIST)
    @OrderBy("piso ASC, id ASC")
    private List<EnvioPlanillaCama> camas = new ArrayList<>();

    public void agregarCama(EnvioPlanillaCama cama) {
        cama.setEnvio(this);
        camas.add(cama);
    }
}
