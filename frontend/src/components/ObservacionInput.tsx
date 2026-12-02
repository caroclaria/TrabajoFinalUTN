import { useState } from 'react'
import { mensajeDe } from '../utils/errores'

// Campo de observaciones de la planilla (nota para cocina y camareros).
// Se guarda solo al salir del campo o con Enter; Escape descarta lo escrito.
// Muestra un indicador chico: guardando… / ✓ / error.

interface Props {
  valorInicial: string | null
  onGuardar: (texto: string) => Promise<void>
}

type Estado = 'quieto' | 'guardando' | 'ok' | 'error'

const MAX = 300

export default function ObservacionInput({ valorInicial, onGuardar }: Props) {
  const [texto, setTexto] = useState(valorInicial ?? '')
  const [guardado, setGuardado] = useState(valorInicial ?? '')
  const [estado, setEstado] = useState<Estado>('quieto')
  const [error, setError] = useState<string | null>(null)

  async function guardar() {
    const limpio = texto.trim()
    if (limpio === guardado.trim()) {
      setTexto(guardado)
      return
    }
    setEstado('guardando')
    setError(null)
    try {
      await onGuardar(limpio)
      setGuardado(limpio)
      setTexto(limpio)
      setEstado('ok')
    } catch (e) {
      setEstado('error')
      setError(mensajeDe(e))
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="text"
        value={texto}
        maxLength={MAX}
        placeholder="Agregar nota para cocina…"
        aria-label="Observación para cocina y camareros"
        title={error ?? undefined}
        onChange={(e) => {
          setTexto(e.target.value)
          if (estado !== 'guardando') setEstado('quieto')
        }}
        onBlur={() => void guardar()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setTexto(guardado)
            setEstado('quieto')
            e.currentTarget.blur()
          }
        }}
        className={`w-full rounded border px-2 py-1 text-xs focus:outline-none focus:ring-1 ${
          estado === 'error'
            ? 'border-red-400 focus:ring-red-400'
            : 'border-slate-200 bg-slate-50 focus:border-emerald-500 focus:bg-white focus:ring-emerald-500'
        }`}
      />
      <span className="w-4 shrink-0 text-center text-xs" aria-live="polite">
        {estado === 'guardando' && <span className="text-slate-400">…</span>}
        {estado === 'ok' && <span className="text-emerald-600">✓</span>}
        {estado === 'error' && (
          <span className="font-bold text-red-600" title={error ?? 'No se pudo guardar'}>
            !
          </span>
        )}
      </span>
    </div>
  )
}
