package com.utn.tpfinal.services;

import com.utn.tpfinal.dtos.cocina.AlertaAlimentariaDTO;
import com.utn.tpfinal.dtos.cocina.ComidaCocinaDTO;
import com.utn.tpfinal.dtos.cocina.EnvioPlanillaRequestDTO;
import com.utn.tpfinal.dtos.cocina.EnvioResumenDTO;
import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.dtos.cocina.TotalizacionComidaDTO;
import com.utn.tpfinal.dtos.cocina.TotalizacionesDTO;
import com.utn.tpfinal.entities.EnvioPlanilla;
import com.utn.tpfinal.entities.EnvioPlanillaCama;
import com.utn.tpfinal.entities.Nutricionista;
import com.utn.tpfinal.enums.EstadoCama;
import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TipoPreferencia;
import com.utn.tpfinal.enums.TipoRegimen;
import com.utn.tpfinal.enums.TurnoComida;
import com.utn.tpfinal.exceptions.ConflictoException;
import com.utn.tpfinal.repositories.CamaRepository;
import com.utn.tpfinal.repositories.EnvioPlanillaRepository;
import com.utn.tpfinal.repositories.NutricionistaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Pruebas del envío de la planilla a cocina por comida y de las totalizaciones (RF06)
class EnvioPlanillaServiceTest {

    // 3/12/2026 a las 22:30 en Argentina = 4/12 01:30 en UTC: la fecha del envío debe ser el 3/12
    private static final ZoneId ARGENTINA = ZoneId.of("America/Argentina/Buenos_Aires");
    private static final Instant AHORA = Instant.parse("2026-12-04T01:30:00Z");
    private static final LocalDate HOY = LocalDate.of(2026, 12, 3);

    private EnvioPlanillaRepository envioRepository;
    private CamaRepository camaRepository;
    private NutricionistaRepository nutricionistaRepository;
    private CocinaService cocinaService;
    private EnvioPlanillaService service;

    @BeforeEach
    void preparar() {
        envioRepository = mock(EnvioPlanillaRepository.class);
        camaRepository = mock(CamaRepository.class);
        nutricionistaRepository = mock(NutricionistaRepository.class);
        cocinaService = mock(CocinaService.class);
        service = new EnvioPlanillaService(envioRepository, camaRepository, nutricionistaRepository, cocinaService,
                Clock.fixed(AHORA, ARGENTINA));
        when(envioRepository.save(any(EnvioPlanilla.class))).thenAnswer(inv -> inv.getArgument(0));
        when(nutricionistaRepository.findByUsername("lperez")).thenReturn(Optional.of(nutricionista()));
        when(camaRepository.findSectoresConCamas()).thenReturn(List.of(Sector.PEDIATRIA, Sector.CLINICA));
    }

    private static Nutricionista nutricionista() {
        Nutricionista n = new Nutricionista();
        n.setNombre("Laura");
        n.setApellido("Pérez");
        n.setMatricula("MP-1234");
        return n;
    }

    private static PlanillaCamaDTO fila(Long camaId, String numero, int piso, Sector sector, Long pacienteId,
                                        TipoRegimen regimen, List<AlertaAlimentariaDTO> alertas) {
        return new PlanillaCamaDTO(camaId, numero, piso, sector,
                pacienteId == null ? EstadoCama.DISPONIBLE : EstadoCama.OCUPADA, pacienteId,
                pacienteId == null ? null : "Paciente, " + numero, regimen, alertas, null);
    }

    private static EnvioPlanilla envio(TurnoComida turno, Sector sector, EnvioPlanillaCama... camas) {
        EnvioPlanilla e = new EnvioPlanilla();
        e.setFecha(HOY);
        e.setTurno(turno);
        e.setSector(sector);
        e.setFechaHoraEnvio(LocalDateTime.of(HOY, java.time.LocalTime.of(11, 0)));
        e.setNutricionista(nutricionista());
        for (EnvioPlanillaCama c : camas) e.agregarCama(c);
        return e;
    }

    private static EnvioPlanillaCama camaEnviada(int piso, Long pacienteId, TipoRegimen regimen) {
        EnvioPlanillaCama c = new EnvioPlanillaCama();
        c.setCamaId(1L);
        c.setCamaNumero("X");
        c.setPiso(piso);
        c.setEstado(pacienteId == null ? EstadoCama.DISPONIBLE : EstadoCama.OCUPADA);
        c.setPacienteId(pacienteId);
        c.setTipoRegimen(regimen);
        return c;
    }

    @Test
    void enviar_guardaLaFotoSoloDelSectorElegido_conFirmaYFechaDeArgentina() {
        AlertaAlimentariaDTO huevo = new AlertaAlimentariaDTO(9L, "Huevo", TipoPreferencia.ALERGIA);
        when(cocinaService.planilla()).thenReturn(List.of(
                fila(1L, "301", 3, Sector.PEDIATRIA, 5L, TipoRegimen.CELIACO, List.of(huevo)),
                fila(2L, "302", 3, Sector.PEDIATRIA, null, null, List.of()),
                fila(3L, "101", 1, Sector.CLINICA, 6L, TipoRegimen.GENERAL, List.of())));

        EnvioResumenDTO r = service.enviar(new EnvioPlanillaRequestDTO(Sector.PEDIATRIA, TurnoComida.ALMUERZO), "lperez");

        ArgumentCaptor<EnvioPlanilla> guardado = ArgumentCaptor.forClass(EnvioPlanilla.class);
        verify(envioRepository).save(guardado.capture());
        EnvioPlanilla e = guardado.getValue();
        assertEquals(HOY, e.getFecha());
        assertEquals(LocalDateTime.of(2026, 12, 3, 22, 30), e.getFechaHoraEnvio());
        assertEquals(2, e.getCamas().size(), "Solo las camas de Pediatría");
        assertEquals("Huevo", e.getCamas().get(0).getAlertas().get(0).getAlimentoNombre());
        assertNull(e.getCamas().get(1).getPacienteId());

        assertEquals("Laura Pérez", r.nutricionista());
        assertEquals(1, r.internados());
    }

