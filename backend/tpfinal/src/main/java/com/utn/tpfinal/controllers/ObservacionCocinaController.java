package com.utn.tpfinal.controllers;

import com.utn.tpfinal.dtos.cocina.ObservacionCocinaDTO;
import com.utn.tpfinal.services.CocinaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Observación del paciente para cocina y camareros (RF06).
// Cuelga de /api/pacientes, así que solo nutrición y administración pueden escribirla;
// cocina la lee a través de la planilla (/api/cocina/planilla).
@RestController
@RequestMapping("/api/pacientes/{pacienteId}/observacion-cocina")
@RequiredArgsConstructor
public class ObservacionCocinaController {

    private final CocinaService cocinaService;

    // PUT /api/pacientes/5/observacion-cocina  con body {"texto": "Cortar la carne"}
    @PutMapping
    public ObservacionCocinaDTO guardar(@PathVariable("pacienteId") Long pacienteId,
                                        @Valid @RequestBody ObservacionCocinaDTO dto) {
        return cocinaService.guardarObservacion(pacienteId, dto.texto());
    }
}
