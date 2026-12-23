package com.utn.tpfinal.entities;

import com.utn.tpfinal.enums.TipoPreferencia;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

// Copia de una alerta alimentaria dentro de una planilla enviada a cocina
@Embeddable
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class AlertaEnviada {

    @Column(name = "alimento_id", nullable = false)
    private Long alimentoId;

    @Column(name = "alimento_nombre", nullable = false, length = 100)
    private String alimentoNombre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoPreferencia tipo;
}
