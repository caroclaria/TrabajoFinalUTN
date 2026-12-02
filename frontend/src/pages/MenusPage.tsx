import { useEffect, useState } from 'react'
import { menusApi } from '../api/services'
import { TIPOS_REGIMEN, TURNOS } from '../api/types'
import type { CategoriaPlato, Menu, Plato, TipoRegimen, TurnoComida } from '../api/types'
import ErrorBanner from '../components/ErrorBanner'
import { REGIMEN, TURNO_LABEL } from '../ui/estados'
import { btnSecondary, card, input, label } from '../ui/styles'
import { LISTAS_CICLO, aIso, desdeIso, listaDelDia, proximasFechas } from '../utils/ciclo'
import { mensajeDe } from '../utils/errores'

// Menú del día para nutrición (RF04): muestra los menús de una lista del ciclo para todos los regímenes.
// Por defecto, la lista que sale hoy; se puede buscar por fecha (qué lista sale ese día)
// o por número de lista (qué días sale).

type Modo = 'fecha' | 'lista'

// Regímenes que se muestran por defecto (los de mayor demanda en el servicio)
const REGIMENES_PRINCIPALES: TipoRegimen[] = ['GENERAL', 'HIPOSODICO', 'BLANDO_MASTICATORIO', 'DIABETICO', 'CELIACO']

// Turnos que se muestran siempre; desayuno y merienda solo aparecen si hay menús cargados para ellos
const TURNOS_FIJOS: TurnoComida[] = ['ALMUERZO', 'CENA']

// Etiqueta corta del lugar del plato en el menú (el backend ya los manda en orden: entrada, principal, postre)
const CATEGORIA_LABEL: Record<CategoriaPlato, string> = { ENTRADA: 'Entrada', PRINCIPAL: 'Principal', POSTRE: 'Postre' }

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

