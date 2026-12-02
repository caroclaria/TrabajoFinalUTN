package com.utn.tpfinal.dtos.cocina;

import jakarta.validation.constraints.Size;

// Observación para cocina/camareros de un paciente. Vacía o null = se borra la observación.
public record ObservacionCocinaDTO(
        @Size(max = 300, message = "La observación admite hasta 300 caracteres")
        String texto
) {
}
