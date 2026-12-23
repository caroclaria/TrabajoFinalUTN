package com.utn.tpfinal.controllers;

import com.utn.tpfinal.dtos.cocina.ComidaCocinaDTO;
import com.utn.tpfinal.dtos.cocina.EnvioPlanillaRequestDTO;
import com.utn.tpfinal.dtos.cocina.EnvioResumenDTO;
import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.dtos.cocina.RegistroComidaDTO;
import com.utn.tpfinal.dtos.cocina.TotalizacionesDTO;
import com.utn.tpfinal.enums.TurnoComida;
import com.utn.tpfinal.services.CocinaService;
import com.utn.tpfinal.services.EnvioPlanillaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

// Módulo de cocina (RF06)
@RestController
@RequestMapping("/api/cocina")
@RequiredArgsConstructor
public class CocinaController {

    private final CocinaService cocinaService;
    private final EnvioPlanillaService envioPlanillaService;

    // Planilla de prescripción de regímenes EN VIVO: todas las camas con el régimen y las alertas de su paciente.
    // Es la que trabaja nutrición. El frontend la agrupa por sector.
    @GetMapping("/planilla")
    public List<PlanillaCamaDTO> planilla() {
        return cocinaService.planilla();
    }

    // Envía a cocina la planilla de un sector para una comida de hoy (solo nutricionistas).
    // POST /api/cocina/envios  {"sector": "PEDIATRIA", "turno": "ALMUERZO"}
    @PostMapping("/envios")
    public ResponseEntity<EnvioResumenDTO> enviar(@Valid @RequestBody EnvioPlanillaRequestDTO dto,
                                                  Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(envioPlanillaService.enviar(dto, authentication.getName()));
    }

    // Planillas enviadas para una comida (lo que ve cocina) y sectores pendientes.
    // GET /api/cocina/comidas?turno=ALMUERZO&fecha=2026-12-03   (sin fecha = hoy)
    @GetMapping("/comidas")
    public ComidaCocinaDTO comida(@RequestParam("turno") TurnoComida turno,
                                  @RequestParam(value = "fecha", required = false)
                                  @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return envioPlanillaService.comida(fecha, turno);
    }

    // Totales de raciones por piso y régimen para cada comida del día
    // GET /api/cocina/totalizaciones?fecha=2026-12-03   (sin fecha = hoy)
    @GetMapping("/totalizaciones")
    public TotalizacionesDTO totalizaciones(@RequestParam(value = "fecha", required = false)
                                            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return envioPlanillaService.totalizaciones(fecha);
    }

    // Registro de planillas enviadas: una entrada por día y comida, para volver a ver su PDF.
    // GET /api/cocina/registros?desde=2026-11-01&hasta=2026-12-03   (sin fechas = últimos 30 días)
    @GetMapping("/registros")
    public List<RegistroComidaDTO> registros(@RequestParam(value = "desde", required = false)
                                             @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
                                             @RequestParam(value = "hasta", required = false)
                                             @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return envioPlanillaService.registros(desde, hasta);
    }
}
