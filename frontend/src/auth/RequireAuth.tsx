import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Rol } from '../api/types'
import { inicioPara } from './inicio'
import { useAuth } from './useAuth'

// Protege una ruta: sin sesión → login; con sesión pero sin el rol necesario → pantalla principal de su rol.
export default function RequireAuth({ roles, children }: { roles?: Rol[]; children: ReactNode }) {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(session.rol)) return <Navigate to={inicioPara(session.rol)} replace />
  return <>{children}</>
}

// Para rutas desconocidas o la raíz: manda a cada uno a su pantalla principal
export function IrAlInicio() {
  const { session } = useAuth()
  return <Navigate to={session ? inicioPara(session.rol) : '/login'} replace />
}
