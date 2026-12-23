// Tipos que reflejan los DTOs del backend (lo que devuelve y espera la API)

export const ROLES = ['ADMINISTRADOR', 'NUTRICIONISTA', 'COCINA'] as const
export type Rol = (typeof ROLES)[number]

export const SECTORES = [
  'PEDIATRIA',
  'MATERNIDAD',
  'CIRUGIA',
  'CLINICA',
  'TERAPIA',
  'TRAUMATOLOGIA',
  'UROLOGIA',
] as const
export type Sector = (typeof SECTORES)[number]

export const ESTADOS_CAMA = ['DISPONIBLE', 'OCUPADA', 'MANTENIMIENTO', 'BLOQUEADA'] as const
export type EstadoCama = (typeof ESTADOS_CAMA)[number]

export interface LoginResponse {
  token: string
  username: string
  rol: Rol
}

// Perfil del usuario logueado (GET /api/auth/me). Los datos profesionales solo existen si es nutricionista.
export interface Perfil {
  id: number
  username: string
  rol: Rol
  nombre: string | null
  apellido: string | null
  matricula: string | null
}

export interface Usuario {
  id: number
  username: string
  rol: Rol
  activo: boolean
}

export interface Nutricionista {
  id: number
  nombre: string
  apellido: string
  matricula: string
}

export interface Cama {
  id: number
  numero: string
  piso: number
  sector: Sector
  estado: EstadoCama
  pacienteId: number | null
  pacienteNombre: string | null
}

export interface Paciente {
  id: number
  nombre: string
  apellido: string
  diagnosticoBase: string | null
  historiaClinicaId: number
  fechaIngreso: string
  fechaAlta: string | null
  camaId: number | null
  camaNumero: string | null
  camaPiso: number | null
  camaSector: Sector | null
  tipoRegimen: TipoRegimen | null
}

export interface Evolucion {
  id: number
  fechaHora: string
  nota: string
  nutricionistaNombre: string
  nutricionistaApellido: string
  nutricionistaMatricula: string
}

export interface Alimento {
  id: number
  nombre: string
}

export const TIPOS_PREFERENCIA = ['ALERGIA', 'INTOLERANCIA', 'RECHAZO', 'ACEPTADO'] as const
export type TipoPreferencia = (typeof TIPOS_PREFERENCIA)[number]

export type SeveridadConflicto = 'NINGUNA' | 'BAJA' | 'ALTA' | 'CRITICA'

export interface Preferencia {
  id: number
  pacienteId: number
  alimentoId: number
  alimentoNombre: string
  tipo: TipoPreferencia
  severidad: SeveridadConflicto
}

export const TIPOS_REGIMEN = [
  'GENERAL',
  'LIQUIDO',
  'BLANDO',
  'BLANDO_CON_POLLO',
  'BLANDO_MASTICATORIO',
  'HIPOSODICO',
  'DIABETICO',
  'CELIACO',
  'INDIVIDUAL',
] as const
export type TipoRegimen = (typeof TIPOS_REGIMEN)[number]

export const TURNOS = ['DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA'] as const
export type TurnoComida = (typeof TURNOS)[number]

// Resultado del motor de matching (RF05)
export interface Conflicto {
  alimentoId: number
  alimentoNombre: string
  tipo: TipoPreferencia
  severidad: SeveridadConflicto
}

export interface PlatoEvaluado {
  platoId: number
  nombre: string
  apto: boolean
  severidad: SeveridadConflicto
  conflictos: Conflicto[]
  reemplazos: { id: number; nombre: string }[]
}

export interface Matching {
  pacienteId: number
  menuId: number
  numeroLista: number
  tipoRegimen: TipoRegimen
  turnoComida: TurnoComida
  apto: boolean
  severidad: SeveridadConflicto
  platos: PlatoEvaluado[]
}

// Catálogo de menús (GET /api/menus)
export interface Ingrediente {
  alimentoId: number
  alimentoNombre: string
  cantidad: number
  unidadMedida: string | null
}

export type CategoriaPlato = 'ENTRADA' | 'PRINCIPAL' | 'POSTRE'

export interface Plato {
  id: number
  nombre: string
  categoria: CategoriaPlato | null
  ingredientes: Ingrediente[]
}

export interface Menu {
  id: number
  numeroLista: number
  tipoRegimen: TipoRegimen
  turnoComida: TurnoComida
  platos: Plato[]
}

// Planilla de cocina (GET /api/cocina/planilla): una fila por cama
export interface AlertaAlimentaria {
  alimentoId: number
  alimentoNombre: string
  tipo: TipoPreferencia
}

export interface PlanillaCama {
  camaId: number
  camaNumero: string
  piso: number
  sector: Sector
  estado: EstadoCama
  pacienteId: number | null
  pacienteNombre: string | null
  tipoRegimen: TipoRegimen | null
  alertas: AlertaAlimentaria[]
  observacion: string | null
}

// Envío de la planilla de un sector a cocina para una comida del día (POST /api/cocina/envios)
export interface EnvioResumen {
  id: number
  fecha: string // "2026-12-03"
  turno: TurnoComida
  sector: Sector
  fechaHoraEnvio: string // "2026-12-03T11:32:05"
  nutricionista: string
  matricula: string
  internados: number
}

// Lo que ve cocina para una comida (GET /api/cocina/comidas): planillas enviadas y sectores que faltan
export interface ComidaCocina {
  fecha: string
  turno: TurnoComida
  envios: EnvioResumen[]
  sectoresPendientes: Sector[]
  camas: PlanillaCama[]
}

// Totalizaciones (GET /api/cocina/totalizaciones): raciones por piso y régimen de cada comida.
// En los mapas por régimen solo vienen los regímenes con al menos una ración.
export interface TotalPiso {
  piso: number
  porRegimen: Partial<Record<TipoRegimen, number>>
  total: number
}

export interface TotalizacionComida {
  turno: TurnoComida
  envios: EnvioResumen[]
  sectoresPendientes: Sector[]
  pisos: TotalPiso[]
  totalPorRegimen: Partial<Record<TipoRegimen, number>>
  total: number
}

export interface Totalizaciones {
  fecha: string
  comidas: TotalizacionComida[]
}

// Registro de planillas enviadas (GET /api/cocina/registros): una entrada por día y comida
export interface RegistroComida {
  fecha: string
  turno: TurnoComida
  envios: EnvioResumen[]
  internados: number
}
