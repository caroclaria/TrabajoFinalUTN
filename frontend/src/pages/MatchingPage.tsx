import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { matchingApi, pacientesApi } from '../api/services'
import { TURNOS } from '../api/types'
import type { Matching, Paciente, PlatoEvaluado, SeveridadConflicto, TurnoComida } from '../api/types'
import ErrorBanner from '../components/ErrorBanner'
import { REGIMEN, SEVERIDAD, TIPO_PREFERENCIA, TURNO_LABEL } from '../ui/estados'
import { btnSecondary, card, input, label } from '../ui/styles'
import { LISTAS_CICLO, listaDelDia, turnoSugerido } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'

// Motor de detección de conflictos (RF05): cruza el menú que le corresponde a cada paciente internado
// (según su régimen, el día del ciclo y el turno) contra sus alergias, intolerancias y rechazos.

type Resultado =
  | { estado: 'ok'; matching: Matching }
  | { estado: 'sin-regimen' }
  | { estado: 'error'; mensaje: string }

interface Fila {
  paciente: Paciente
  resultado: Resultado
}

const PESO: Record<SeveridadConflicto, number> = { CRITICA: 3, ALTA: 2, BAJA: 1, NINGUNA: 0 }

// Orden de la lista: primero lo más grave, después los que no se pudieron evaluar, al final los aptos
function prioridad(r: Resultado): number {
  if (r.estado === 'ok') return r.matching.apto ? -2 : PESO[r.matching.severidad]
  return -1
}

