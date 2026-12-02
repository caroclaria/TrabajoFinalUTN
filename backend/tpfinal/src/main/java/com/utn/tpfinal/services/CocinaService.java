package com.utn.tpfinal.services;

import com.utn.tpfinal.dtos.cocina.AlertaAlimentariaDTO;
import com.utn.tpfinal.dtos.cocina.ObservacionCocinaDTO;
import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.entities.Cama;
import com.utn.tpfinal.entities.Paciente;
import com.utn.tpfinal.entities.PreferenciaAlimentaria;
import com.utn.tpfinal.enums.TipoPreferencia;
import com.utn.tpfinal.exceptions.ConflictoException;
import com.utn.tpfinal.exceptions.RecursoNoEncontradoException;
import com.utn.tpfinal.repositories.CamaRepository;
import com.utn.tpfinal.repositories.PacienteRepository;
import com.utn.tpfinal.repositories.PreferenciaAlimentariaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

// Módulo de cocina (RF06): planilla de prescripción de regímenes por sector.
// Devuelve TODAS las camas (también las vacías, como la planilla en papel) con el régimen
// del paciente que la ocupa y sus advertencias alimentarias.
@Service
@RequiredArgsConstructor
public class CocinaService {

    private final CamaRepository camaRepository;
    private final PreferenciaAlimentariaRepository preferenciaRepository;
    private final PacienteRepository pacienteRepository;

    @Transactional(readOnly = true)
    public List<PlanillaCamaDTO> planilla() {
        List<Cama> camas = camaRepository.findAllByOrderByPisoAscSectorAscNumeroAsc();

        // Preferencias de todos los pacientes internados en una sola consulta
        List<Long> pacienteIds = camas.stream()
                .map(Cama::getPaciente)
                .filter(Objects::nonNull)
                .map(Paciente::getId)
                .toList();
        Map<Long, List<PreferenciaAlimentaria>> prefsPorPaciente = pacienteIds.isEmpty()
                ? Map.of()
                : preferenciaRepository.findByPacienteIdIn(pacienteIds).stream()
                        .collect(Collectors.groupingBy(p -> p.getPaciente().getId()));

        return camas.stream()
                .map(c -> aDto(c, prefsPorPaciente))
                .toList();
    }

    // Guarda (o borra, si viene vacía) la observación del paciente para cocina y camareros
    @Transactional
    public ObservacionCocinaDTO guardarObservacion(Long pacienteId, String texto) {
        Paciente paciente = pacienteRepository.findById(pacienteId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Paciente no encontrado con id " + pacienteId));
        if (paciente.getFechaAlta() != null) {
            throw new ConflictoException("El paciente tiene el alta registrada: no se pueden cargar observaciones");
        }
        String limpio = texto == null || texto.isBlank() ? null : texto.trim();
        paciente.setObservacionCocina(limpio);
        pacienteRepository.save(paciente);
        return new ObservacionCocinaDTO(limpio);
    }

    private PlanillaCamaDTO aDto(Cama cama, Map<Long, List<PreferenciaAlimentaria>> prefsPorPaciente) {
        Paciente p = cama.getPaciente();
        if (p == null) {
            return new PlanillaCamaDTO(cama.getId(), cama.getNumero(), cama.getPiso(), cama.getSector(),
                    cama.getEstado(), null, null, null, List.of(), null);
        }
        // ACEPTADO no es una advertencia; el resto se ordena de más grave a menos grave
        List<AlertaAlimentariaDTO> alertas = prefsPorPaciente.getOrDefault(p.getId(), List.of()).stream()
                .filter(pref -> pref.getTipo() != TipoPreferencia.ACEPTADO)
                .sorted(Comparator.comparingInt(pref -> gravedad(pref.getTipo())))
                .map(pref -> new AlertaAlimentariaDTO(pref.getAlimento().getId(), pref.getAlimento().getNombre(),
                        pref.getTipo()))
                .toList();
        return new PlanillaCamaDTO(cama.getId(), cama.getNumero(), cama.getPiso(), cama.getSector(),
                cama.getEstado(), p.getId(), p.getApellido() + ", " + p.getNombre(), p.getTipoRegimen(), alertas,
                p.getObservacionCocina());
    }

    private static int gravedad(TipoPreferencia tipo) {
        return switch (tipo) {
            case ALERGIA -> 0;
            case INTOLERANCIA -> 1;
            case RECHAZO -> 2;
            case ACEPTADO -> 3;
        };
    }
}
