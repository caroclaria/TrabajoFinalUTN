package com.utn.tpfinal.services;

import com.utn.tpfinal.dtos.cocina.AlertaAlimentariaDTO;
import com.utn.tpfinal.dtos.cocina.ComidaCocinaDTO;
import com.utn.tpfinal.dtos.cocina.EnvioPlanillaRequestDTO;
import com.utn.tpfinal.dtos.cocina.EnvioResumenDTO;
import com.utn.tpfinal.dtos.cocina.PlanillaCamaDTO;
import com.utn.tpfinal.dtos.cocina.RegistroComidaDTO;
import com.utn.tpfinal.dtos.cocina.TotalPisoDTO;
import com.utn.tpfinal.dtos.cocina.TotalizacionComidaDTO;
import com.utn.tpfinal.dtos.cocina.TotalizacionesDTO;
import com.utn.tpfinal.entities.AlertaEnviada;
import com.utn.tpfinal.entities.EnvioPlanilla;
import com.utn.tpfinal.entities.EnvioPlanillaCama;
import com.utn.tpfinal.entities.Nutricionista;
import com.utn.tpfinal.enums.Sector;
import com.utn.tpfinal.enums.TipoRegimen;
import com.utn.tpfinal.enums.TurnoComida;
import com.utn.tpfinal.exceptions.ConflictoException;
import com.utn.tpfinal.exceptions.RecursoNoEncontradoException;
import com.utn.tpfinal.repositories.CamaRepository;
import com.utn.tpfinal.repositories.EnvioPlanillaRepository;
import com.utn.tpfinal.repositories.NutricionistaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

// Envío de la planilla a cocina por comida y totalizaciones (RF06).
//
// Flujo: la nutricionista arma la planilla de su sector (régimen, preferencias, observaciones) y, para cada
// comida del día, aprieta "Enviar a cocina". En ese momento se guarda una foto de la planilla del sector y
// recién ahí cocina la ve. Las totalizaciones (raciones por piso y régimen de cada comida) se calculan
// a partir de esas fotos, así que reflejan exactamente lo que se envió.
// Un envío queda cerrado: no se puede volver a enviar el mismo sector para la misma comida del mismo día.
@Service
@RequiredArgsConstructor
public class EnvioPlanillaService {

    private final EnvioPlanillaRepository envioRepository;
    private final CamaRepository camaRepository;
    private final NutricionistaRepository nutricionistaRepository;
    private final CocinaService cocinaService;
    private final Clock reloj;

    static final int DIAS_REGISTRO_POR_DEFECTO = 30;

    // Envía a cocina la planilla actual de un sector para una comida de hoy.
    // Quien envía se toma del token (como la firma de las evoluciones).
    @Transactional
    public EnvioResumenDTO enviar(EnvioPlanillaRequestDTO dto, String usernameAutenticado) {
        LocalDate hoy = LocalDate.now(reloj);
        if (envioRepository.existsByFechaAndTurnoAndSector(hoy, dto.turno(), dto.sector())) {
            throw new ConflictoException("La planilla de " + texto(dto.sector()) + " para el " + texto(dto.turno())
                    + " de hoy ya fue enviada a cocina y no se puede modificar");
        }

        Nutricionista nutricionista = nutricionistaRepository.findByUsername(usernameAutenticado)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El usuario autenticado no tiene perfil de nutricionista"));

        // La misma planilla que ve la nutricionista en pantalla, solo la del sector elegido
        List<PlanillaCamaDTO> filas = cocinaService.planilla().stream()
                .filter(f -> f.sector() == dto.sector())
                .toList();
        if (filas.isEmpty()) {
            throw new RecursoNoEncontradoException("El sector " + texto(dto.sector()) + " no tiene camas cargadas");
        }

        // Cocina no puede producir una ración sin saber el régimen
        List<String> sinRegimen = filas.stream()
                .filter(f -> f.pacienteId() != null && f.tipoRegimen() == null)
                .map(PlanillaCamaDTO::camaNumero)
                .toList();
        if (!sinRegimen.isEmpty()) {
            throw new ConflictoException("No se puede enviar la planilla: hay pacientes sin régimen indicado (cama "
                    + String.join(", ", sinRegimen) + ")");
        }

        EnvioPlanilla envio = new EnvioPlanilla();
        envio.setFecha(hoy);
        envio.setTurno(dto.turno());
        envio.setSector(dto.sector());
        envio.setFechaHoraEnvio(LocalDateTime.now(reloj));
        envio.setNutricionista(nutricionista);
        filas.forEach(f -> envio.agregarCama(aFoto(f)));

        return aResumen(envioRepository.save(envio));
    }

