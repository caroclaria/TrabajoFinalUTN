package com.utn.tpfinal.dtos.regimen.response;

import com.utn.tpfinal.enums.CategoriaPlato;

import java.util.List;

public record PlatoResponseDTO(
        Long id,
        String nombre,
        CategoriaPlato categoria,
        List<IngredienteResponseDTO> ingredientes) {
}
