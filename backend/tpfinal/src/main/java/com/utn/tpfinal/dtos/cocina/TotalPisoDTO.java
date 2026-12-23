package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.TipoRegimen;

import java.util.Map;

// Raciones de un piso para una comida, por régimen. Ej: {piso: 3, porRegimen: {GENERAL: 4, CELIACO: 1}, total: 5}
public record TotalPisoDTO(
        int piso,
        Map<TipoRegimen, Integer> porRegimen,
        int total
) {
}