    // Lo que ve cocina para una comida: las planillas enviadas y qué sectores faltan
    @Transactional(readOnly = true)
    public ComidaCocinaDTO comida(LocalDate fecha, TurnoComida turno) {
        LocalDate dia = fecha != null ? fecha : LocalDate.now(reloj);
        List<EnvioPlanilla> envios = enviosDe(dia, turno, envioRepository.findByFechaConCamas(dia));

        List<PlanillaCamaDTO> camas = envios.stream()
                .flatMap(e -> e.getCamas().stream().map(c -> aPlanillaDto(e, c)))
                .toList();
        return new ComidaCocinaDTO(dia, turno, envios.stream().map(this::aResumen).toList(),
                pendientes(envios), camas);
    }

    // Totales de raciones por piso y régimen para cada comida de un día
    @Transactional(readOnly = true)
    public TotalizacionesDTO totalizaciones(LocalDate fecha) {
        LocalDate dia = fecha != null ? fecha : LocalDate.now(reloj);
        List<EnvioPlanilla> delDia = envioRepository.findByFechaConCamas(dia);
        Set<Sector> conCamas = Set.copyOf(camaRepository.findSectoresConCamas());

        List<TotalizacionComidaDTO> comidas = Arrays.stream(TurnoComida.values())
                .map(turno -> totalizar(turno, enviosDe(dia, turno, delDia), conCamas))
                .toList();
        return new TotalizacionesDTO(dia, comidas);
    }

    // Registro histórico de planillas enviadas: una entrada por día y comida (lo más reciente primero).
    // Sin fechas: los últimos 30 días.
    @Transactional(readOnly = true)
    public List<RegistroComidaDTO> registros(LocalDate desde, LocalDate hasta) {
        LocalDate fin = hasta != null ? hasta : LocalDate.now(reloj);
        LocalDate inicio = desde != null ? desde : fin.minusDays(DIAS_REGISTRO_POR_DEFECTO);
        if (inicio.isAfter(fin)) {
            throw new IllegalArgumentException("La fecha 'desde' no puede ser posterior a 'hasta'");
        }

        // (fecha, comida) -> envíos de esa comida
        Map<LocalDate, Map<TurnoComida, List<EnvioPlanilla>>> agrupados = new TreeMap<>(Comparator.reverseOrder());
        for (EnvioPlanilla e : envioRepository.findEntreFechasConCamas(inicio, fin)) {
            agrupados.computeIfAbsent(e.getFecha(), f -> new EnumMap<>(TurnoComida.class))
                    .computeIfAbsent(e.getTurno(), t -> new ArrayList<>())
                    .add(e);
        }

        List<RegistroComidaDTO> registros = new ArrayList<>();
        agrupados.forEach((fecha, porTurno) -> porTurno.forEach((turno, envios) -> {
            List<EnvioResumenDTO> resumenes = envios.stream()
                    .sorted(Comparator.comparing(EnvioPlanilla::getSector))
                    .map(this::aResumen)
                    .toList();
            int internados = resumenes.stream().mapToInt(EnvioResumenDTO::internados).sum();
            registros.add(new RegistroComidaDTO(fecha, turno, resumenes, internados));
        }));
        return registros;
    }

    // ------------------------------------------------------------------
    // MÉTODOS PRIVADOS DE APOYO
    // ------------------------------------------------------------------

