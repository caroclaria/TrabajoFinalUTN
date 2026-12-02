import { TIPOS_REGIMEN } from '../api/types'
import type { AlertaAlimentaria, Menu, PlanillaCama, Sector, TipoRegimen } from '../api/types'
import { TURNO_LABEL } from '../ui/estados'

// Agrupa las camas de la planilla de cocina por sector (una planilla por sector, como en papel)

export interface PlanillaSector {
  sector: Sector
  pisos: number[]
  filas: PlanillaCama[]
  totales: Record<TipoRegimen, number>
  internados: number
  sinRegimen: number
}

export function armarPlanillas(camas: PlanillaCama[]): PlanillaSector[] {
  const porSector = new Map<Sector, PlanillaCama[]>()
  for (const c of camas) {
    porSector.set(c.sector, [...(porSector.get(c.sector) ?? []), c])
  }

  return [...porSector.entries()]
    .map(([sector, filas]) => {
      const ordenadas = [...filas].sort(
        (a, b) => a.piso - b.piso || a.camaNumero.localeCompare(b.camaNumero, 'es', { numeric: true }),
      )
      const totales = Object.fromEntries(TIPOS_REGIMEN.map((r) => [r, 0])) as Record<TipoRegimen, number>
      for (const f of ordenadas) if (f.tipoRegimen) totales[f.tipoRegimen]++
      return {
        sector,
        pisos: [...new Set(ordenadas.map((f) => f.piso))].sort((a, b) => a - b),
        filas: ordenadas,
        totales,
        internados: ordenadas.filter((f) => f.pacienteId !== null).length,
        sinRegimen: ordenadas.filter((f) => f.pacienteId !== null && !f.tipoRegimen).length,
      }
    })
    .sort((a, b) => a.pisos[0] - b.pisos[0] || a.sector.localeCompare(b.sector))
}

// "Piso 3" o "Pisos 1 y 2"
export function textoPisos(pisos: number[]): string {
  if (pisos.length === 1) return `Piso ${pisos[0]}`
  return `Pisos ${pisos.slice(0, -1).join(', ')} y ${pisos[pisos.length - 1]}`
}

// Texto de observaciones de una cama: alertas alimentarias, o aviso si falta indicar el régimen
const PREFIJO: Record<AlertaAlimentaria['tipo'], string> = {
  ALERGIA: 'ALERGIA',
  INTOLERANCIA: 'Intol.',
  RECHAZO: 'No come',
  ACEPTADO: '',
}

export function textoAlertas(alertas: AlertaAlimentaria[]): string {
  const grupos = new Map<string, string[]>()
  for (const a of alertas) {
    if (a.tipo === 'ACEPTADO') continue
    grupos.set(PREFIJO[a.tipo], [...(grupos.get(PREFIJO[a.tipo]) ?? []), a.alimentoNombre])
  }
  return [...grupos.entries()].map(([pref, nombres]) => `${pref}: ${nombres.join(', ')}`).join(' · ')
}

// Para cada régimen: qué alimentos aparecen en el menú del día y en qué platos.
// Ej: GENERAL -> { idHuevo: ['Milanesa de carne con puré (almuerzo)', 'Flan casero (almuerzo)'] }
export type AlimentosDelDia = Map<TipoRegimen, Map<number, string[]>>

export function alimentosDelDia(menus: Menu[]): AlimentosDelDia {
  const porRegimen: AlimentosDelDia = new Map()
  for (const menu of menus) {
    const alimentos = porRegimen.get(menu.tipoRegimen) ?? new Map<number, string[]>()
    for (const plato of menu.platos) {
      const donde = `${plato.nombre} (${TURNO_LABEL[menu.turnoComida].toLowerCase()})`
      for (const ing of plato.ingredientes) {
        const lista = alimentos.get(ing.alimentoId) ?? []
        if (!lista.includes(donde)) lista.push(donde)
        alimentos.set(ing.alimentoId, lista)
      }
    }
    porRegimen.set(menu.tipoRegimen, alimentos)
  }
  return porRegimen
}
