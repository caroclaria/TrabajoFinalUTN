import { Route, Routes } from 'react-router-dom'
import RequireAuth, { IrAlInicio } from './auth/RequireAuth'
import Layout from './components/Layout'
import CamasPage from './pages/CamasPage'
import CocinaPage from './pages/CocinaPage'
import LoginPage from './pages/LoginPage'
import MatchingPage from './pages/MatchingPage'
import MenusPage from './pages/MenusPage'
import PacienteDetallePage from './pages/PacienteDetallePage'
import PacientesPage from './pages/PacientesPage'
import PerfilPage from './pages/PerfilPage'
import RegistrosPage from './pages/RegistrosPage'
import TotalizacionesPage from './pages/TotalizacionesPage'
import UsuariosPage from './pages/UsuariosPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Todo lo que está adentro de este bloque exige sesión iniciada y comparte el Layout (menú superior) */}
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route
          path="/camas"
          element={
            <RequireAuth roles={['ADMINISTRADOR', 'NUTRICIONISTA']}>
              <CamasPage />
            </RequireAuth>
          }
        />
        <Route path="/perfil" element={<PerfilPage />} />
        <Route
          path="/pacientes"
          element={
            <RequireAuth roles={['ADMINISTRADOR', 'NUTRICIONISTA']}>
              <PacientesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/pacientes/:id"
          element={
            <RequireAuth roles={['ADMINISTRADOR', 'NUTRICIONISTA']}>
              <PacienteDetallePage />
            </RequireAuth>
          }
        />
        <Route path="/cocina" element={<CocinaPage />} />
        <Route path="/totalizaciones" element={<TotalizacionesPage />} />
        <Route path="/registros" element={<RegistrosPage />} />
        <Route
          path="/menus"
          element={
            <RequireAuth roles={['ADMINISTRADOR', 'NUTRICIONISTA']}>
              <MenusPage />
            </RequireAuth>
          }
        />
        <Route
          path="/matching"
          element={
            <RequireAuth roles={['ADMINISTRADOR', 'NUTRICIONISTA']}>
              <MatchingPage />
            </RequireAuth>
          }
        />
        <Route
          path="/usuarios"
          element={
            <RequireAuth roles={['ADMINISTRADOR']}>
              <UsuariosPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route path="*" element={<IrAlInicio />} />
    </Routes>
  )
}
