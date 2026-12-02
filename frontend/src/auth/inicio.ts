import type { Rol } from '../api/types'

// Pantalla principal de cada rol: adonde se entra después del login y adonde se vuelve
// si se intenta abrir una página sin permiso. Cocina y nutrición trabajan desde la planilla;
// administración, desde el panel de camas.
export function inicioPara(rol: Rol): string {
  return rol === 'ADMINISTRADOR' ? '/camas' : '/cocina'
}
