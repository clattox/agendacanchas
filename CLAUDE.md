# AgendaCancha — Contexto para Claude

## Stack
- **Frontend**: React 18 + Vite + Tailwind CSS — deploy en Hostinger vía GitHub Actions
- **Backend**: Node.js + Express + Prisma 5.22.0 + PostgreSQL (Neon) — deploy en Render
- **Repo**: `clattox/agendacanchas` (rama `main`)

## Descripción
SaaS de reservas para canchas deportivas (fútbol, futbolito, pádel, etc.).
Producto hermano de AgendaCar (`clattox/agendacar`), mismo stack, identidad visual propia.
Portal público en `canchas.agendacar.cl` (mientras se valida el producto).

## Estructura relevante
```
client/src/
  pages/
    public/        → Inicio.jsx, Reservar.jsx (portal público de reservas)
    admin/         → Panel de administración (Login.jsx, Dashboard.jsx, etc.)
  components/
    admin/         → ProtectedRoute.jsx, layouts
  hooks/
  lib/             → auth.js, api.js

server/
  controllers/
  routes/
  middleware/      → auth.js
  prisma/          → schema.prisma
```

## Multi-tenant
- Cada complejo de canchas es un `Tenant` con su `tenantId`
- **Todas las queries deben filtrar por `tenantId`**

## Modelo de datos simplificado
- `Tenant` → complejo de canchas
- `Cancha` → cada cancha dentro del complejo (nombre, tipo deporte)
- `Horario` → días y horas de apertura por tenant
- `Bloqueo` → canchas o días bloqueados
- `Reserva` → reserva de 1 hora: cliente, cancha, fecha, hora, estado
- `Usuario` → admin del complejo

## Patrones de código

### Mobile responsive
- Padding: `p-4 md:p-7`
- Headers: `flex flex-wrap gap-3 items-center justify-between`
- Botones: siempre `whitespace-nowrap`
- Tablas: wrapper `overflow-x-auto`, tabla `min-w-[Npx]`

## Colores / identidad
- Verde principal: `#16a34a` (green-600)
- Verde oscuro sidebar: `#14532d` (green-900)
- Acento: `green-400` / `green-500`
- Fondo app: `#F0F4F0`

## Restricciones absolutas
- ❌ No cambiar autenticación, API ni reglas de negocio
- ❌ No instalar dependencias nuevas
- ✅ Siempre respetar aislamiento multitenant (`tenantId` en todas las queries)
