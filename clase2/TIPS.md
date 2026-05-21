# Tips & Buenas Prácticas para Proyectos Backend

> Para consultar cuando trabajes en tus propios proyectos.

---

## `express.json()` — opciones recomendadas

```js
app.use(express.json({
    limit: '1mb',           // rechaza payloads > 1MB (evita ataque de body gigante)
    strict: true,            // solo acepta JSON válido (rechaza primitivos sueltos)
    type: 'application/json' // solo parsea si el Content-Type es correcto
}));
```

| Opción | Default | Recomendado | Por qué |
|--------|---------|-------------|---------|
| `limit` | `100kb` | `1mb` | Balance entre flexibilidad y seguridad |
| `strict` | `true` | `true` | Solo `{}` y `[]`, no `"string"` o `123` sueltos |
| `type` | `application/json` | igual | No cambia, pero sabé que existe |
| `inflate` | `true` | `true` | Acepta body comprimido (gzip), útil |

---

## Middleware recomendado para cualquier proyecto

```bash
npm install cors helmet compression morgan
```

```js
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

app.use(helmet());                          // headers de seguridad
app.use(cors({ origin: 'http://localhost:5173' })); // CORS restrictivo
app.use(compression());                     // respuestas gzip
app.use(morgan('dev'));                     // logs HTTP automáticos
```

| Paquete | Qué hace |
|---------|----------|
| `helmet` | Agrega headers: XSS protection, no-sniff, HSTS, etc. |
| `cors` | Controla qué dominios pueden llamar tu API |
| `compression` | Comprime respuestas, reduce tráfico |
| `morgan` | Log automático de cada request (method, url, status, tiempo) |

---

## TypeORM — consejos

### N+1 queries: el error más común

```js
// MAL: 1 query por cada post
const posts = await postRepo.find();
for (const post of posts) {
    console.log(post.author.full_name); // si no cargaste la relación
}

// BIEN: una sola query con JOIN
const posts = await postRepo.find({ relations: ['author'] });
```

### Indexar columnas consultadas frecuentemente

```js
// En EntitySchema
email: {
    type: 'varchar',
    unique: true,  // unique = índice implícito
},
// Para columnas no únicas que se usan en WHERE frecuentemente:
author_id: {
    type: 'int',
    // No hay @Index en EntitySchema directamente,
    // se hace en la migración o al crear la tabla
},
```

### Evitar `synchronize: true` en producción

```js
// Desarrollo: sincronizar es cómodo
synchronize: true,

// Producción: usar migraciones
synchronize: false,
migrations: ['src/migrations/**/*.js'],
```

---

## JWT — buenas prácticas

| Práctica | Recomendación |
|----------|---------------|
| **Duración** | Access token: 15-30 min. Refresh token: 7-30 días |
| **Payload mínimo** | Solo `sub` (user_id). Nada de info sensible |
| **Secret** | Mínimo 256 bits, generado con `openssl rand -base64 32` |
| **Almacenar en cliente** | httpOnly cookie > memory > localStorage |
| **Invalidación** | Buscar usuario en BD en cada request autenticado |
| **Algoritmo** | `HS256` para la mayoría de los casos. Si trabajás con múltiples microservicios, investigá `RS256` |

