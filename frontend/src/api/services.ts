// Un objeto por recurso del backend, con una función por endpoint.
import { request } from './client'
import type {
  Alimento,
  Cama,
  ComidaCocina,
  EnvioResumen,
  Evolucion,
  EstadoCama,
  LoginResponse,
  Matching,
  Menu,
  Nutricionista,
  Paciente,
  Perfil,
  PlanillaCama,
  Preferencia,
  RegistroComida,
  Rol,
  Sector,
  TipoPreferencia,
  TipoRegimen,
  Totalizaciones,
  TurnoComida,
  Usuario,
} from './types'

export const authApi = {
  login: (username: string, password: string) =>
    request<LoginResponse>('/api/auth/login', { method: 'POST', body: { username, password }, auth: false }),
  me: () => request<Perfil>('/api/auth/me'),
}

export interface CamaForm {
  numero: string
  piso: number
  sector: Sector
}

export const camasApi = {
  listar: () => request<Cama[]>('/api/camas'),
  crear: (data: CamaForm) => request<Cama>('/api/camas', { method: 'POST', body: data }),
  editar: (id: number, data: CamaForm) => request<Cama>(`/api/camas/${id}`, { method: 'PUT', body: data }),
  cambiarEstado: (id: number, estado: EstadoCama) =>
    request<Cama>(`/api/camas/${id}/estado?estado=${estado}`, { method: 'PATCH' }),
  asignar: (id: number, pacienteId: number) =>
    request<Cama>(`/api/camas/${id}/asignar`, { method: 'POST', body: { pacienteId } }),
  desasignar: (id: number) => request<Cama>(`/api/camas/${id}/desasignar`, { method: 'POST' }),
  // Mueve al paciente desde su cama actual (si tiene) a esta, en una sola transacción
  trasladar: (id: number, pacienteId: number) =>
    request<Cama>(`/api/camas/${id}/trasladar`, { method: 'POST', body: { pacienteId } }),
  eliminar: (id: number) => request<void>(`/api/camas/${id}`, { method: 'DELETE' }),
}

export interface PacienteForm {
  nombre: string
  apellido: string
  diagnosticoBase: string
  fechaIngreso?: string
}

export const pacientesApi = {
  listar: (soloInternados: boolean) =>
    request<Paciente[]>(`/api/pacientes?soloInternados=${soloInternados}`),
  obtener: (id: number) => request<Paciente>(`/api/pacientes/${id}`),
  crear: (data: PacienteForm) => request<Paciente>('/api/pacientes', { method: 'POST', body: data }),
  editar: (id: number, data: PacienteForm) =>
    request<Paciente>(`/api/pacientes/${id}`, { method: 'PUT', body: data }),
  darAlta: (id: number) => request<Paciente>(`/api/pacientes/${id}/alta`, { method: 'PATCH' }),
  evoluciones: (id: number) => request<Evolucion[]>(`/api/pacientes/${id}/evoluciones`),
  crearEvolucion: (id: number, nota: string) =>
    request<Evolucion>(`/api/pacientes/${id}/evoluciones`, { method: 'POST', body: { nota } }),
}

export const usuariosApi = {
  listar: () => request<Usuario[]>('/api/usuarios'),
  crear: (data: { username: string; password: string; rol: Rol }) =>
    request<Usuario>('/api/usuarios', { method: 'POST', body: data }),
  editar: (id: number, data: { rol?: Rol; activo?: boolean }) =>
    request<Usuario>(`/api/usuarios/${id}`, { method: 'PUT', body: data }),
  eliminar: (id: number) => request<void>(`/api/usuarios/${id}`, { method: 'DELETE' }),
}

export interface NutricionistaCreateForm {
  username: string
  password: string
  nombre: string
  apellido: string
  matricula: string
}

