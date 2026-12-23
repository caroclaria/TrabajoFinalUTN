package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TurnoComida;

import java.time.LocalDate;
import java.util.List;

// Lo que ve cocina para una comida: las planillas que nutrición ya envió y los sectores que faltan
public record ComidaCocinaDTO(
        LocalDate fecha,
        TurnoComida turno,
        List<EnvioResumenDTO> envios,
        List<Sector> sectoresPendientes,
        List<PlanillaCamaDTO> camas       // filas de los sectores enviados, tal como se enviaron
) {
}
