import type { EstadoCama, Sector, SeveridadConflicto, TipoPreferencia, TipoRegimen, TurnoComida } from '../api/types'

// Código de colores estandarizado para el estado de las camas (RNF03)
export const ESTADO_CAMA: Record<EstadoCama, { label: string; card: string; badge: string; dot: string }> = {
  DISPONIBLE: {
    label: 'Disponible',
    card: 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100',
    badge: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
  },
  OCUPADA: {
    label: 'Ocupada',
    card: 'border-rose-300 bg-rose-50 hover:bg-rose-100',
    badge: 'bg-rose-100 text-rose-800',
    dot: 'bg-rose-500',
  },
  MANTENIMIENTO: {
    label: 'Mantenimiento',
    card: 'border-amber-300 bg-amber-50 hover:bg-amber-100',
    badge: 'bg-amber-100 text-amber-800',
    dot: 'bg-amber-500',
  },
  BLOQUEADA: {
    label: 'Bloqueada',
    card: 'border-slate-400 bg-slate-200 hover:bg-slate-300',
    badge: 'bg-slate-300 text-slate-800',
    dot: 'bg-slate-500',
  },
}

export const SECTOR_LABEL: Record<Sector, string> = {
  PEDIATRIA: 'Pediatría',
  MATERNIDAD: 'Maternidad',
  CIRUGIA: 'Cirugía',
  CLINICA: 'Clínica',
  TERAPIA: 'Terapia intensiva',
  TRAUMATOLOGIA: 'Traumatología',
  UROLOGIA: 'Urología',
}

// Código de colores para preferencias y alérgenos (RNF03): alergia = rojo, intolerancia = naranja,
// rechazo = amarillo, aceptado = verde. Coincide con la severidad que calcula el backend.
export const TIPO_PREFERENCIA: Record<TipoPreferencia, { label: string; badge: string; descripcion: string }> = {
  ALERGIA: {
    label: 'Alergia',
    badge: 'bg-red-100 text-red-800 border-red-300',
    descripcion: 'Riesgo para la salud',
  },
  INTOLERANCIA: {
    label: 'Intolerancia',
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    descripcion: 'Malestar digestivo',
  },
  RECHAZO: {
    label: 'Rechazo',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    descripcion: 'No lo come',
  },
  ACEPTADO: {
    label: 'Aceptado',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    descripcion: 'Le gusta / lo come',
  },
}

// Código de colores estandarizado para los regímenes (RNF03)
export const REGIMEN: Record<TipoRegimen, { label: string; badge: string }> = {
  GENERAL: { label: 'General', badge: 'bg-slate-100 text-slate-800 border-slate-300' },
  LIQUIDO: { label: 'Líquido', badge: 'bg-sky-100 text-sky-800 border-sky-300' },
  BLANDO: { label: 'Blando', badge: 'bg-violet-100 text-violet-800 border-violet-300' },
  BLANDO_CON_POLLO: { label: 'Blando con pollo', badge: 'bg-purple-100 text-purple-800 border-purple-300' },
  BLANDO_MASTICATORIO: { label: 'Blando masticatorio', badge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300' },
  HIPOSODICO: { label: 'Hiposódico', badge: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
  DIABETICO: { label: 'Diabético', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  CELIACO: { label: 'Celíaco', badge: 'bg-lime-100 text-lime-800 border-lime-300' },
  INDIVIDUAL: { label: 'Individual', badge: 'bg-teal-100 text-teal-800 border-teal-300' },
}

export const TURNO_LABEL: Record<TurnoComida, string> = {
  DESAYUNO: 'Desayuno',
  ALMUERZO: 'Almuerzo',
  MERIENDA: 'Merienda',
  CENA: 'Cena',
}

// Colores de alerta del matching según la severidad (mismo criterio que las preferencias)
export const SEVERIDAD: Record<SeveridadConflicto, { label: string; card: string; badge: string }> = {
  CRITICA: { label: 'Alergia', card: 'border-red-300 bg-red-50', badge: 'bg-red-600 text-white' },
  ALTA: { label: 'Intolerancia', card: 'border-orange-300 bg-orange-50', badge: 'bg-orange-500 text-white' },
  BAJA: { label: 'Rechazo', card: 'border-amber-300 bg-amber-50', badge: 'bg-amber-400 text-amber-950' },
  NINGUNA: { label: 'Apto', card: 'border-emerald-200 bg-white', badge: 'bg-emerald-600 text-white' },
}

// Abreviaturas de los regímenes para las columnas de la planilla de cocina
export const REGIMEN_CORTO: Record<TipoRegimen, string> = {
  GENERAL: 'GRAL',
  LIQUIDO: 'LÍQ',
  BLANDO: 'BL',
  BLANDO_CON_POLLO: 'BL/P',
  BLANDO_MASTICATORIO: 'BL/M',
  HIPOSODICO: 'HIPO',
  DIABETICO: 'DBT',
  CELIACO: 'CEL',
  INDIVIDUAL: 'IND',
}
