package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TurnoComida;
import jakarta.validation.constraints.NotNull;

// POST /api/cocina/envios  {"sector": "PEDIATRIA", "turno": "ALMUERZO"}
// La fecha no viene en el body: siempre es "hoy" según el servidor.
public record EnvioPlanillaRequestDTO(
        @NotNull(message = "El sector es obligatorio") Sector sector,
        @NotNull(message = "La comida es obligatoria") TurnoComida turno
) {
}
