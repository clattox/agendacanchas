# AgendaCancha

Sistema de reservas para canchas deportivas — producto SaaS chileno.

Producto hermano de [AgendaCar](https://agendacar.cl), mismo stack técnico.

## Stack
- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express + Prisma + PostgreSQL (Neon)
- **Deploy**: Hostinger (frontend) + Render (backend)

## Desarrollo local

### Backend
```bash
cd server
npm install
cp .env.example .env  # completar variables
npx prisma generate
npm run dev
```

### Frontend
```bash
cd client
npm install
cp .env.example .env  # completar variables
npm run dev
```
