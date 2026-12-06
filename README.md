# Sistema de Gestión y Trazabilidad Dietoterápica

Trabajo Final Integrador — Tecnicatura Universitaria en Programación a Distancia (UTN)

## Descripción

Plataforma web para digitalizar el servicio de alimentación y dietoterapia del Sanatorio "Unidos por la Salud (UxS)": gestión de camas, historias clínicas nutricionales con evoluciones firmadas, regímenes y menús cíclicos, detección automática de incompatibilidades alimentarias (alergias, intolerancias, rechazos) y planilla de cocina.

## Integrantes

- Claria, Carolina
- Diaz, Natalia

**Tutor:** Juan Ignacio Schiavonni

## Sistema en línea

- Frontend (Vercel): _completar con la dirección_
- Backend (Render): _completar con la dirección_

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + TypeScript (Vite) + Tailwind CSS + React Router |
| Backend | Java 17 + Spring Boot |
| Seguridad | Spring Security + JWT (HS256) + BCrypt |
| Persistencia | Spring Data JPA (Hibernate), `ddl-auto=validate` |
| Base de datos | PostgreSQL (Neon) |
| Despliegue | Neon (base) + Render con Docker (backend) + Vercel (frontend) |

## Estructura

```
/frontend   → aplicación React
/backend/tpfinal → API REST Spring Boot (con Dockerfile)
/docs       → esquema y scripts SQL, guía de despliegue, informe, guion del video
```

## Requerimientos cubiertos

| RF | Módulo | Estado |
|---|---|---|
| RF01 | Usuarios, autenticación y perfil profesional | Hecho |
| RF02 | Mapa de camas por piso y sector | Hecho |
| RF03 | Pacientes, historia clínica y evoluciones inmutables | Hecho |
| RF04 | Preferencias, alimentos, platos y menús cíclicos | Hecho |
| RF05 | Matching de conflictos y reemplazos | Hecho |
| RF06 | Planilla de cocina | Hecho |

## Roles

| Rol | Puede |
|---|---|
| ADMINISTRADOR | Todo: usuarios, nutricionistas, camas, pacientes, catálogo |
| NUTRICIONISTA | Camas (asignar y estado), pacientes, evoluciones (solo él firma), preferencias, régimen, menús, matching, planilla |
| COCINA | Solo la planilla de cocina (`/api/cocina`) y consulta de menús |

## Endpoints principales

- `POST /api/auth/login`, `GET /api/auth/me`
- `/api/usuarios`, `/api/nutricionistas` (administrador)
- `/api/camas` (+ `/{id}/asignar`, `/desasignar`, `/trasladar`, `PATCH /{id}/estado`)
- `/api/pacientes`, `/api/pacientes/{id}/evoluciones`, `/preferencias`, `/regimen`, `/observacion-cocina`
- `GET /api/pacientes/{id}/matching/menus/{menuId}`
- `/api/alimentos`, `/api/platos`, `/api/menus`, `/api/catalogo`
- `GET /api/cocina/planilla`

## Instalación local

1. Crear la base en Neon y ejecutar en el SQL Editor, en orden: `docs/esquema_bd.sql`, `docs/seed_menus.sql` y (opcional) `docs/datos_demo.sql`.
2. Backend: copiar `backend/tpfinal/.env.example` a `.env`, completarlo (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`) y correr:
   ```bash
   cd backend/tpfinal
   ./mvnw spring-boot:run
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Pruebas del backend: `./mvnw test` (no requieren base de datos).

## Documentación

- `docs/INFORME.md`: informe del trabajo.
- `docs/esquema_bd.sql`: esquema de la base de datos. `docs/seed_menus.sql` y `docs/datos_demo.sql` cargan datos iniciales.
- `docs/modulos.md` y la propuesta de proyecto: alcance y módulos.

## Despliegue

El backend se publica en Render con el `Dockerfile` de `backend/tpfinal`, el frontend en Vercel (carpeta `frontend`) y la base de datos en Neon. Las credenciales se configuran como variables de entorno en cada servicio: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` y `CORS_ORIGINS` en el backend, y `VITE_API_URL` en el frontend.
