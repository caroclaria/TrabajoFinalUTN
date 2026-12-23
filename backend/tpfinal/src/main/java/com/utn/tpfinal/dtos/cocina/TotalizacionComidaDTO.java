package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TipoRegimen;
import com.utn.tpfinal.enums.TurnoComida;

import java.util.List;
import java.util.Map;

// Totalización de una comida: raciones por piso y régimen, sumando solo las planillas ya enviadas
public record TotalizacionComidaDTO(
        TurnoComida turno,
        List<EnvioResumenDTO> envios,
        List<Sector> sectoresPendientes,
        List<TotalPisoDTO> pisos,
        Map<TipoRegimen, Integer> totalPorRegimen,
        int total
) {
}
