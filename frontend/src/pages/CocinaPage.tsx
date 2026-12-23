import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { camasApi, cocinaApi, menusApi, pacientesApi } from '../api/services'
import { TIPOS_REGIMEN, TURNOS } from '../api/types'
import type {
  AlertaAlimentaria,
  Cama,
  ComidaCocina,
  EnvioResumen,
  Menu,
  Paciente,
  PlanillaCama,
  Sector,
  TurnoComida,
} from '../api/types'
import { useAuth } from '../auth/useAuth'
import CamaModal from '../components/CamaModal'
import ErrorBanner from '../components/ErrorBanner'
import Modal from '../components/Modal'
import ObservacionInput from '../components/ObservacionInput'
import PacienteFormModal from '../components/PacienteFormModal'
import { REGIMEN, REGIMEN_CORTO, SECTOR_LABEL, TURNO_LABEL } from '../ui/estados'
import { btnPrimary, btnSecondary } from '../ui/styles'
import { horaDe, listaDelDia, turnoActual } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'
import { firmasDe } from '../utils/firmas'
import { alimentosDelDia, armarPlanillas, textoAlertas, textoPisos } from '../utils/planilla'
import type { AlimentosDelDia, PlanillaSector } from '../utils/planilla'

// Planilla de prescripción de regímenes (RF06): una por sector, como la planilla en papel.
// Cada cama con su paciente y una X en el régimen que hay que entregarle; abajo, los totales por régimen.
//
// Se trabaja por comida (desayuno, almuerzo, merienda, cena; por defecto la que corresponde a la hora).
// Cuando la planilla de un sector está lista, la nutricionista la ENVÍA A COCINA para esa comida: se guarda
// una foto de la planilla y recién ahí cocina la ve. Una vez enviada queda cerrada para esa comida.
//
// Según el rol:
//   COCINA         ve solo las planillas que nutrición ya envió para la comida elegida (y cuáles faltan),
//                  y las descarga en PDF. Se actualiza sola cada minuto.
//   NUTRICIONISTA  es su pantalla principal: trabaja la planilla en vivo (tocando el N.º de cama gestiona la
//                  cama; tocando el nombre abre la historia clínica) y la envía a cocina por comida.
//                  Además ve en rojo las filas cuyo menú de hoy para esa comida trae algo que el paciente no come.
//   ADMINISTRADOR  ve la planilla en vivo, gestiona camas y descarga el PDF, pero no envía (no tiene matrícula).

// La planilla trae lo mismo que necesita el modal de camas; solo se adapta la forma
function aCama(f: PlanillaCama): Cama {
  return {
    id: f.camaId,
    numero: f.camaNumero,
    piso: f.piso,
    sector: f.sector,
    estado: f.estado,
    pacienteId: f.pacienteId,
    pacienteNombre: f.pacienteNombre,
  }
}

function esTurno(valor: string | null): valor is TurnoComida {
  return valor !== null && (TURNOS as readonly string[]).includes(valor)
}