export const nutricionistasApi = {
  listar: () => request<Nutricionista[]>('/api/nutricionistas'),
  crear: (data: NutricionistaCreateForm) =>
    request<Nutricionista>('/api/nutricionistas', { method: 'POST', body: data }),
  editar: (id: number, data: { nombre: string; apellido: string }) =>
    request<Nutricionista>(`/api/nutricionistas/${id}`, { method: 'PUT', body: data }),
  eliminar: (id: number) => request<void>(`/api/nutricionistas/${id}`, { method: 'DELETE' }),
}

export const alimentosApi = {
  // Solo los alimentos que son ingrediente de algún plato de algún menú
  listarEnMenus: () => request<Alimento[]>('/api/alimentos?enMenus=true'),
}

export const preferenciasApi = {
  listar: (pacienteId: number) => request<Preferencia[]>(`/api/pacientes/${pacienteId}/preferencias`),
  crear: (pacienteId: number, alimentoId: number, tipo: TipoPreferencia) =>
    request<Preferencia>(`/api/pacientes/${pacienteId}/preferencias`, {
      method: 'POST',
      body: { alimentoId, tipo },
    }),
  cambiarTipo: (pacienteId: number, preferenciaId: number, tipo: TipoPreferencia) =>
    request<Preferencia>(`/api/pacientes/${pacienteId}/preferencias/${preferenciaId}`, {
      method: 'PUT',
      body: { tipo },
    }),
  eliminar: (pacienteId: number, preferenciaId: number) =>
    request<void>(`/api/pacientes/${pacienteId}/preferencias/${preferenciaId}`, { method: 'DELETE' }),
}

export const regimenApi = {
  indicar: (pacienteId: number, tipoRegimen: TipoRegimen) =>
    request<{ pacienteId: number; tipoRegimen: TipoRegimen }>(`/api/pacientes/${pacienteId}/regimen`, {
      method: 'PUT',
      body: { tipoRegimen },
    }),
}

export const matchingApi = {
  // Menú que le corresponde al paciente según su régimen, para un día del ciclo y turno
  evaluar: (pacienteId: number, numeroLista: number, turno: TurnoComida) =>
    request<Matching>(`/api/pacientes/${pacienteId}/matching?numeroLista=${numeroLista}&turno=${turno}`),
}

export const menusApi = {
  // Todos los menús de un día del ciclo (todos los regímenes y turnos)
  porLista: (numeroLista: number) => request<Menu[]>(`/api/menus?numeroLista=${numeroLista}`),
}

export const cocinaApi = {
  // Planilla en vivo (la de trabajo de nutrición)
  planilla: () => request<PlanillaCama[]>('/api/cocina/planilla'),
  // Enviar a cocina la planilla de un sector para una comida de hoy (solo nutricionistas). Queda cerrada.
  enviar: (sector: Sector, turno: TurnoComida) =>
    request<EnvioResumen>('/api/cocina/envios', { method: 'POST', body: { sector, turno } }),
  // Lo enviado para una comida (sin fecha = hoy)
  comida: (turno: TurnoComida, fecha?: string) =>
    request<ComidaCocina>(`/api/cocina/comidas?turno=${turno}${fecha ? `&fecha=${fecha}` : ''}`),
  // Registro de planillas enviadas por día y comida (sin fechas = últimos 30 días)
  registros: (desde: string, hasta: string) =>
    request<RegistroComida[]>(`/api/cocina/registros?desde=${desde}&hasta=${hasta}`),
  totalizaciones: (fecha?: string) =>
    request<Totalizaciones>(`/api/cocina/totalizaciones${fecha ? `?fecha=${fecha}` : ''}`),
  // Nota para cocina/camareros del paciente (solo nutrición y administración pueden guardarla)
  guardarObservacion: (pacienteId: number, texto: string) =>
    request<{ texto: string | null }>(`/api/pacientes/${pacienteId}/observacion-cocina`, {
      method: 'PUT',
      body: { texto },
    }),
}