export default function MatchingPage() {
  const [params, setParams] = useSearchParams()
  const pacienteFiltro = params.get('paciente') ? Number(params.get('paciente')) : null

  const hoyLista = listaDelDia()
  const [lista, setLista] = useState(hoyLista)
  const [turno, setTurno] = useState<TurnoComida>(turnoSugerido())
  const [soloConflictos, setSoloConflictos] = useState(false)

  const [filas, setFilas] = useState<Fila[]>([])
  const [error, setError] = useState<string | null>(null)
  // Qué combinación de filtros ya terminó de cargar: si no coincide con la actual, está cargando
  const consulta = `${lista}|${turno}|${pacienteFiltro}`
  const [consultaCargada, setConsultaCargada] = useState<string | null>(null)
  const cargando = consultaCargada !== consulta

  useEffect(() => {
    let activo = true
    const clave = `${lista}|${turno}|${pacienteFiltro}`

    async function cargar() {
      const internados = await pacientesApi.listar(true)
      const pacientes = pacienteFiltro ? internados.filter((p) => p.id === pacienteFiltro) : internados

      // Un pedido de matching por paciente, en paralelo; si uno falla no corta a los demás
      return Promise.all(
        pacientes.map(async (paciente): Promise<Fila> => {
          if (!paciente.tipoRegimen) return { paciente, resultado: { estado: 'sin-regimen' } }
          try {
            const matching = await matchingApi.evaluar(paciente.id, lista, turno)
            return { paciente, resultado: { estado: 'ok', matching } }
          } catch (e) {
            return { paciente, resultado: { estado: 'error', mensaje: mensajeDe(e) } }
          }
        }),
      )
    }

    cargar()
      .then((res) => {
        if (!activo) return
        res.sort(
          (a, b) =>
            prioridad(b.resultado) - prioridad(a.resultado) ||
            (a.paciente.camaNumero ?? '~').localeCompare(b.paciente.camaNumero ?? '~', 'es', { numeric: true }),
        )
        setFilas(res)
        setError(null)
      })
      .catch((e: unknown) => {
        if (activo) setError(mensajeDe(e))
      })
      .finally(() => {
        if (activo) setConsultaCargada(clave)
      })

    return () => {
      activo = false
    }
  }, [lista, turno, pacienteFiltro])

  const evaluados = filas.filter((f) => f.resultado.estado === 'ok')
  const conConflicto = evaluados.filter((f) => f.resultado.estado === 'ok' && !f.resultado.matching.apto)
  const criticos = conConflicto.filter((f) => f.resultado.estado === 'ok' && f.resultado.matching.severidad === 'CRITICA')
  const sinEvaluar = filas.length - evaluados.length

  const visibles = soloConflictos ? filas.filter((f) => prioridad(f.resultado) !== -2) : filas
  const pacienteUnico = pacienteFiltro ? filas[0]?.paciente : null

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Matching de menús</h1>
        <p className="text-sm text-slate-500">
          Cruza el menú del régimen de cada paciente internado con sus alergias, intolerancias y rechazos, y sugiere
          platos de reemplazo.
        </p>
      </div>

      {pacienteFiltro && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm">
          <span>
            Mostrando solo a{' '}
            <strong>{pacienteUnico ? `${pacienteUnico.apellido}, ${pacienteUnico.nombre}` : 'un paciente'}</strong>
          </span>
          <button type="button" className="text-emerald-700 hover:underline" onClick={() => setParams({})}>
            Ver todos los internados
          </button>
        </div>
      )}

      {/* Controles: día del ciclo y turno */}
      <div className={`${card} mb-4 flex flex-wrap items-end gap-4`}>
        <div className="w-44">
          <label htmlFor="m-lista" className={label}>
            Día del ciclo (lista)
          </label>
          <select id="m-lista" className={input} value={lista} onChange={(e) => setLista(Number(e.target.value))}>
            {Array.from({ length: LISTAS_CICLO }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Lista {n}
                {n === hoyLista ? ' (hoy)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="w-40">
          <label htmlFor="m-turno" className={label}>
            Turno
          </label>
          <select
            id="m-turno"
            className={input}
            value={turno}
            onChange={(e) => setTurno(e.target.value as TurnoComida)}
          >
            {TURNOS.map((t) => (
              <option key={t} value={t}>
                {TURNO_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        {lista !== hoyLista && (
          <button type="button" className={btnSecondary} onClick={() => setLista(hoyLista)}>
            Volver a hoy
          </button>
        )}
        {!pacienteFiltro && (
          <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={soloConflictos}
              onChange={(e) => setSoloConflictos(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Ocultar pacientes aptos
          </label>
        )}
      </div>

      <ErrorBanner mensaje={error} />

      {/* Resumen */}
      {!cargando && !pacienteFiltro && filas.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Resumen titulo="Internados" valor={filas.length} clase="border-slate-200" />
          <Resumen titulo="Con conflictos" valor={conConflicto.length} clase="border-orange-300 bg-orange-50" />
          <Resumen titulo="Con alergias en el menú" valor={criticos.length} clase="border-red-300 bg-red-50" />
          <Resumen titulo="Sin evaluar" valor={sinEvaluar} clase="border-slate-300 bg-slate-50" />
        </div>
      )}

      {cargando ? (
        <p className="text-slate-500">Evaluando menús…</p>
      ) : filas.length === 0 ? (
        <p className="text-slate-500">
          {pacienteFiltro ? 'El paciente no está internado.' : 'No hay pacientes internados.'}
        </p>
      ) : visibles.length === 0 ? (
        <p className="text-slate-500">Todos los pacientes evaluados tienen un menú apto para este turno.</p>
      ) : (
        <ul className="space-y-4">
          {visibles.map((f) => (
            <TarjetaPaciente key={f.paciente.id} fila={f} />
          ))}
        </ul>
      )}
    </div>
  )
}

function Resumen({ titulo, valor, clase }: { titulo: string; valor: number; clase: string }) {
  return (
    <div className={`rounded-lg border bg-white px-4 py-3 ${clase}`}>
      <p className="text-2xl font-semibold">{valor}</p>
      <p className="text-xs text-slate-600">{titulo}</p>
    </div>
  )
}

function TarjetaPaciente({ fila }: { fila: Fila }) {
  const { paciente, resultado } = fila
  const location = useLocation()
  const severidad = resultado.estado === 'ok' ? resultado.matching.severidad : null
  const borde = severidad ? SEVERIDAD[severidad].card : 'border-slate-300 bg-slate-50'

  return (
    <li className={`rounded-lg border p-4 shadow-sm ${borde}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white">
            {paciente.camaNumero ? `Cama ${paciente.camaNumero}` : 'Sin cama'}
          </span>
          <Link
            to={`/pacientes/${paciente.id}`}
            state={{ volverA: location.pathname + location.search }}
            className="font-semibold text-slate-900 hover:underline"
          >
            {paciente.apellido}, {paciente.nombre}
          </Link>
          {paciente.tipoRegimen && (
            <span className={`rounded-full border px-2 py-0.5 text-xs ${REGIMEN[paciente.tipoRegimen].badge}`}>
              {REGIMEN[paciente.tipoRegimen].label}
            </span>
          )}
        </div>
        {resultado.estado === 'ok' && (
          <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${SEVERIDAD[resultado.matching.severidad].badge}`}>
            {resultado.matching.apto ? '✓ Menú apto' : `⚠ ${SEVERIDAD[resultado.matching.severidad].label}`}
          </span>
        )}
      </div>

      {resultado.estado === 'sin-regimen' && (
        <p className="text-sm text-slate-600">
          No tiene régimen indicado.{' '}
          <Link to={`/pacientes/${paciente.id}`} className="text-emerald-700 hover:underline">
            Indicarlo en la historia clínica
          </Link>
        </p>
      )}

      {resultado.estado === 'error' && <p className="text-sm text-slate-600">{resultado.mensaje}</p>}

      {resultado.estado === 'ok' && (
        <ul className="space-y-2">
          {resultado.matching.platos.map((plato) => (
            <FilaPlato key={plato.platoId} plato={plato} />
          ))}
        </ul>
      )}
    </li>
  )
}

function FilaPlato({ plato }: { plato: PlatoEvaluado }) {
  if (plato.apto) {
    return (
      <li className="flex items-center gap-2 rounded-md bg-white/70 px-3 py-2 text-sm">
        <span className="text-emerald-600">✓</span>
        <span>{plato.nombre}</span>
      </li>
    )
  }

  return (
    <li className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-1.5 text-xs font-bold ${SEVERIDAD[plato.severidad].badge}`}>!</span>
        <span className="font-medium line-through decoration-slate-400">{plato.nombre}</span>
        <span className="text-slate-500">contiene</span>
        {plato.conflictos.map((c) => (
          <span key={c.alimentoId} className={`rounded-full border px-2 py-0.5 text-xs ${TIPO_PREFERENCIA[c.tipo].badge}`}>
            {c.alimentoNombre} · {TIPO_PREFERENCIA[c.tipo].label}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
        <span className="text-xs font-medium text-slate-600">Reemplazos sugeridos:</span>
        {plato.reemplazos.length === 0 ? (
          <span className="text-xs text-slate-500">
            ninguno sin conflictos en este régimen y turno; requiere preparación individual.
          </span>
        ) : (
          plato.reemplazos.map((r) => (
            <span key={r.id} className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">
              {r.nombre}
            </span>
          ))
        )}
      </div>
    </li>
  )
}
