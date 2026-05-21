# Taller Backend API REST — Node.js + Express

Proyecto para el taller introductorio de desarrollo backend para estudiantes de 6to semestre.

## Estructura

```
├── clase1/        # Repaso: CRUD básico con array en memoria
│   └── src/
│       └── app.js
├── clase2/        # API REST completa con autenticación JWT + TypeORM + SQLite
│   └── src/
│       ├── app.js
│       ├── data-source.js
│       ├── entities/
│       ├── routes/
│       └── middlewares/
├── .opencode/     # Skills y workflows de referencia
└── docs/          # Referencia adicional
```

## Clase 1 — Introducción a Express

- Express básico en un solo archivo
- CRUD con array en memoria
- Middleware: logger + validador de body
- `GET /items` y `POST /items`

```bash
cd clase1 && npm install && npm start
```

## Clase 2 — Autenticación + CRUD real

- TypeORM con SQLite y EntitySchema (JS puro, sin decoradores)
- Entidades: User y Post (relación 1→N)
- Bcrypt para hash de passwords
- JWT para autenticación (register + login)
- CRUD de posts protegido por ownership

### Endpoints

| Ruta | Método | Auth | Descripción |
|------|--------|:---:|-------------|
| `/auth/register` | POST | | Registro de usuario |
| `/auth/login` | POST | | Login → JWT |
| `/posts` | GET | | Lista pública de posts |
| `/posts` | POST | ✓ | Crear post |
| `/posts/mine` | GET | ✓ | Mis posts |
| `/posts/:id` | PUT | ✓ | Editar (solo autor) |
| `/posts/:id` | DELETE | ✓ | Eliminar (solo autor) |

```bash
cd clase2 && npm install && npm start
```

## Paquetes usados (clase 2)

- **express** — Framework HTTP
- **typeorm** — ORM con soporte para EntitySchema
- **sqlite3** — Driver SQLite
- **reflect-metadata** — Requerido por TypeORM
- **jsonwebtoken** — Generar/verificar JWT
- **bcryptjs** — Hash de passwords (JS puro)
