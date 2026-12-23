import type { TurnoComida } from '../api/types'

// El menú es cíclico de 10 listas: cada día corresponde una lista (1 a 10) y al día 11 vuelve a la 1.
// Convención: se cuentan los días desde el 01/01/2026 (lista 1). Así nutrición y cocina
// calculan siempre la misma lista para la misma fecha.
const INICIO_CICLO = Date.UTC(2026, 0, 1)
export const LISTAS_CICLO = 10

export function listaDelDia(fecha: Date = new Date()): number {
  const dia = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  const dias = Math.floor((dia - INICIO_CICLO) / 86_400_000)
  return (((dias % LISTAS_CICLO) + LISTAS_CICLO) % LISTAS_CICLO) + 1
}

// Turno sugerido según la hora: hasta las 15 h se planifica el almuerzo, después la cena
export function turnoSugerido(fecha: Date = new Date()): TurnoComida {
  return fecha.getHours() < 15 ? 'ALMUERZO' : 'CENA'
}

// Comida que se está planificando según la hora (para enviar la planilla a cocina):
// hasta las 9 h el desayuno, hasta las 13 h el almuerzo, hasta las 17 h la merienda y después la cena
export function turnoActual(fecha: Date = new Date()): TurnoComida {
  const h = fecha.getHours()
  if (h < 9) return 'DESAYUNO'
  if (h < 13) return 'ALMUERZO'
  if (h < 17) return 'MERIENDA'
  return 'CENA'
}

// "2026-12-02T11:32:05" -> "11:32"
export function horaDe(fechaHora: string): string {
  return fechaHora.slice(11, 16)
}

// "2026-12-02" -> Date local (sin corrimiento por zona horaria)
export function desdeIso(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

// Date -> "2026-12-02"
export function aIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

// Próximas fechas (desde hoy inclusive) en las que sale una lista del ciclo
export function proximasFechas(lista: number, cantidad: number, desde: Date = new Date()): Date[] {
  const base = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate())
  const offset = (((lista - listaDelDia(base)) % LISTAS_CICLO) + LISTAS_CICLO) % LISTAS_CICLO
  return Array.from({ length: cantidad }, (_, i) => {
    const d = new Date(base)
    d.setDate(base.getDate() + offset + i * LISTAS_CICLO)
    return d
  })
}
