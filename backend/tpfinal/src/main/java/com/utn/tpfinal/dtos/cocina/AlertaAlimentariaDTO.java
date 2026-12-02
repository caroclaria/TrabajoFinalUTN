package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.TipoPreferencia;

// Advertencia para cocina: un alimento que el paciente no debe recibir (o no come)
public record AlertaAlimentariaDTO(
        Long alimentoId,          // para cruzarlo con los ingredientes del menú del día
        String alimentoNombre,
        TipoPreferencia tipo
) {
}
