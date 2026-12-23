package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.TurnoComida;

import java.time.LocalDate;
import java.util.List;

// Una entrada del registro de planillas: lo que se envió a cocina para una comida de un día
public record RegistroComidaDTO(
        LocalDate fecha,
        TurnoComida turno,
        List<EnvioResumenDTO> envios,   // un envío por sector, con hora y firma
        int internados
) {
}
