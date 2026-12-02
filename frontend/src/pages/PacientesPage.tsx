import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pacientesApi } from '../api/services'
import type { Paciente } from '../api/types'
import ErrorBanner from '../components/ErrorBanner'
import PacienteFormModal from '../components/PacienteFormModal'
import { REGIMEN, SECTOR_LABEL } from '../ui/estados'
import { btnPrimary, cardTabla, input } from '../ui/styles'
import { formatFecha } from '../utils/fechas'
import { mensajeDe } from '../utils/errores'

// Filtro de piso: un número de piso, "todos" o "sin-cama" (pacientes sin cama asignada)
type FiltroPiso = 'todos' | 'sin-cama' | number

// Orden dentro de cada piso: por número de cama ("101" < "102" < "110"); los sin cama, por apellido
function compararPorCama(a: Paciente, b: Paciente): number {
  if (a.camaNumero && b.camaNumero) return a.camaNumero.localeCompare(b.camaNumero, 'es', { numeric: true })
  if (a.camaNumero) return -1
  if (b.camaNumero) return 1
  return `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es')
}

export default function PacientesPage() {
  const navigate = useNavigate()
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [soloInternados, setSoloInternados] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [piso, setPiso] = useState<FiltroPiso>('todos')
  const [agruparPorPiso, setAgruparPorPiso] = useState(true)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)

  useEffect(() => {
    let activo = true
    pacientesApi
      .listar(soloInternados)
      .then((lista) => {
        if (!activo) return
        setPacientes(lista)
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
  }, [soloInternados])

  // Pisos que tienen al menos un paciente, para armar el desplegable
  const pisos = [...new Set(pacientes.map((p) => p.camaPiso).filter((n): n is number => n !== null))].sort(
    (a, b) => a - b,
  )
  const haySinCama = pacientes.some((p) => p.camaPiso === null)

  // Búsqueda: si es un número, busca por N.º de paciente / historia clínica o número de cama;
  // si es texto, por apellido y nombre (en cualquier orden)
  const q = busqueda.trim().toLowerCase()
  const esNumero = /^\d+$/.test(q)
  const coincideBusqueda = (p: Paciente) => {
    if (!q) return true
    if (esNumero) {
      return String(p.id) === q || String(p.historiaClinicaId) === q || p.camaNumero === q
    }
    const nombre = `${p.apellido} ${p.nombre} ${p.apellido}`.toLowerCase()
    return q.split(/\s+/).every((parte) => nombre.includes(parte))
  }
  const coincidePiso = (p: Paciente) =>
    piso === 'todos' || (piso === 'sin-cama' ? p.camaPiso === null : p.camaPiso === piso)

  const filtrados = pacientes.filter((p) => coincideBusqueda(p) && coincidePiso(p)).sort(compararPorCama)

  // Agrupado: un bloque por piso (en orden) y al final los que no tienen cama
  const grupos: { titulo: string; lista: Paciente[] }[] = agruparPorPiso
    ? [
        ...pisos.map((n) => ({ titulo: `Piso ${n}`, lista: filtrados.filter((p) => p.camaPiso === n) })),
        { titulo: 'Sin cama asignada', lista: filtrados.filter((p) => p.camaPiso === null) },
      ].filter((g) => g.lista.length > 0)
    : [{ titulo: '', lista: filtrados }]

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pacientes</h1>
          <p className="text-sm text-slate-500">Cada paciente tiene su historia clínica nutricional.</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setCreando(true)}>
          + Nuevo paciente
        </button>
      </div>

      <ErrorBanner mensaje={error} />

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <input
          className={`${input} max-w-xs`}
          placeholder="Buscar por nombre, N.º de paciente o cama…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar paciente"
        />
        <select
          className={`${input} w-48`}
          aria-label="Filtrar por piso"
          value={String(piso)}
          onChange={(e) => {
            const v = e.target.value
            setPiso(v === 'todos' || v === 'sin-cama' ? v : Number(v))
          }}
        >
          <option value="todos">Todos los pisos</option>
          {pisos.map((n) => (
            <option key={n} value={n}>
              Piso {n}
            </option>
          ))}
          {haySinCama && <option value="sin-cama">Sin cama asignada</option>}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={agruparPorPiso} onChange={(e) => setAgruparPorPiso(e.target.checked)} />
          Agrupar por piso
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={soloInternados}
            onChange={(e) => setSoloInternados(e.target.checked)}
          />
          Solo internados
        </label>
        {!cargando && (
          <span className="ml-auto text-sm text-slate-500">
            {filtrados.length} de {pacientes.length} pacientes
          </span>
        )}
      </div>

      {cargando && <p className="text-slate-500">Cargando pacientes…</p>}
      {!cargando && filtrados.length === 0 && <p className="text-slate-500">No hay pacientes para mostrar.</p>}

      <div className="space-y-6">
        {grupos.map((g) => (
          <section key={g.titulo || 'todos'}>
            {g.titulo && (
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
                {g.titulo} <span className="font-normal text-slate-400">· {g.lista.length}</span>
              </h2>
            )}
            <TablaPacientes pacientes={g.lista} onAbrir={(id) => navigate(`/pacientes/${id}`)} />
          </section>
        ))}
      </div>

      {creando && (
        <PacienteFormModal
          paciente={null}
          onClose={() => setCreando(false)}
          onGuardado={(nuevo) => navigate(`/pacientes/${nuevo.id}`)}
        />
      )}
    </div>
  )
}

function TablaPacientes({ pacientes, onAbrir }: { pacientes: Paciente[]; onAbrir: (id: number) => void }) {
  if (pacientes.length === 0) return null
  return (
    <div className={cardTabla}>
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">N.º</th>
            <th className="px-4 py-3">Paciente</th>
            <th className="px-4 py-3">Cama</th>
            <th className="hidden px-4 py-3 lg:table-cell">Régimen</th>
            <th className="hidden px-4 py-3 md:table-cell">Diagnóstico</th>
            <th className="px-4 py-3">Ingreso</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pacientes.map((p) => (
            <tr key={p.id} className="cursor-pointer hover:bg-slate-50" onClick={() => onAbrir(p.id)}>
              <td className="px-4 py-3 text-slate-500">{p.id}</td>
              <td className="px-4 py-3 font-medium">
                <Link to={`/pacientes/${p.id}`} className="text-emerald-700 hover:underline">
                  {p.apellido}, {p.nombre}
                </Link>
              </td>
              <td className="px-4 py-3">
                {p.camaNumero ? (
                  <>
                    <span className="font-medium">{p.camaNumero}</span>
                    {p.camaSector && <span className="block text-xs text-slate-500">{SECTOR_LABEL[p.camaSector]}</span>}
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td className="hidden px-4 py-3 lg:table-cell">
                {p.tipoRegimen ? (
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${REGIMEN[p.tipoRegimen].badge}`}>
                    {REGIMEN[p.tipoRegimen].label}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Sin indicar</span>
                )}
              </td>
              <td className="hidden max-w-xs truncate px-4 py-3 text-slate-600 md:table-cell">
                {p.diagnosticoBase || '—'}
              </td>
              <td className="px-4 py-3">{formatFecha(p.fechaIngreso)}</td>
              <td className="px-4 py-3">
                {p.fechaAlta ? (
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    Alta {formatFecha(p.fechaAlta)}
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    Internado
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