export default function CocinaPage() {
  const { session } = useAuth()
  const rol = session?.rol
  const puedeGestionar = rol === 'NUTRICIONISTA' || rol === 'ADMINISTRADOR'
  const puedeEnviar = rol === 'NUTRICIONISTA'
  const puedeDescargar = rol === 'COCINA' || rol === 'ADMINISTRADOR'
  // Cocina no ve la planilla en vivo: solo lo que nutrición le envió para cada comida
  const soloEnviado = rol === 'COCINA'

  // Sector y comida van en la URL (?sector=PEDIATRIA&turno=ALMUERZO): al volver de la historia clínica se ve lo mismo
  const [params, setParams] = useSearchParams()
  const sectorElegido = params.get('sector') as Sector | null
  const turnoParam = params.get('turno')
  const turno: TurnoComida = esTurno(turnoParam) ? turnoParam : turnoActual()
  const location = useLocation()

  function cambiar(clave: 'sector' | 'turno', valor: string) {
    const nuevos = new URLSearchParams(params)
    nuevos.set(clave, valor)
    setParams(nuevos, { replace: true })
  }

  const [camas, setCamas] = useState<PlanillaCama[]>([])
  const [comida, setComida] = useState<ComidaCocina | null>(null)
  const [pacientesSinCama, setPacientesSinCama] = useState<Paciente[]>([])
  const [menusDelDia, setMenusDelDia] = useState<Menu[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generando, setGenerando] = useState(false)
  const [version, setVersion] = useState(0)
  const [camaAbiertaId, setCamaAbiertaId] = useState<number | null>(null)
  const [ingresandoEnCamaId, setIngresandoEnCamaId] = useState<number | null>(null)
  const [confirmandoEnvio, setConfirmandoEnvio] = useState(false)

  const hoy = new Date()
  const lista = listaDelDia(hoy)

  useEffect(() => {
    let activo = true
    Promise.all([
      // Nutrición y administración trabajan sobre la planilla en vivo
      soloEnviado ? Promise.resolve(null) : cocinaApi.planilla(),
      // Lo que ya se envió a cocina para esta comida (cocina ve solo esto; nutrición, si ya lo envió)
      cocinaApi.comida(turno),
      // Cocina no tiene acceso a pacientes; solo se piden para quien puede asignarlos a una cama
      puedeGestionar ? pacientesApi.listar(true) : Promise.resolve([] as Paciente[]),
      // Menús de la lista de hoy, para marcar en rojo lo que el paciente no come (solo nutrición)
      puedeGestionar ? menusApi.porLista(lista) : Promise.resolve([] as Menu[]),
    ])
      .then(([planilla, enviada, internados, menus]) => {
        if (!activo) return
        setCamas(planilla ?? enviada.camas)
        setComida(enviada)
        setPacientesSinCama(internados.filter((p) => p.camaId === null))
        setMenusDelDia(menus)
        setError(null)
      })
      .catch((e: unknown) => {
        if (activo) setError(mensajeDe(e))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [version, puedeGestionar, soloEnviado, lista, turno])

  // Cocina: se actualiza sola cada minuto para que aparezcan las planillas que nutrición va enviando
  useEffect(() => {
    if (!soloEnviado) return
    const id = window.setInterval(() => setVersion((v) => v + 1), 60_000)
    return () => window.clearInterval(id)
  }, [soloEnviado])

  const recargar = () => setVersion((v) => v + 1)
  const camaAbierta = camas.find((c) => c.camaId === camaAbiertaId)

  // Guarda la nota para cocina y actualiza solo esa fila (sin recargar toda la planilla)
  async function guardarObservacion(fila: PlanillaCama, texto: string) {
    if (fila.pacienteId === null) return
    const r = await cocinaApi.guardarObservacion(fila.pacienteId, texto)
    setCamas((actuales) => actuales.map((c) => (c.camaId === fila.camaId ? { ...c, observacion: r.texto } : c)))
  }

  // Paciente nuevo creado desde la planilla: se lo asigna directamente a la cama elegida
  async function asignarNuevo(nuevo: Paciente) {
    const camaId = ingresandoEnCamaId
    setIngresandoEnCamaId(null)
    if (camaId === null) return
    try {
      await camasApi.asignar(camaId, nuevo.id)
    } catch (e) {
      setError(`El paciente se creó, pero no se pudo asignar a la cama: ${mensajeDe(e)}`)
    } finally {
      recargar()
    }
  }

  const planillas = armarPlanillas(camas)
  const envioPorSector = new Map((comida?.envios ?? []).map((e) => [e.sector, e]))
  const pendientes = comida?.sectoresPendientes ?? []
  // Solo los menús de la comida elegida: así se marca lo que viene en ESE menú
  const delDia = alimentosDelDia(menusDelDia.filter((m) => m.turnoComida === turno))
  // Cocina puede elegir un sector pendiente para ver que todavía no llegó
  const eligioPendiente = soloEnviado && sectorElegido !== null && pendientes.includes(sectorElegido)
  // Si todavía no se eligió sector (o ya no existe), se muestra el primero
  const actual = eligioPendiente ? undefined : (planillas.find((p) => p.sector === sectorElegido) ?? planillas[0])
  const envioActual = actual ? envioPorSector.get(actual.sector) : undefined

  async function descargar(cuales: PlanillaSector[]) {
    setGenerando(true)
    try {
      // Se carga la librería de PDF solo cuando hace falta, para no agrandar la carga inicial de la app
      const { descargarPlanillasPdf } = await import('../utils/planillaPdf')
      // Cocina descarga lo enviado: lleva la comida y, al pie, quién lo envió y a qué hora
      descargarPlanillasPdf(
        cuales,
        soloEnviado ? { fecha: hoy, lista, turno, firmas: firmasDe(comida?.envios ?? []) } : { fecha: hoy, lista },
      )
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Planilla de cocina</h1>
          <p className="text-sm text-slate-500">
            {soloEnviado
              ? 'Planillas que nutrición envió para cada comida de hoy.'
              : 'Prescripción de regímenes alimentarios por sector.'}
          </p>
        </div>
        {planillas.length > 0 && puedeDescargar && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSecondary} disabled={generando} onClick={() => descargar(planillas)}>
              {soloEnviado ? 'Descargar todo lo enviado' : 'Descargar todos los sectores'}
            </button>
            {actual && (
              <button type="button" className={btnPrimary} disabled={generando} onClick={() => descargar([actual])}>
                {generando ? 'Generando…' : 'Descargar PDF'}
              </button>
            )}
          </div>
        )}
      </div>

      <ErrorBanner mensaje={error} />

      {/* Comida con la que se trabaja: define qué se envía (o qué se ve, en cocina) y contra qué menú se controla */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-slate-700">Comida:</span>
        <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5" role="tablist" aria-label="Comida">
          {TURNOS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={turno === t}
              onClick={() => cambiar('turno', t)}
              className={`rounded px-3 py-1 font-medium ${
                turno === t ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {TURNO_LABEL[t]}
            </button>
          ))}
        </div>
        {comida && (
          <span className="text-xs text-slate-500">
            {comida.envios.length} de {comida.envios.length + pendientes.length} sectores enviados a cocina
          </span>
        )}
      </div>

      {/* Selector de sector: se ve una planilla por pantalla. ✓ = ya enviada a cocina para esta comida */}
      {(planillas.length > 0 || (soloEnviado && pendientes.length > 0)) && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Sector">
          {planillas.map((p) => {
            const activo = p.sector === actual?.sector
            const enviada = envioPorSector.has(p.sector)
            return (
              <button
                key={p.sector}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => cambiar('sector', p.sector)}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                  activo
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {!soloEnviado && enviada && (
                  <span className="mr-1" title={`Enviada a cocina para el ${TURNO_LABEL[turno].toLowerCase()}`}>
                    ✓
                  </span>
                )}
                {SECTOR_LABEL[p.sector]}
                <span className={`ml-1.5 text-xs ${activo ? 'text-emerald-100' : 'text-slate-400'}`}>
                  P{p.pisos.join('/')} · {p.internados}
                </span>
              </button>
            )
          })}
          {soloEnviado &&
            pendientes.map((s) => {
              const activo = s === sectorElegido
              return (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  onClick={() => cambiar('sector', s)}
                  className={`rounded-md border border-dashed px-3 py-1.5 text-sm ${
                    activo ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-slate-300 text-slate-400'
                  }`}
                >
                  {SECTOR_LABEL[s]} <span className="text-xs">· pendiente</span>
                </button>
              )
            })}
        </div>
      )}

      {/* Nutrición: estado del envío del sector a la vista para la comida elegida */}
      {!soloEnviado && actual && comida && (
        <EstadoEnvio
          sector={actual.sector}
          turno={turno}
          envio={envioActual}
          puedeEnviar={puedeEnviar}
          sinRegimen={actual.sinRegimen}
          onEnviar={() => setConfirmandoEnvio(true)}
        />
      )}

      {cargando ? (
        <p className="text-slate-500">Cargando planilla…</p>
      ) : soloEnviado && !actual ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-5 py-6 text-amber-900">
          <p className="font-medium">
            {eligioPendiente && sectorElegido
              ? `Nutrición todavía no envió la planilla de ${SECTOR_LABEL[sectorElegido]} para el ${TURNO_LABEL[turno].toLowerCase()}.`
              : `Nutrición todavía no envió ninguna planilla para el ${TURNO_LABEL[turno].toLowerCase()} de hoy.`}
          </p>
          <p className="mt-1 text-sm">La pantalla se actualiza sola: va a aparecer apenas la envíen.</p>
        </div>
      ) : !actual ? (
        <p className="text-slate-500">No hay camas cargadas.</p>
      ) : (
        <Planilla
          planilla={actual}
          fecha={hoy}
          lista={lista}
          puedeGestionar={puedeGestionar}
          volverA={location.pathname + location.search}
          onAbrirCama={setCamaAbiertaId}
          onGuardarObservacion={guardarObservacion}
          alimentosDelDia={puedeGestionar ? delDia : null}
          turnoControl={turno}
          envio={soloEnviado ? envioActual : undefined}
        />
      )}

      {confirmandoEnvio && actual && (
        <ConfirmarEnvio
          planilla={actual}
          turno={turno}
          onClose={() => setConfirmandoEnvio(false)}
          onEnviado={() => {
            setConfirmandoEnvio(false)
            recargar()
          }}
        />
      )}

      {puedeGestionar && camaAbierta && (
        <CamaModal
          cama={aCama(camaAbierta)}
          pacientesSinCama={pacientesSinCama}
          puedeGestionar
          esAdmin={false}
          onClose={() => setCamaAbiertaId(null)}
          onCambio={recargar}
          onEditar={() => {}}
          onIngresarNuevo={() => {
            setIngresandoEnCamaId(camaAbierta.camaId)
            setCamaAbiertaId(null)
          }}
        />
      )}

      {ingresandoEnCamaId !== null && (
        <PacienteFormModal paciente={null} onClose={() => setIngresandoEnCamaId(null)} onGuardado={asignarNuevo} />
      )}
    </div>
  )
}

// Franja sobre la planilla (nutrición): si el sector ya se envió a cocina para esta comida, o el botón para enviarlo
interface EstadoEnvioProps {
  sector: Sector
  turno: TurnoComida
  envio: EnvioResumen | undefined
  puedeEnviar: boolean
  sinRegimen: number
  onEnviar: () => void
}

function EstadoEnvio({ sector, turno, envio, puedeEnviar, sinRegimen, onEnviar }: EstadoEnvioProps) {
  const comida = TURNO_LABEL[turno].toLowerCase()
  if (envio) {
    return (
      <div className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
        <strong>✓ Enviada a cocina</strong> para el {comida} a las {horaDe(envio.fechaHoraEnvio)} por{' '}
        {envio.nutricionista} (Mat. {envio.matricula}). Ya no se puede modificar para esta comida: los cambios que
        hagas ahora se van a ver en la próxima comida que envíes.
      </div>
    )
  }
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
      <span>
        La planilla de <strong>{SECTOR_LABEL[sector]}</strong> para el <strong>{comida}</strong> todavía no se envió a
        cocina.
        {puedeEnviar && sinRegimen > 0 && (
          <span className="block text-xs font-semibold text-red-700">
            Indicá el régimen de todos los pacientes antes de enviarla ({sinRegimen} sin régimen).
          </span>
        )}
        {!puedeEnviar && <span className="block text-xs">Solo un nutricionista puede enviarla.</span>}
      </span>
      {puedeEnviar && (
        <button type="button" className={btnPrimary} disabled={sinRegimen > 0} onClick={onEnviar}>
          Enviar {comida} a cocina
        </button>
      )}
    </div>
  )
}

// Confirmación antes de enviar: muestra lo que se va a totalizar, porque después queda cerrado
interface ConfirmarEnvioProps {
  planilla: PlanillaSector
  turno: TurnoComida
  onClose: () => void
  onEnviado: () => void
}

function ConfirmarEnvio({ planilla, turno, onClose, onEnviado }: ConfirmarEnvioProps) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const regimenes = TIPOS_REGIMEN.filter((r) => planilla.totales[r] > 0)

  async function enviar() {
    setEnviando(true)
    setError(null)
    try {
      await cocinaApi.enviar(planilla.sector, turno)
      onEnviado()
    } catch (e) {
      setError(mensajeDe(e))
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Enviar ${TURNO_LABEL[turno].toLowerCase()} a cocina`} onClose={onClose}>
      <ErrorBanner mensaje={error} />
      <p className="text-sm text-slate-700">
        <strong>
          {SECTOR_LABEL[planilla.sector]} ({textoPisos(planilla.pisos)})
        </strong>{' '}
        · {TURNO_LABEL[turno]} de hoy · {planilla.internados} internados
      </p>
      {regimenes.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {regimenes.map((r) => (
            <li key={r} className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${REGIMEN[r].badge}`}>
              {REGIMEN[r].label}: {planilla.totales[r]}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">No hay pacientes internados en este sector.</p>
      )}
      <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Una vez enviada, la planilla de este sector para el {TURNO_LABEL[turno].toLowerCase()} queda cerrada: no se
        puede modificar ni volver a enviar.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className={btnSecondary} onClick={onClose} disabled={enviando}>
          Cancelar
        </button>
        <button type="button" className={btnPrimary} onClick={enviar} disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar a cocina'}
        </button>
      </div>
    </Modal>
  )
}

interface PlanillaProps {
  planilla: PlanillaSector
  fecha: Date
  lista: number
  puedeGestionar: boolean
  volverA: string
  onAbrirCama: (camaId: number) => void
  onGuardarObservacion: (fila: PlanillaCama, texto: string) => Promise<void>
  // Solo para nutrición: alimentos del menú del día por régimen (null = no se marcan conflictos)
  alimentosDelDia: AlimentosDelDia | null
  turnoControl: TurnoComida
  // Solo para cocina: de qué envío viene esta planilla (hora y quién la envió)
  envio?: EnvioResumen
}

function Planilla({
  planilla,
  fecha,
  lista,
  puedeGestionar,
  volverA,
  onAbrirCama,
  onGuardarObservacion,
  alimentosDelDia,
  turnoControl,
  envio,
}: PlanillaProps) {
  const celdaFecha = 'border border-slate-400 px-3 text-center'
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white p-5 shadow-sm">
      {/* Encabezado como el de la planilla en papel */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wide text-slate-600">
            PLANILLA PRESCRIPCIÓN REGÍMENES ALIMENTARIOS
          </p>
          <p className="mt-1 inline-block bg-yellow-200 px-2 text-xl font-bold">
            {textoPisos(planilla.pisos)} - {SECTOR_LABEL[planilla.sector].toUpperCase()}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Internados: <strong>{planilla.internados}</strong>
            {planilla.sinRegimen > 0 && (
              <span className="ml-2 font-semibold text-red-700">· {planilla.sinRegimen} sin régimen indicado</span>
            )}
          </p>
        </div>
        <div className="text-right">
          <table className="ml-auto border-collapse text-sm">
            <thead>
              <tr className="text-xs text-slate-500">
                <th className={celdaFecha}>DÍA</th>
                <th className={celdaFecha}>MES</th>
                <th className={celdaFecha}>AÑO</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-lg font-semibold">
                <td className={celdaFecha}>{String(fecha.getDate()).padStart(2, '0')}</td>
                <td className={celdaFecha}>{String(fecha.getMonth() + 1).padStart(2, '0')}</td>
                <td className={celdaFecha}>{fecha.getFullYear()}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-sm font-bold">
            <span className="bg-emerald-100 px-2 text-emerald-900">{TURNO_LABEL[turnoControl].toUpperCase()}</span>{' '}
            <span className="bg-yellow-200 px-2">LISTA N.º {lista}</span>
          </p>
          {envio && (
            <p className="mt-1 text-xs text-slate-500">
              Enviada a las {horaDe(envio.fechaHoraEnvio)} por {envio.nutricionista}
            </p>
          )}
        </div>
      </div>

      <table className="w-full min-w-[1000px] border-collapse text-sm">
        <thead>
          <tr className="bg-slate-100 text-xs">
            <th className="w-14 border border-slate-400 px-2 py-1.5">CAMA</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">APELLIDO Y NOMBRE</th>
            {TIPOS_REGIMEN.map((r) => (
              <th key={r} className="w-12 border border-slate-400 px-1 py-1.5" title={REGIMEN[r].label}>
                {REGIMEN_CORTO[r]}
              </th>
            ))}
            <th className="w-48 border border-slate-400 px-2 py-1.5 text-left">PREFERENCIAS</th>
            <th className="w-64 border border-slate-400 px-2 py-1.5 text-left">OBSERVACIONES</th>
          </tr>
        </thead>
        <tbody>
          {planilla.filas.map((f) => {
            const vacia = f.pacienteId === null
            const sinRegimen = !vacia && !f.tipoRegimen
            const alertas = textoAlertas(f.alertas)
            const tieneAlergia = f.alertas.some((a) => a.tipo === 'ALERGIA')
            // Alimentos que el paciente no come y que SÍ vienen en su menú de hoy (turno elegido) -> fila en rojo
            const enMenu = alimentosDelDia && f.tipoRegimen ? alimentosDelDia.get(f.tipoRegimen) : undefined
            const marcar = enMenu ? f.alertas.some((a) => enMenu.has(a.alimentoId)) : false
            return (
              <tr
                key={f.camaId}
                className={marcar ? 'bg-red-100' : vacia ? 'text-slate-400' : ''}
                title={marcar ? `El ${TURNO_LABEL[turnoControl].toLowerCase()} de hoy trae algo que este paciente no come` : undefined}
              >
                <td className="border border-slate-400 px-2 py-1 text-center font-semibold">
                  {puedeGestionar ? (
                    <button
                      type="button"
                      onClick={() => onAbrirCama(f.camaId)}
                      title="Estado de la cama / asignar paciente"
                      className="rounded px-1.5 text-emerald-700 underline decoration-dotted underline-offset-2 hover:bg-emerald-50"
                    >
                      {f.camaNumero}
                    </button>
                  ) : (
                    f.camaNumero
                  )}
                </td>
                <td className="border border-slate-400 px-2 py-1">
                  {f.pacienteNombre && f.pacienteId && puedeGestionar ? (
                    <Link
                      to={`/pacientes/${f.pacienteId}`}
                      state={{ volverA }}
                      title="Ver historia clínica"
                      className="font-medium text-emerald-700 hover:underline"
                    >
                      {f.pacienteNombre}
                    </Link>
                  ) : f.pacienteNombre ??
                    (f.estado === 'MANTENIMIENTO' || f.estado === 'BLOQUEADA' ? (
                      <span className="text-xs italic">({f.estado.toLowerCase()})</span>
                    ) : (
                      ''
                    ))}
                  {sinRegimen && (
                    <span className="block text-[11px] font-semibold text-red-700">SIN RÉGIMEN INDICADO</span>
                  )}
                </td>
                {TIPOS_REGIMEN.map((r) => (
                  <td key={r} className="border border-slate-400 px-1 py-1 text-center text-lg font-bold leading-none">
                    {f.tipoRegimen === r ? '✕' : ''}
                  </td>
                ))}
                {/* Preferencias: lo que no come o no puede comer (se carga en la historia clínica) */}
                <td
                  className={`border border-slate-400 px-2 py-1 text-xs ${
                    tieneAlergia ? 'font-semibold text-red-700' : 'text-slate-700'
                  }`}
                >
                  {enMenu ? <PreferenciasConMenu alertas={f.alertas} enMenu={enMenu} /> : alertas}
                </td>
                {/* Observaciones: nota libre para cocina y camareros */}
                <td className="border border-slate-400 px-1.5 py-1 text-xs text-slate-800">
                  {vacia ? null : puedeGestionar ? (
                    <ObservacionInput
                      key={f.pacienteId}
                      valorInicial={f.observacion}
                      onGuardar={(texto) => onGuardarObservacion(f, texto)}
                    />
                  ) : (
                    <span className="font-medium">{f.observacion}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-semibold">
            <td className="border border-slate-400 px-2 py-1.5" />
            <td className="border border-slate-400 px-2 py-1.5 text-right text-xs">TOTAL</td>
            {TIPOS_REGIMEN.map((r) => (
              <td key={r} className="border border-slate-400 px-1 py-1.5 text-center">
                {planilla.totales[r] || ''}
              </td>
            ))}
            <td className="border border-slate-400 px-2 py-1.5" />
            <td className="border border-slate-400 px-2 py-1.5" />
          </tr>
        </tfoot>
      </table>

      <p className="mt-3 text-xs text-slate-500">
        {TIPOS_REGIMEN.map((r) => `${REGIMEN_CORTO[r]} = ${REGIMEN[r].label}`).join(' · ')}
      </p>
      {alimentosDelDia && (
        <p className="mt-1 flex items-center gap-2 text-xs text-slate-600">
          <span className="inline-block h-3 w-5 rounded-sm border border-red-300 bg-red-100" />
          Fila en rojo: el {TURNO_LABEL[turnoControl].toLowerCase()} de hoy (lista {lista}) trae algo que el paciente no
          come; el alimento aparece
          <span className="rounded bg-red-600 px-1 font-bold text-white">resaltado</span>
          (pasá el mouse para ver en qué plato viene).
        </p>
      )}
    </div>
  )
}

// Preferencias agrupadas como en papel ("ALERGIA: Huevo · No come: Tomate"), pero resaltando
// en rojo fuerte los alimentos que vienen en el menú de hoy del paciente
const PREFIJO: Record<AlertaAlimentaria['tipo'], string> = {
  ALERGIA: 'ALERGIA',
  INTOLERANCIA: 'Intol.',
  RECHAZO: 'No come',
  ACEPTADO: '',
}

function PreferenciasConMenu({ alertas, enMenu }: { alertas: AlertaAlimentaria[]; enMenu: Map<number, string[]> }) {
  const grupos = new Map<string, AlertaAlimentaria[]>()
  for (const a of alertas) {
    if (a.tipo === 'ACEPTADO') continue
    grupos.set(PREFIJO[a.tipo], [...(grupos.get(PREFIJO[a.tipo]) ?? []), a])
  }
  return (
    <>
      {[...grupos.entries()].map(([prefijo, lista], i) => (
        <span key={prefijo}>
          {i > 0 && ' · '}
          {prefijo}:{' '}
          {lista.map((a, j) => {
            const platos = enMenu.get(a.alimentoId)
            return (
              <span key={a.alimentoId}>
                {j > 0 && ', '}
                {platos ? (
                  <span
                    className="rounded bg-red-600 px-1 font-bold text-white"
                    title={`Viene en: ${platos.join(', ')}`}
                  >
                    {a.alimentoNombre}
                  </span>
                ) : (
                  a.alimentoNombre
                )}
              </span>
            )
          })}
        </span>
      ))}
    </>
  )
}
