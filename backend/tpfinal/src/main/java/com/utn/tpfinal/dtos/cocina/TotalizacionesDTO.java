package com.utn.tpfinal.dtos.cocina;

import java.time.LocalDate;
import java.util.List;

// Totalizaciones de un día: una por comida (desayuno, almuerzo, merienda y cena)
public record TotalizacionesDTO(
        LocalDate fecha,
        List<TotalizacionComidaDTO> comidas
) {
}
