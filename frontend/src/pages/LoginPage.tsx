import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import ErrorBanner from '../components/ErrorBanner'
import { inicioPara } from '../auth/inicio'
import { useAuth } from '../auth/useAuth'
import { btnPrimary, card, input, label } from '../ui/styles'
import { mensajeDe } from '../utils/errores'

export default function LoginPage() {
  const { session, login } = useAuth()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Con sesión iniciada (o recién iniciada) no se muestra el login: se va a la página de la que venía
  // o, si no venía de ninguna, a la pantalla principal de su rol (cocina -> planilla, el resto -> camas).
  // Si la página de origen no corresponde a su rol, RequireAuth lo vuelve a mandar a su inicio.
  if (session) {
    const desde = (location.state as { from?: string } | null)?.from
    return <Navigate to={desde ?? inicioPara(session.rol)} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      // Al guardarse la sesión el componente se vuelve a renderizar y el bloque de arriba redirige
      await login(username.trim(), password)
    } catch (err) {
      setError(mensajeDe(err))
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className={`${card} w-full max-w-sm`}>
        <h1 className="text-xl font-semibold text-emerald-700">Sanatorio Unidos por la Salud</h1>
        <p className="mb-5 text-sm text-slate-500">Gestión y trazabilidad dietoterápica</p>

        <ErrorBanner mensaje={error} />

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className={label}>
              Usuario
            </label>
            <input
              id="username"
              className={input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="password" className={label}>
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              className={input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className={`${btnPrimary} w-full`} disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}
