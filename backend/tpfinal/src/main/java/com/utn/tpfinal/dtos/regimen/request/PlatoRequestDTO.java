package com.utn.tpfinal.dtos.regimen.request;

import com.utn.tpfinal.enums.CategoriaPlato;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PlatoRequestDTO(
        @NotBlank(message = "El nombre no puede estar vacío")
        @Size(max = 100, message = "El nombre admite hasta 100 caracteres")
        String nombre,

        // Opcional: entrada, principal o postre (ordena el plato dentro del menú)
        CategoriaPlato categoria,


        @NotEmpty(message = "Debe tener al menos un ingrediente")
        List<@Valid IngredienteRequestDTO> ingredientes) {
}
