package com.utn.tpfinal.dtos.cocina;

import com.utn.tpfinal.enums.EstadoCama;
import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TipoRegimen;

import java.util.List;

// Una fila de la planilla de cocina (RF06): una cama con el régimen que hay que entregarle.
// Solo lleva lo que la cocina necesita para producir y rotular: nada de diagnóstico ni evoluciones.
public record PlanillaCamaDTO(
        Long camaId,
        String camaNumero,
        int piso,
        Sector sector,
        EstadoCama estado,
        Long pacienteId,          // null si la cama está vacía
        String pacienteNombre,    // "Apellido, Nombre"
        TipoRegimen tipoRegimen,  // null si el paciente todavía no tiene régimen indicado
        List<AlertaAlimentariaDTO> alertas,  // alergias, intolerancias y rechazos (columna Preferencias)
        String observacion   // nota libre del nutricionista para cocina/camareros (columna Observaciones)
) {
}
