import { useEffect, useState } from 'react'
import { cocinaApi } from '../api/services'
import { TIPOS_REGIMEN } from '../api/types'
import type { TotalizacionComida, Totalizaciones } from '../api/types'
import ErrorBanner from '../components/ErrorBanner'
import { REGIMEN, REGIMEN_CORTO, SECTOR_LABEL, TURNO_LABEL } from '../ui/estados'
import { card, input } from '../ui/styles'
import { aIso, desdeIso, horaDe, listaDelDia } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'

// Totalizaciones (RF06): cuántas raciones de cada régimen hay que producir por piso, para cada comida del día.
// Se arman con las planillas que nutrición fue enviando a cocina (botón "Enviar a cocina" en la planilla):
// mientras falte algún sector, el total de esa comida es parcial y se indica qué sectores faltan.
// La ven cocina, nutrición y administración. Se actualiza sola cada minuto.

export default function TotalizacionesPage() {
  const [fecha, setFecha] = useState(aIso(new Date()))
  const [datos, setDatos] = useState<Totalizaciones | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let activo = true
    cocinaApi
      .totalizaciones(fecha)
      .then((d) => {
        if (!activo) return
        setDatos(d)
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
  }, [fecha, version])

  useEffect(() => {
    const id = window.setInterval(() => setVersion((v) => v + 1), 60_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Totalizaciones</h1>
          <p className="text-sm text-slate-500">
            Raciones por piso y régimen para cada comida, según las planillas enviadas a cocina.
          </p>
        </div>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Fecha</span>
          <input
            type="date"
            className={input}
            value={fecha}
            onChange={(e) => {
              if (!e.target.value) return
              setCargando(true)
              setFecha(e.target.value)
            }}
          />
        </label>
      </div>
      <p className="-mt-3 mb-4 text-xs text-slate-500">Lista del día N.º {listaDelDia(desdeIso(fecha))}</p>

      <ErrorBanner mensaje={error} />

      {cargando && !datos ? (
        <p className="text-slate-500">Cargando totalizaciones…</p>
      ) : (
        datos && (
          <div className="grid gap-5">
            {datos.comidas.map((c) => (
              <TablaComida key={c.turno} comida={c} />
            ))}
          </div>
        )
      )}
    </div>
  )
}

function TablaComida({ comida }: { comida: TotalizacionComida }) {
  const enviados = comida.envios.length
  const esperados = enviados + comida.sectoresPendientes.length
  const completa = comida.sectoresPendientes.length === 0 && enviados > 0
  const celda = 'border border-slate-300 px-2 py-1.5 text-center'

  return (
    <section className={card}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{TURNO_LABEL[comida.turno]}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            completa
              ? 'bg-emerald-100 text-emerald-800'
              : enviados > 0
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-100 text-slate-600'
          }`}
        >
          {completa ? 'Completa' : `${enviados} de ${esperados} sectores enviados`}
        </span>
      </div>

      {enviados === 0 ? (
        <p className="text-sm text-slate-500">Todavía no se envió ninguna planilla para esta comida.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-xs">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">PISO</th>
                  {TIPOS_REGIMEN.map((r) => (
                    <th key={r} className="border border-slate-300 px-1 py-1.5" title={REGIMEN[r].label}>
                      {REGIMEN_CORTO[r]}
                    </th>
                  ))}
                  <th className="border border-slate-300 px-2 py-1.5">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {comida.pisos.map((p) => (
                  <tr key={p.piso}>
                    <td className="border border-slate-300 px-2 py-1.5 font-medium">Piso {p.piso}</td>
                    {TIPOS_REGIMEN.map((r) => (
                      <td key={r} className={celda}>
                        {p.porRegimen[r] ?? ''}
                      </td>
                    ))}
                    <td className={`${celda} font-semibold`}>{p.total}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-semibold">
                  <td className="border border-slate-300 px-2 py-1.5 text-xs">TOTAL</td>
                  {TIPOS_REGIMEN.map((r) => (
                    <td key={r} className={celda}>
                      {comida.totalPorRegimen[r] ?? ''}
                    </td>
                  ))}
                  <td className={`${celda} text-base`}>{comida.total}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Enviados:{' '}
            {comida.envios
              .map((e) => `${SECTOR_LABEL[e.sector]} ${horaDe(e.fechaHoraEnvio)} (${e.nutricionista})`)
              .join(' · ')}
          </p>
        </>
      )}

      {comida.sectoresPendientes.length > 0 && (
        <p className="mt-1 text-xs font-medium text-amber-700">
          Faltan enviar: {comida.sectoresPendientes.map((s) => SECTOR_LABEL[s]).join(', ')}
          {enviados > 0 && ' — el total de esta comida todavía es parcial.'}
        </p>
      )}
    </section>
  )
}
