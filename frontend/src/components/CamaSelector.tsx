import { useEffect, useState } from 'react'
import { camasApi } from '../api/services'
import type { Cama, Paciente } from '../api/types'
import { SECTOR_LABEL } from '../ui/estados'
import { input } from '../ui/styles'
import { mensajeDe } from '../utils/errores'

// Selector de cama desde la historia clínica (RF02): asigna, traslada o libera la cama del paciente.
// Solo ofrece la cama actual y las DISPONIBLES, agrupadas por piso y sector.

interface Props {
  paciente: Paciente
  onCambio: () => void
  onError: (mensaje: string) => void
}

export default function CamaSelector({ paciente, onCambio, onError }: Props) {
  const [camas, setCamas] = useState<Cama[]>([])
  const [guardando, setGuardando] = useState(false)

  // Se recarga cuando cambia la cama del paciente, para que la lista de disponibles quede al día
  useEffect(() => {
    let activo = true
    camasApi
      .listar()
      .then((lista) => {
        if (activo) setCamas(lista)
      })
      .catch((e: unknown) => {
        if (activo) onError(mensajeDe(e))
      })
    return () => {
      activo = false
    }
  }, [paciente.camaId, onError])

  const opciones = camas.filter((c) => c.id === paciente.camaId || (c.estado === 'DISPONIBLE' && c.pacienteId === null))

  // Agrupa por "Piso N · Sector" respetando el orden que ya trae el backend (piso, sector, número)
  const grupos = new Map<string, Cama[]>()
  for (const c of opciones) {
    const clave = `Piso ${c.piso} · ${SECTOR_LABEL[c.sector]}`
    grupos.set(clave, [...(grupos.get(clave) ?? []), c])
  }

  async function cambiar(valor: string) {
    if (valor === '') {
      if (!paciente.camaId) return
      if (!window.confirm(`Se liberará la cama ${paciente.camaNumero}. ¿Continuar?`)) return
      await ejecutar(() => camasApi.desasignar(paciente.camaId as number))
      return
    }
    const destino = camas.find((c) => c.id === Number(valor))
    if (!destino) return
    if (paciente.camaId && !window.confirm(`¿Trasladar al paciente de la cama ${paciente.camaNumero} a la ${destino.numero}?`)) {
      return
    }
    await ejecutar(() => camasApi.trasladar(destino.id, paciente.id))
  }

  async function ejecutar(accion: () => Promise<unknown>) {
    setGuardando(true)
    try {
      await accion()
      onCambio()
    } catch (e) {
      onError(mensajeDe(e))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <select
      aria-label="Cama"
      className={`${input} py-1`}
      value={paciente.camaId ?? ''}
      disabled={guardando}
      onChange={(e) => cambiar(e.target.value)}
    >
      <option value="">{paciente.camaId ? 'Liberar cama (sin cama)' : 'Sin cama asignada…'}</option>
      {[...grupos.entries()].map(([grupo, lista]) => (
        <optgroup key={grupo} label={grupo}>
          {lista.map((c) => (
            <option key={c.id} value={c.id}>
              Cama {c.numero}
              {c.id === paciente.camaId ? ' (actual)' : ''}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
