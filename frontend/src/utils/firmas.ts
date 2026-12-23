import type { EnvioResumen, Sector } from '../api/types'
import { horaDe } from './ciclo'

// Texto de "firma" de cada sector enviado, para el pie de la planilla en PDF:
// "Enviada a cocina el 03/12/2026 a las 11:32 por Laura Pérez (Mat. MP-1234)"
export function firmasDe(envios: EnvioResumen[]): Partial<Record<Sector, string>> {
  return Object.fromEntries(
    envios.map((e) => {
      const [anio, mes, dia] = e.fecha.split('-')
      return [
        e.sector,
        `Enviada a cocina el ${dia}/${mes}/${anio} a las ${horaDe(e.fechaHoraEnvio)} por ${e.nutricionista} (Mat. ${e.matricula})`,
      ]
    }),
  )
}
