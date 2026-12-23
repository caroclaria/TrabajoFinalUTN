import { useEffect, useState } from 'react'
import { cocinaApi } from '../api/services'
import type { RegistroComida } from '../api/types'
import ErrorBanner from '../components/ErrorBanner'
import { SECTOR_LABEL, TURNO_LABEL } from '../ui/estados'
import { btnPrimary, btnSecondary, cardTabla, input } from '../ui/styles'
import { aIso, desdeIso, horaDe, listaDelDia } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'
import { firmasDe } from '../utils/firmas'
import { armarPlanillas } from '../utils/planilla'

// Registros (trazabilidad, RF03/RF06): cada planilla que nutrición envió a cocina queda guardada y se puede
// volver a ver en PDF. Una entrada por día y comida, con el nombre de archivo "día · comida · lista".
// El PDF se arma con la copia que se guardó al enviar (que no se puede modificar), así que es exactamente
// la planilla que recibió cocina, con la firma y la hora de envío de cada sector.

function haceDias(dias: number): string {
  const d = new Date()
  d.setDate(d.getDate() - dias)
  return aIso(d)
}

function fechaLarga(iso: string): string {
  const [anio, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${anio}`
}

export default function RegistrosPage() {
  const [desde, setDesde] = useState(haceDias(30))
  const [hasta, setHasta] = useState(aIso(new Date()))
  const [registros, setRegistros] = useState<RegistroComida[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generando, setGenerando] = useState<string | null>(null)

  useEffect(() => {
    let activo = true
    cocinaApi
      .registros(desde, hasta)
      .then((r) => {
        if (!activo) return
        setRegistros(r)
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
  }, [desde, hasta])

  // Arma el PDF de una comida a partir de lo que se envió. "ver" lo abre en otra pestaña; si no, lo descarga.
  async function pdf(r: RegistroComida, modo: 'ver' | 'descargar') {
    const clave = `${r.fecha}-${r.turno}-${modo}`
    // La pestaña se abre YA (en el click); si se abre después de esperar al servidor, el navegador la bloquea
    const ventana = modo === 'ver' ? window.open('', '_blank') : null
    setGenerando(clave)
    try {
      const fecha = desdeIso(r.fecha)
      const lista = listaDelDia(fecha)
      const [comida, modulo] = await Promise.all([
        cocinaApi.comida(r.turno, r.fecha),
        import('../utils/planillaPdf'),
      ])
      const opciones = { fecha, lista, turno: r.turno, firmas: firmasDe(comida.envios) }
      const planillas = armarPlanillas(comida.camas)
      if (ventana) {
        modulo.mostrarPlanillasPdf(planillas, opciones, ventana)
      } else {
        modulo.descargarPlanillasPdf(planillas, opciones, modulo.nombreRegistro(fecha, r.turno, lista))
      }
    } catch (e) {
      ventana?.close()
      setError(mensajeDe(e))
    } finally {
      setGenerando(null)
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Registros</h1>
          <p className="text-sm text-slate-500">Planillas enviadas a cocina, por día y comida.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <label>
            <span className="mb-1 block font-medium text-slate-700">Desde</span>
            <input
              type="date"
              className={input}
              value={desde}
              max={hasta}
              onChange={(e) => e.target.value && setDesde(e.target.value)}
            />
          </label>
          <label>
            <span className="mb-1 block font-medium text-slate-700">Hasta</span>
            <input
              type="date"
              className={input}
              value={hasta}
              min={desde}
              onChange={(e) => e.target.value && setHasta(e.target.value)}
            />
          </label>
        </div>
      </div>

      <ErrorBanner mensaje={error} />

      {cargando ? (
        <p className="text-slate-500">Cargando registros…</p>
      ) : registros.length === 0 ? (
        <p className="text-slate-500">No hay planillas enviadas entre esas fechas.</p>
      ) : (
        <div className={cardTabla}>
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Archivo</th>
                <th className="px-4 py-2.5">Sectores enviados</th>
                <th className="px-4 py-2.5 text-center">Internados</th>
                <th className="px-4 py-2.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registros.map((r) => {
                const lista = listaDelDia(desdeIso(r.fecha))
                const ocupado = generando?.startsWith(`${r.fecha}-${r.turno}`) ?? false
                return (
                  <tr key={`${r.fecha}-${r.turno}`} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        <span className="mr-1.5 rounded bg-red-100 px-1 text-[10px] font-bold text-red-700">PDF</span>
                        {fechaLarga(r.fecha)} · {TURNO_LABEL[r.turno]} · Lista {lista}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        planilla_{r.fecha}_{r.turno.toLowerCase()}_lista-{lista}.pdf
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.envios.map((e) => (
                        <span key={e.id} className="block">
                          <strong className="text-slate-800">{SECTOR_LABEL[e.sector]}</strong>{' '}
                          {horaDe(e.fechaHoraEnvio)} · {e.nutricionista}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-center">{r.internados}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className={btnPrimary}
                          disabled={ocupado}
                          onClick={() => pdf(r, 'ver')}
                        >
                          Ver
                        </button>
                        <button
                          type="button"
                          className={btnSecondary}
                          disabled={ocupado}
                          onClick={() => pdf(r, 'descargar')}
                        >
                          {ocupado ? 'Generando…' : 'Descargar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
