import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { alimentosApi, preferenciasApi } from '../api/services'
import { TIPOS_PREFERENCIA } from '../api/types'
import type { Alimento, Preferencia, TipoPreferencia } from '../api/types'
import { TIPO_PREFERENCIA } from '../ui/estados'
import { btnPrimary, card, input, label } from '../ui/styles'
import { mensajeDe } from '../utils/errores'
import ErrorBanner from './ErrorBanner'

// Preferencias, alergias e intolerancias del paciente (RF04).
// Los alimentos se eligen SOLO entre los que figuran en algún menú, porque son los que
// después el matching cruza contra el menú del día (RF05).

// Orden de gravedad para mostrar primero lo más peligroso
const ORDEN: Record<TipoPreferencia, number> = { ALERGIA: 0, INTOLERANCIA: 1, RECHAZO: 2, ACEPTADO: 3 }

interface Props {
  pacienteId: number
  editable: boolean
}

export default function PreferenciasSection({ pacienteId, editable }: Props) {
  const [preferencias, setPreferencias] = useState<Preferencia[]>([])
  const [alimentos, setAlimentos] = useState<Alimento[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const [alimentoId, setAlimentoId] = useState('')
  const [tipo, setTipo] = useState<TipoPreferencia>('ALERGIA')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let activo = true
    Promise.all([preferenciasApi.listar(pacienteId), alimentosApi.listarEnMenus()])
      .then(([prefs, alims]) => {
        if (!activo) return
        setPreferencias(prefs)
        setAlimentos(alims)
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
  }, [pacienteId, version])

  const recargar = () => setVersion((v) => v + 1)

  // En el desplegable no se ofrecen los alimentos que ya tienen preferencia (se editan desde la lista)
  const yaRegistrados = new Set(preferencias.map((p) => p.alimentoId))
  const disponibles = alimentos.filter((a) => !yaRegistrados.has(a.id))

  const ordenadas = [...preferencias].sort(
    (a, b) => ORDEN[a.tipo] - ORDEN[b.tipo] || a.alimentoNombre.localeCompare(b.alimentoNombre),
  )

  async function agregar(e: FormEvent) {
    e.preventDefault()
    if (!alimentoId) return
    setGuardando(true)
    setError(null)
    try {
      await preferenciasApi.crear(pacienteId, Number(alimentoId), tipo)
      setAlimentoId('')
      recargar()
    } catch (err) {
      setError(mensajeDe(err))
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarTipo(p: Preferencia, nuevo: TipoPreferencia) {
    setError(null)
    try {
      await preferenciasApi.cambiarTipo(pacienteId, p.id, nuevo)
      recargar()
    } catch (err) {
      setError(mensajeDe(err))
    }
  }

  async function eliminar(p: Preferencia) {
    if (!window.confirm(`¿Quitar la preferencia sobre "${p.alimentoNombre}"?`)) return
    setError(null)
    try {
      await preferenciasApi.eliminar(pacienteId, p.id)
      recargar()
    } catch (err) {
      setError(mensajeDe(err))
    }
  }

  return (
    <section className="mt-6">
      <h2 className="mb-1 text-lg font-semibold">Preferencias y alergias</h2>
      <p className="mb-4 text-sm text-slate-500">
        Solo se pueden elegir alimentos que forman parte de los menús, para poder cruzarlos con el menú del día.
      </p>

      <ErrorBanner mensaje={error} />

      {editable && !cargando && (
        <form onSubmit={agregar} className={`${card} mb-4`}>
          {alimentos.length === 0 ? (
            <p className="text-sm text-slate-500">
              Todavía no hay menús cargados con platos e ingredientes, así que no hay alimentos para elegir.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-48 flex-1">
                <label htmlFor="pref-alimento" className={label}>
                  Alimento
                </label>
                <select
                  id="pref-alimento"
                  className={input}
                  value={alimentoId}
                  onChange={(e) => setAlimentoId(e.target.value)}
                  required
                >
                  <option value="">
                    {disponibles.length === 0 ? 'Ya se registraron todos los alimentos' : 'Elegí un alimento…'}
                  </option>
                  {disponibles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-44">
                <label htmlFor="pref-tipo" className={label}>
                  Tipo
                </label>
                <select
                  id="pref-tipo"
                  className={input}
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoPreferencia)}
                >
                  {TIPOS_PREFERENCIA.map((t) => (
                    <option key={t} value={t}>
                      {TIPO_PREFERENCIA[t].label}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className={btnPrimary} disabled={guardando || !alimentoId}>
                Agregar
              </button>
            </div>
          )}
        </form>
      )}

      {cargando ? (
        <p className="text-slate-500">Cargando preferencias…</p>
      ) : ordenadas.length === 0 ? (
        <p className="text-slate-500">No hay preferencias registradas.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {ordenadas.map((p) => {
            const estilo = TIPO_PREFERENCIA[p.tipo]
            return (
              <li
                key={p.id}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${estilo.badge}`}
                title={estilo.descripcion}
              >
                <span className="font-medium">{p.alimentoNombre}</span>
                {editable ? (
                  <select
                    aria-label={`Tipo de preferencia para ${p.alimentoNombre}`}
                    className="rounded border-0 bg-transparent py-0 text-xs font-semibold uppercase focus:ring-1"
                    value={p.tipo}
                    onChange={(e) => cambiarTipo(p, e.target.value as TipoPreferencia)}
                  >
                    {TIPOS_PREFERENCIA.map((t) => (
                      <option key={t} value={t}>
                        {TIPO_PREFERENCIA[t].label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-semibold uppercase">{estilo.label}</span>
                )}
                {editable && (
                  <button
                    type="button"
                    onClick={() => eliminar(p)}
                    className="ml-1 text-base leading-none opacity-60 hover:opacity-100"
                    aria-label={`Quitar ${p.alimentoNombre}`}
                  >
                    ×
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
