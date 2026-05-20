# KPI - Base modular (Paso 2)

Sistema Node.js + Express + Pug + Tailwind CSS (CDN) con:

- Login con sesion
- Menu lateral (Tablero / Configuracion)
- Menu de usuario en esquina superior derecha
- CRUD de usuarios
- Usuario escrito manualmente (no catalogo) y no editable despues de crear
- Inactivacion/activacion de usuarios
- CRUD de catalogos (departamentos, roles y grupos)
- Solo rol ADMINISTRADOR puede acceder a Configuracion
- Persistencia en PostgreSQL

## Requisitos

- Node.js 18+
- PostgreSQL 14+

## Configuracion

1. Copia `.env.example` a `.env`.
2. Configura credenciales de PostgreSQL:
   - `DB_HOST`
   - `DB_PORT`
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASSWORD`
   - o `DATABASE_URL`
3. Define `SESSION_SECRET`.

## Inicializar base de datos

```bash
npm run db:init
```

Esto crea tablas y carga datos semilla iniciales (catalogos + admin).

## Ejecutar

```bash
npm start
```

Abrir: `http://localhost:3000`

## Credenciales iniciales

- Correo: `admin@kpi.local`
- Password: `Admin123!`