function fechaLarga(d: Date): string {
  return `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function MenusPage() {
  const hoyIso = aIso(new Date())
  const [modo, setModo] = useState<Modo>('fecha')
  const [fecha, setFecha] = useState(hoyIso)
  const [listaElegida, setListaElegida] = useState(listaDelDia())
  const [regimenesElegidos, setRegimenesElegidos] = useState<TipoRegimen[]>(REGIMENES_PRINCIPALES)
  const [turno, setTurno] = useState<TurnoComida | ''>('')
  const [mostrarIngredientes, setMostrarIngredientes] = useState(false)

  // La lista a mostrar sale de la fecha o del selector, según el modo
  const lista = modo === 'fecha' && fecha ? listaDelDia(desdeIso(fecha)) : listaElegida

  const [menus, setMenus] = useState<Menu[]>([])
  const [error, setError] = useState<string | null>(null)
  const [listaCargada, setListaCargada] = useState<number | null>(null)
  const cargando = listaCargada !== lista

  useEffect(() => {
    let activo = true
    menusApi
      .porLista(lista)
      .then((res) => {
        if (!activo) return
        setMenus(res)
        setError(null)
      })
      .catch((e: unknown) => {
        if (activo) setError(mensajeDe(e))
      })
      .finally(() => {
        if (activo) setListaCargada(lista)
      })
    return () => {
      activo = false
    }
  }, [lista])

  function volverAHoy() {
    setModo('fecha')
    setFecha(hoyIso)
    setListaElegida(listaDelDia())
  }

  const esHoy = lista === listaDelDia()
  // Se respeta el orden estándar de los regímenes, no el orden en que se fueron tildando
  const regimenes = TIPOS_REGIMEN.filter((r) => regimenesElegidos.includes(r))
  const turnosAMostrar: TurnoComida[] = turno
    ? [turno]
    : TURNOS.filter((t) => TURNOS_FIJOS.includes(t) || menus.some((m) => m.turnoComida === t))

  function alternarRegimen(r: TipoRegimen) {
    setRegimenesElegidos((actual) => (actual.includes(r) ? actual.filter((x) => x !== r) : [...actual, r]))
  }

  const sonLosPrincipales =
    regimenesElegidos.length === REGIMENES_PRINCIPALES.length &&
    REGIMENES_PRINCIPALES.every((r) => regimenesElegidos.includes(r))

  const menuDe = (r: TipoRegimen, t: TurnoComida) => menus.find((m) => m.tipoRegimen === r && m.turnoComida === t)

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Menú del día</h1>
        <p className="text-sm text-slate-500">
          Menú cíclico de {LISTAS_CICLO} listas: cada día sale una lista, para todos los regímenes.
        </p>
      </div>

      {/* Filtros */}
      <div className={`${card} mb-4`}>
        <div className="mb-4 inline-flex rounded-md border border-slate-300 p-0.5 text-sm">
          {(['fecha', 'lista'] as Modo[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                // Al cambiar de modo se mantiene la lista que se está viendo
                if (m === 'lista') setListaElegida(lista)
                setModo(m)
              }}
              className={`rounded px-3 py-1 font-medium ${
                modo === m ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m === 'fecha' ? 'Por fecha' : 'Por número de lista'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-4">
          {modo === 'fecha' ? (
            <div className="w-48">
              <label htmlFor="menu-fecha" className={label}>
                Fecha
              </label>
              <input
                id="menu-fecha"
                type="date"
                className={input}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </div>
          ) : (
            <div className="w-40">
              <label htmlFor="menu-lista" className={label}>
                Lista
              </label>
              <select
                id="menu-lista"
                className={input}
                value={listaElegida}
                onChange={(e) => setListaElegida(Number(e.target.value))}
              >
                {Array.from({ length: LISTAS_CICLO }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Lista {n}
                    {n === listaDelDia() ? ' (hoy)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="w-40">
            <label htmlFor="menu-turno" className={label}>
              Turno
            </label>
            <select
              id="menu-turno"
              className={input}
              value={turno}
              onChange={(e) => setTurno(e.target.value as TurnoComida | '')}
            >
              <option value="">Almuerzo y cena</option>
              {TURNOS.map((t) => (
                <option key={t} value={t}>
                  {TURNO_LABEL[t]}
                </option>
              ))}
            </select>
          </div>

          {!(modo === 'fecha' && fecha === hoyIso) && (
            <button type="button" className={btnSecondary} onClick={volverAHoy}>
              Volver a hoy
            </button>
          )}

          <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={mostrarIngredientes}
              onChange={(e) => setMostrarIngredientes(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Mostrar ingredientes
          </label>
        </div>

        {/* Regímenes a mostrar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Regímenes:</span>
          {TIPOS_REGIMEN.map((r) => {
            const activo = regimenesElegidos.includes(r)
            return (
              <button
                key={r}
                type="button"
                aria-pressed={activo}
                onClick={() => alternarRegimen(r)}
                className={`rounded-full border px-3 py-0.5 text-xs font-medium transition ${
                  activo ? REGIMEN[r].badge : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600'
                }`}
              >
                {activo ? '✓ ' : ''}
                {REGIMEN[r].label}
              </button>
            )
          })}
          <span className="mx-1 text-slate-300">|</span>
          {!sonLosPrincipales && (
            <button
              type="button"
              className="text-xs text-emerald-700 hover:underline"
              onClick={() => setRegimenesElegidos(REGIMENES_PRINCIPALES)}
            >
              Solo principales
            </button>
          )}
          {regimenesElegidos.length < TIPOS_REGIMEN.length && (
            <button
              type="button"
              className="text-xs text-emerald-700 hover:underline"
              onClick={() => setRegimenesElegidos([...TIPOS_REGIMEN])}
            >
              Ver todos
            </button>
          )}
        </div>

        {/* Equivalencia fecha <-> lista */}
        <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {modo === 'fecha' && fecha ? (
            <>
              El {fechaLarga(desdeIso(fecha))} sale la <strong>Lista {lista}</strong>
              {esHoy && fecha === hoyIso ? ' (hoy)' : ''}.
            </>
          ) : (
            <>
              La <strong>Lista {lista}</strong> sale{esHoy ? ' hoy y' : ''} el{' '}
              {proximasFechas(lista, esHoy ? 4 : 3)
                .filter((d) => aIso(d) !== hoyIso)
                .slice(0, 3)
                .map(fechaLarga)
                .join(', ')}
              .
            </>
          )}
        </p>
      </div>

      <ErrorBanner mensaje={error} />

      {cargando ? (
        <p className="text-slate-500">Cargando menús…</p>
      ) : menus.length === 0 ? (
        <p className="text-slate-500">No hay menús cargados para la lista {lista}.</p>
      ) : regimenes.length === 0 ? (
        <p className="text-slate-500">Elegí al menos un régimen para ver su menú.</p>
      ) : (
        <div className="space-y-4">
          {regimenes.map((r) => (
            <section key={r} className={card}>
              <h2 className="mb-3 flex items-center gap-2">
                <span className={`rounded-full border px-3 py-0.5 text-sm font-semibold ${REGIMEN[r].badge}`}>
                  {REGIMEN[r].label}
                </span>
                <span className="text-sm text-slate-500">Lista {lista}</span>
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {turnosAMostrar.map((t) => (
                  <MenuTurno key={t} turno={t} menu={menuDe(r, t)} mostrarIngredientes={mostrarIngredientes} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function MenuTurno({
  turno,
  menu,
  mostrarIngredientes,
}: {
  turno: TurnoComida
  menu: Menu | undefined
  mostrarIngredientes: boolean
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{TURNO_LABEL[turno]}</h3>
      {!menu || menu.platos.length === 0 ? (
        <p className="text-sm text-slate-400">Sin menú cargado</p>
      ) : (
        <ul className="space-y-1.5">
          {menu.platos.map((p) => (
            <PlatoItem key={p.id} plato={p} mostrarIngredientes={mostrarIngredientes} />
          ))}
        </ul>
      )}
    </div>
  )
}

function PlatoItem({ plato, mostrarIngredientes }: { plato: Plato; mostrarIngredientes: boolean }) {
  return (
    <li className="rounded bg-white px-3 py-2 text-sm shadow-sm">
      {plato.categoria && (
        <span className="mr-2 inline-block w-16 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {CATEGORIA_LABEL[plato.categoria]}
        </span>
      )}
      <span className="font-medium text-slate-800">{plato.nombre}</span>
      {mostrarIngredientes && plato.ingredientes.length > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          {plato.ingredientes
            .map((i) => `${i.alimentoNombre} ${i.cantidad}${i.unidadMedida === 'unidad' ? ' u.' : ` ${i.unidadMedida ?? ''}`}`.trim())
            .join(' · ')}
        </p>
      )}
    </li>
  )
}
