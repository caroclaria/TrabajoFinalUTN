import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { camasApi, cocinaApi, menusApi, pacientesApi } from '../api/services'
import { TIPOS_REGIMEN } from '../api/types'
import type { AlertaAlimentaria, Cama, Menu, Paciente, PlanillaCama, Sector, TurnoComida } from '../api/types'
import { useAuth } from '../auth/useAuth'
import CamaModal from '../components/CamaModal'
import ErrorBanner from '../components/ErrorBanner'
import ObservacionInput from '../components/ObservacionInput'
import PacienteFormModal from '../components/PacienteFormModal'
import { REGIMEN, REGIMEN_CORTO, SECTOR_LABEL, TURNO_LABEL } from '../ui/estados'
import { btnPrimary, btnSecondary } from '../ui/styles'
import { listaDelDia, turnoSugerido } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'
import { alimentosDelDia, armarPlanillas, textoAlertas, textoPisos } from '../utils/planilla'
import type { AlimentosDelDia, PlanillaSector } from '../utils/planilla'

// Planilla de prescripción de regímenes (RF06): una por sector, como la planilla en papel.
// Cada cama con su paciente y una X en el régimen que hay que entregarle; abajo, los totales por régimen.
//
// Según el rol:
//   COCINA         solo la ve y la descarga en PDF.
//   NUTRICIONISTA  es su pantalla principal: tocando el N.º de cama gestiona la cama (estado, asignar o
//                  ingresar un paciente) y tocando el nombre abre la historia clínica. No descarga el PDF.
//                  Además ve en rojo las filas cuyo menú de hoy (almuerzo o cena, a elección) trae algo que el
//                  paciente no come, con ese alimento resaltado.
//   ADMINISTRADOR  puede hacer ambas cosas.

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

export default function CocinaPage() {
  const { session } = useAuth()
  const rol = session?.rol
  const puedeGestionar = rol === 'NUTRICIONISTA' || rol === 'ADMINISTRADOR'
  const puedeDescargar = rol === 'COCINA' || rol === 'ADMINISTRADOR'

  // El sector elegido va en la URL (?sector=PEDIATRIA): al volver de la historia clínica se ve el mismo
  const [params, setParams] = useSearchParams()
  const sectorElegido = params.get('sector') as Sector | null
  const location = useLocation()

  const [camas, setCamas] = useState<PlanillaCama[]>([])
  const [pacientesSinCama, setPacientesSinCama] = useState<Paciente[]>([])
  const [menusDelDia, setMenusDelDia] = useState<Menu[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generando, setGenerando] = useState(false)
  // Menú contra el que se controla lo que el paciente no come (por defecto, según la hora)
  const [turnoControl, setTurnoControl] = useState<TurnoComida>(turnoSugerido())
  const [version, setVersion] = useState(0)
  const [camaAbiertaId, setCamaAbiertaId] = useState<number | null>(null)
  const [ingresandoEnCamaId, setIngresandoEnCamaId] = useState<number | null>(null)

  const hoy = new Date()
  const lista = listaDelDia(hoy)

  useEffect(() => {
    let activo = true
    Promise.all([
      cocinaApi.planilla(),
      // Cocina no tiene acceso a pacientes; solo se piden para quien puede asignarlos a una cama
      puedeGestionar ? pacientesApi.listar(true) : Promise.resolve([] as Paciente[]),
      // Menús de la lista de hoy, para marcar en rojo lo que el paciente no come (solo nutrición)
      puedeGestionar ? menusApi.porLista(lista) : Promise.resolve([] as Menu[]),
    ])
      .then(([planilla, internados, menus]) => {
        if (!activo) return
        setCamas(planilla)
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
  }, [version, puedeGestionar, lista])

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
  // Solo los menús del turno elegido: así se marca lo que viene en ESE menú (almuerzo o cena), no en los dos
  const delDia = alimentosDelDia(menusDelDia.filter((m) => m.turnoComida === turnoControl))
  // Si todavía no se eligió sector (o ya no existe), se muestra el primero
  const actual = planillas.find((p) => p.sector === sectorElegido) ?? planillas[0]

  async function descargar(cuales: PlanillaSector[]) {
    setGenerando(true)
    try {
      // Se carga la librería de PDF solo cuando hace falta, para no agrandar la carga inicial de la app
      const { descargarPlanillasPdf } = await import('../utils/planillaPdf')
      descargarPlanillasPdf(cuales, { fecha: hoy, lista })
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
          <p className="text-sm text-slate-500">Prescripción de regímenes alimentarios por sector.</p>
        </div>
        {actual && puedeDescargar && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSecondary} disabled={generando} onClick={() => descargar(planillas)}>
              Descargar todos los sectores
            </button>
            <button type="button" className={btnPrimary} disabled={generando} onClick={() => descargar([actual])}>
              {generando ? 'Generando…' : 'Descargar PDF'}
            </button>
          </div>
        )}
      </div>

      <ErrorBanner mensaje={error} />

      {/* Nutrición: qué menú de hoy se controla contra las preferencias de cada paciente */}
      {puedeGestionar && planillas.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600">Controlar preferencias contra el menú de hoy:</span>
          <div className="inline-flex rounded-md border border-slate-300 p-0.5">
            {(['ALMUERZO', 'CENA'] as TurnoComida[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={turnoControl === t}
                onClick={() => setTurnoControl(t)}
                className={`rounded px-3 py-1 font-medium ${
                  turnoControl === t ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {TURNO_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selector de sector: se ve una planilla por pantalla */}
      {planillas.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Sector">
          {planillas.map((p) => {
            const activo = p.sector === actual?.sector
            return (
              <button
                key={p.sector}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setParams({ sector: p.sector }, { replace: true })}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                  activo
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {SECTOR_LABEL[p.sector]}
                <span className={`ml-1.5 text-xs ${activo ? 'text-emerald-100' : 'text-slate-400'}`}>
                  P{p.pisos.join('/')} · {p.internados}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {cargando ? (
        <p className="text-slate-500">Cargando planilla…</p>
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
          turnoControl={turnoControl}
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
          <p className="mt-2 inline-block bg-yellow-200 px-2 text-sm font-bold">LISTA N.º {lista}</p>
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