### Generar un secret seguro

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# → 8f14e45fceea167a5a36dedd4bea2543...
```

---

## Variables de entorno

### `.env` para desarrollo

```env
PORT=3000
JWT_SECRET=desarrollo-no-usar-en-produccion
DB_PATH=./data/taller.db
NODE_ENV=development
```

### Validar variables al arrancar

```js
const required = ['JWT_SECRET', 'PORT'];
for (const key of required) {
    if (!process.env[key]) {
        console.error(`Falta variable de entorno: ${key}`);
        process.exit(1);
    }
}
```

### Nunca commitear `.env`

Ya está en `.gitignore`. Crear un `.env.example` sin valores reales:

```env
PORT=3000
JWT_SECRET=
DB_PATH=
NODE_ENV=development
```

---

## HTTP Status Codes — los que más vas a usar

| Código | Nombre | Cuándo |
|--------|--------|--------|
| 200 | OK | GET, PUT, PATCH exitoso |
| 201 | Created | POST exitoso (recurso creado) |
| 204 | No Content | DELETE exitoso (sin body) |
| 400 | Bad Request | Body inválido, campos faltantes |
| 401 | Unauthorized | Token ausente o inválido |
| 403 | Forbidden | Token válido pero sin permisos |
| 404 | Not Found | Recurso no existe |
| 409 | Conflict | Duplicado (email ya registrado) |
| 422 | Unprocessable | Validación de negocio falló |
| 429 | Too Many | Rate limit excedido |
| 500 | Internal Server | Error inesperado (nuestra culpa) |

---

## Estructura de proyecto escalable

```
src/
├── app.js                 # Express init, middlewares globales
├── data-source.js         # TypeORM DataSource
├── entities/              # EntitySchema por tabla
├── routes/                # Definición de endpoints
├── middlewares/            # auth, logger, validación
├── services/              # Lógica de negocio (opcional, crece con el proyecto)
├── utils/                 # Helpers (bcrypt, jwt, etc.)
└── config/                # Configuración (opcional)
```

Regla: **si un archivo routes/ crece a más de 100 líneas, extraé la lógica a services/**.

---

## Validación de inputs

### Librerías recomendadas

| Librería | Cuándo |
|----------|--------|
| **Zod** | TypeScript, inferencia de tipos |
| **Joi** | JavaScript, más features |
| **express-validator** | Validación inline en rutas |

### Sin librería (lo que usamos en el taller)

```js
function validatePost(body) {
    const errors = {};
    if (!body.title || body.title.length < 3) {
        errors.title = 'Mínimo 3 caracteres';
    }
    if (!body.content || body.content.length < 10) {
        errors.content = 'Mínimo 10 caracteres';
    }
    return Object.keys(errors).length > 0 ? errors : null;
}
```

---

## Manejo de errores centralizado

```js
// middlewares/error-handler.js
function errorHandler(err, req, res, next) {
    console.error(err.stack);

    if (err.name === 'QueryFailedError') {
        return res.status(400).json({ message: 'Error en la consulta' });
    }

    res.status(500).json({ message: 'Error interno del servidor' });
}

// En app.js — SIEMPRE al final, después de las rutas
app.use(errorHandler);
```

---

## Seguridad básica

- [ ] Usar `helmet` para headers de seguridad
- [ ] Configurar CORS con orígenes específicos (no `*`)
- [ ] Validar TODOS los inputs (body, query, params)
- [ ] Rate limiting en login y endpoints públicos
- [ ] Hashear passwords con bcrypt (nunca texto plano)
- [ ] No exponer stack traces en producción
- [ ] Usar HTTPS siempre en producción
- [ ] Mantener dependencias actualizadas (`npm audit`)

---

## Debugging rápido

```js
// Log con timestamp y colores
const log = (label, data) => {
    const ts = new Date().toISOString().slice(11, 19);
    console.log(`[${ts}] ${label}:`, data);
};

log('req.body', req.body);
log('req.user', req.user);
```

```bash
# Ver qué ocupa el puerto
lsof -i:3000

# Encontrar procesos node zombies
ps aux | grep node

# Testear endpoint con headers
curl -v http://localhost:3000/posts

# Ver estructura de la DB
sqlite3 taller.db ".schema"
sqlite3 taller.db ".tables"
```

---

## npm scripts útiles

```json
{
    "scripts": {
        "start": "node src/app.js",
        "dev": "node --watch src/app.js",
        "lint": "eslint src/",
        "format": "prettier --write src/"
    }
}
```

### Instalar ESLint + Prettier

```bash
npm install -D eslint prettier
npx eslint --init
```

---

## Git — buenas prácticas

```bash
# Commits atómicos (un cambio lógico por commit)
git add src/routes/posts.routes.js
git commit -m "Agrega paginación a GET /posts"

# Mensajes en presente, imperativo
# BIEN: "Agrega validación de email"
# MAL: "Agregué validación de email"

# Antes de commitear, revisar qué cambió
git diff
git diff --staged

# Nunca commitear node_modules ni .env
# Ya está en .gitignore
```

---

## SQLite — ajustes útiles

```sql
-- Activar WAL mode (mejor concurrencia)
PRAGMA journal_mode=WAL;

-- Activar foreign keys (ya lo hace TypeORM)
PRAGMA foreign_keys=ON;

-- Ver tamaño de la DB
SELECT page_count * page_size as size_bytes FROM pragma_page_count(), pragma_page_size();

-- Backup rápido
.backup backup.db
```

---

## Recursos para seguir aprendiendo

- **Express docs**: https://expressjs.com
- **TypeORM docs**: https://typeorm.io/entity-schema
- **JWT debugger**: https://jwt.io
- **HTTP Status Codes**: https://httpstatuses.com
- **Node.js Best Practices**: https://github.com/goldbergyoni/nodebestpractices