    @Test
    void enviar_rechazaSiEseSectorYaSeEnvioParaEsaComida() {
        when(envioRepository.existsByFechaAndTurnoAndSector(HOY, TurnoComida.CENA, Sector.PEDIATRIA)).thenReturn(true);

        assertThrows(ConflictoException.class,
                () -> service.enviar(new EnvioPlanillaRequestDTO(Sector.PEDIATRIA, TurnoComida.CENA), "lperez"));
        verify(envioRepository, never()).save(any());
    }

    @Test
    void enviar_rechazaSiHayPacientesSinRegimen() {
        when(cocinaService.planilla()).thenReturn(List.of(
                fila(1L, "301", 3, Sector.PEDIATRIA, 5L, null, List.of())));

        ConflictoException ex = assertThrows(ConflictoException.class,
                () -> service.enviar(new EnvioPlanillaRequestDTO(Sector.PEDIATRIA, TurnoComida.ALMUERZO), "lperez"));
        assertTrue(ex.getMessage().contains("301"));
        verify(envioRepository, never()).save(any());
    }

    @Test
    void comida_devuelveSoloLoEnviadoParaEseTurno_yLosSectoresPendientes() {
        when(envioRepository.findByFechaConCamas(HOY)).thenReturn(List.of(
                envio(TurnoComida.ALMUERZO, Sector.PEDIATRIA, camaEnviada(3, 5L, TipoRegimen.CELIACO)),
                envio(TurnoComida.CENA, Sector.CLINICA, camaEnviada(1, 6L, TipoRegimen.GENERAL))));

        ComidaCocinaDTO almuerzo = service.comida(null, TurnoComida.ALMUERZO);

        assertEquals(HOY, almuerzo.fecha());
        assertEquals(1, almuerzo.envios().size());
        assertEquals(List.of(Sector.CLINICA), almuerzo.sectoresPendientes());
        assertEquals(1, almuerzo.camas().size());
        assertEquals(Sector.PEDIATRIA, almuerzo.camas().get(0).sector());
    }

    @Test
    void totalizaciones_sumaRacionesPorPisoYRegimen_enCadaComida() {
        when(envioRepository.findByFechaConCamas(HOY)).thenReturn(List.of(
                envio(TurnoComida.ALMUERZO, Sector.PEDIATRIA,
                        camaEnviada(3, 1L, TipoRegimen.GENERAL),
                        camaEnviada(3, 2L, TipoRegimen.GENERAL),
                        camaEnviada(3, 3L, TipoRegimen.CELIACO),
                        camaEnviada(3, null, null)),
                envio(TurnoComida.ALMUERZO, Sector.CLINICA,
                        camaEnviada(1, 4L, TipoRegimen.GENERAL))));

        TotalizacionesDTO t = service.totalizaciones(HOY);

        assertEquals(4, t.comidas().size());
        TotalizacionComidaDTO almuerzo = t.comidas().get(1);
        assertEquals(TurnoComida.ALMUERZO, almuerzo.turno());
        assertEquals(4, almuerzo.total());
        assertEquals(Map.of(TipoRegimen.GENERAL, 3, TipoRegimen.CELIACO, 1), almuerzo.totalPorRegimen());
        assertEquals(List.of(1, 3), almuerzo.pisos().stream().map(p -> p.piso()).toList());
        assertEquals(Map.of(TipoRegimen.GENERAL, 2, TipoRegimen.CELIACO, 1), almuerzo.pisos().get(1).porRegimen());
        assertTrue(almuerzo.sectoresPendientes().isEmpty());

        TotalizacionComidaDTO desayuno = t.comidas().get(0);
        assertEquals(0, desayuno.total());
        assertEquals(List.of(Sector.PEDIATRIA, Sector.CLINICA), desayuno.sectoresPendientes());
    }

    @Test
    void registros_agrupaPorDiaYComida_masRecientePrimero() {
        EnvioPlanilla ayerCena = envio(TurnoComida.CENA, Sector.PEDIATRIA, camaEnviada(3, 1L, TipoRegimen.GENERAL));
        ayerCena.setFecha(HOY.minusDays(1));
        when(envioRepository.findEntreFechasConCamas(HOY.minusDays(30), HOY)).thenReturn(List.of(
                envio(TurnoComida.ALMUERZO, Sector.CLINICA, camaEnviada(1, 4L, TipoRegimen.GENERAL)),
                envio(TurnoComida.ALMUERZO, Sector.PEDIATRIA, camaEnviada(3, 1L, TipoRegimen.GENERAL),
                        camaEnviada(3, 2L, TipoRegimen.CELIACO)),
                ayerCena));

        var registros = service.registros(null, null);

        assertEquals(2, registros.size());
        assertEquals(HOY, registros.get(0).fecha());
        assertEquals(TurnoComida.ALMUERZO, registros.get(0).turno());
        assertEquals(3, registros.get(0).internados());
        assertEquals(List.of(Sector.PEDIATRIA, Sector.CLINICA),
                registros.get(0).envios().stream().map(EnvioResumenDTO::sector).toList());
        assertEquals(HOY.minusDays(1), registros.get(1).fecha());
    }

    @Test
    void registros_rechazaRangoInvertido() {
        assertThrows(IllegalArgumentException.class, () -> service.registros(HOY, HOY.minusDays(1)));
    }
}