    private TotalizacionComidaDTO totalizar(TurnoComida turno, List<EnvioPlanilla> envios, Set<Sector> conCamas) {
        // piso -> (régimen -> raciones). TreeMap: los pisos salen ordenados
        Map<Integer, Map<TipoRegimen, Integer>> porPiso = new TreeMap<>();
        Map<TipoRegimen, Integer> totalPorRegimen = new EnumMap<>(TipoRegimen.class);

        for (EnvioPlanilla envio : envios) {
            for (EnvioPlanillaCama cama : envio.getCamas()) {
                Map<TipoRegimen, Integer> delPiso =
                        porPiso.computeIfAbsent(cama.getPiso(), p -> new EnumMap<>(TipoRegimen.class));
                if (cama.getPacienteId() != null && cama.getTipoRegimen() != null) {
                    delPiso.merge(cama.getTipoRegimen(), 1, Integer::sum);
                    totalPorRegimen.merge(cama.getTipoRegimen(), 1, Integer::sum);
                }
            }
        }

        List<TotalPisoDTO> pisos = porPiso.entrySet().stream()
                .map(e -> new TotalPisoDTO(e.getKey(), e.getValue(), suma(e.getValue())))
                .toList();
        return new TotalizacionComidaDTO(turno, envios.stream().map(this::aResumen).toList(),
                pendientes(envios, conCamas), pisos, totalPorRegimen, suma(totalPorRegimen));
    }

    private static List<EnvioPlanilla> enviosDe(LocalDate dia, TurnoComida turno, List<EnvioPlanilla> envios) {
        return envios.stream()
                .filter(e -> e.getFecha().equals(dia) && e.getTurno() == turno)
                .sorted((a, b) -> a.getSector().compareTo(b.getSector()))
                .toList();
    }

    private List<Sector> pendientes(List<EnvioPlanilla> envios) {
        return pendientes(envios, Set.copyOf(camaRepository.findSectoresConCamas()));
    }

    // Sectores con camas que todavía no enviaron su planilla para esa comida
    private static List<Sector> pendientes(List<EnvioPlanilla> envios, Set<Sector> conCamas) {
        Set<Sector> enviados = envios.stream().map(EnvioPlanilla::getSector).collect(Collectors.toSet());
        return Arrays.stream(Sector.values())
                .filter(s -> conCamas.contains(s) && !enviados.contains(s))
                .toList();
    }

    private static int suma(Map<TipoRegimen, Integer> mapa) {
        return mapa.values().stream().mapToInt(Integer::intValue).sum();
    }

    private static EnvioPlanillaCama aFoto(PlanillaCamaDTO f) {
        EnvioPlanillaCama c = new EnvioPlanillaCama();
        c.setCamaId(f.camaId());
        c.setCamaNumero(f.camaNumero());
        c.setPiso(f.piso());
        c.setEstado(f.estado());
        c.setPacienteId(f.pacienteId());
        c.setPacienteNombre(f.pacienteNombre());
        c.setTipoRegimen(f.tipoRegimen());
        c.setObservacion(f.observacion());
        c.setAlertas(new ArrayList<>(f.alertas().stream()
                .map(a -> new AlertaEnviada(a.alimentoId(), a.alimentoNombre(), a.tipo()))
                .toList()));
        return c;
    }

    private static PlanillaCamaDTO aPlanillaDto(EnvioPlanilla e, EnvioPlanillaCama c) {
        List<AlertaAlimentariaDTO> alertas = c.getAlertas().stream()
                .map(a -> new AlertaAlimentariaDTO(a.getAlimentoId(), a.getAlimentoNombre(), a.getTipo()))
                .toList();
        return new PlanillaCamaDTO(c.getCamaId(), c.getCamaNumero(), c.getPiso(), e.getSector(), c.getEstado(),
                c.getPacienteId(), c.getPacienteNombre(), c.getTipoRegimen(), alertas, c.getObservacion());
    }

    private EnvioResumenDTO aResumen(EnvioPlanilla e) {
        Nutricionista n = e.getNutricionista();
        int internados = (int) e.getCamas().stream().filter(c -> c.getPacienteId() != null).count();
        return new EnvioResumenDTO(e.getId(), e.getFecha(), e.getTurno(), e.getSector(), e.getFechaHoraEnvio(),
                n.getNombre() + " " + n.getApellido(), n.getMatricula(), internados);
    }

    // PEDIATRIA -> "Pediatria" (para los mensajes de error)
    private static String texto(Enum<?> valor) {
        String n = valor.name().replace('_', ' ').toLowerCase();
        return Character.toUpperCase(n.charAt(0)) + n.substring(1);
    }
}
