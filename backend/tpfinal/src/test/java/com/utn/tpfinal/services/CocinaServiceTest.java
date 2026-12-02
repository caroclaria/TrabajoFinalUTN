package com.utn.tpfinal.services;

import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.entities.Alimento;
import com.utn.tpfinal.entities.Cama;
import com.utn.tpfinal.entities.Paciente;
import com.utn.tpfinal.entities.PreferenciaAlimentaria;
import com.utn.tpfinal.enums.EstadoCama;
import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TipoPreferencia;
import com.utn.tpfinal.enums.TipoRegimen;
import com.utn.tpfinal.exceptions.ConflictoException;
import com.utn.tpfinal.repositories.CamaRepository;
import com.utn.tpfinal.repositories.PacienteRepository;
import com.utn.tpfinal.repositories.PreferenciaAlimentariaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

// Pruebas unitarias de la planilla de cocina (RF06)
class CocinaServiceTest {

    private CamaRepository camaRepository;
    private PreferenciaAlimentariaRepository preferenciaRepository;
    private PacienteRepository pacienteRepository;
    private CocinaService cocinaService;

    @BeforeEach
    void preparar() {
        camaRepository = mock(CamaRepository.class);
        preferenciaRepository = mock(PreferenciaAlimentariaRepository.class);
        pacienteRepository = mock(PacienteRepository.class);
        cocinaService = new CocinaService(camaRepository, preferenciaRepository, pacienteRepository);
        when(pacienteRepository.save(any(Paciente.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static Cama cama(Long id, String numero, Paciente p) {
        Cama c = new Cama();
        c.setId(id);
        c.setNumero(numero);
        c.setPiso(3);
        c.setSector(Sector.PEDIATRIA);
        c.setEstado(p == null ? EstadoCama.DISPONIBLE : EstadoCama.OCUPADA);
        c.setPaciente(p);
        return c;
    }

    private static Alimento alimento(String nombre) {
        return new Alimento(nombre);
    }

    @Test
    void planilla_incluyeCamasVacias_yElRegimenConSusAlertasOrdenadasPorGravedad() {
        Paciente p = new Paciente();
        p.setId(5L);
        p.setNombre("Gabriel");
        p.setApellido("Castillo");
        p.setTipoRegimen(TipoRegimen.CELIACO);
        p.setObservacionCocina("Cortar la carne");

        when(camaRepository.findAllByOrderByPisoAscSectorAscNumeroAsc())
                .thenReturn(List.of(cama(1L, "301", null), cama(2L, "302", p)));
        when(preferenciaRepository.findByPacienteIdIn(anyCollection())).thenReturn(List.of(
                new PreferenciaAlimentaria(p, alimento("Tomate"), TipoPreferencia.RECHAZO),
                new PreferenciaAlimentaria(p, alimento("Banana"), TipoPreferencia.ACEPTADO),
                new PreferenciaAlimentaria(p, alimento("Huevo"), TipoPreferencia.ALERGIA)));

        List<PlanillaCamaDTO> planilla = cocinaService.planilla();

        assertEquals(2, planilla.size());

        PlanillaCamaDTO vacia = planilla.get(0);
        assertNull(vacia.pacienteId());
        assertNull(vacia.tipoRegimen());
        assertTrue(vacia.alertas().isEmpty());

        PlanillaCamaDTO ocupada = planilla.get(1);
        assertEquals("Castillo, Gabriel", ocupada.pacienteNombre());
        assertEquals(TipoRegimen.CELIACO, ocupada.tipoRegimen());
        assertEquals("Cortar la carne", ocupada.observacion());
        assertNull(vacia.observacion());
        // ACEPTADO no es una alerta; la alergia va primero
        assertEquals(List.of("Huevo", "Tomate"),
                ocupada.alertas().stream().map(a -> a.alimentoNombre()).toList());
    }

    @Test
    void guardarObservacion_recortaEspacios_yVaciaLaBorra() {
        Paciente p = new Paciente();
        p.setId(7L);
        when(pacienteRepository.findById(7L)).thenReturn(Optional.of(p));

        assertEquals("Sin gelatina roja", cocinaService.guardarObservacion(7L, "  Sin gelatina roja  ").texto());
        assertEquals("Sin gelatina roja", p.getObservacionCocina());

        assertNull(cocinaService.guardarObservacion(7L, "   ").texto());
        assertNull(p.getObservacionCocina());
    }

    @Test
    void guardarObservacion_pacienteConAlta_lanzaConflicto() {
        Paciente p = new Paciente();
        p.setId(8L);
        p.setFechaAlta(LocalDate.now());
        when(pacienteRepository.findById(8L)).thenReturn(Optional.of(p));

        assertThrows(ConflictoException.class, () -> cocinaService.guardarObservacion(8L, "algo"));
    }
}
