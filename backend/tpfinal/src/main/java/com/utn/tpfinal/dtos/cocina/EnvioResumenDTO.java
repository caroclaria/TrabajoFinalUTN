package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TurnoComida;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Qué sector se envió a cocina, para qué comida, cuándo y quién lo firmó
public record EnvioResumenDTO(
        Long id,
        LocalDate fecha,
        TurnoComida turno,
        Sector sector,
        LocalDateTime fechaHoraEnvio,
        String nutricionista,     // "Nombre Apellido"
        String matricula,
        int internados
) {
}
