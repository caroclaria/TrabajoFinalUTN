package com.utn.tpfinal.controllers;

import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.services.CocinaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Módulo de cocina (RF06)
@RestController
@RequestMapping("/api/cocina")
@RequiredArgsConstructor
public class CocinaController {

    private final CocinaService cocinaService;

    // Planilla de prescripción de regímenes: todas las camas con el régimen y las alertas de su paciente.
    // El frontend la agrupa por sector.
    @GetMapping("/planilla")
    public List<PlanillaCamaDTO> planilla() {
        return cocinaService.planilla();
    }
}
