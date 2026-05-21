# Respuestas — Taller Backend API REST

> Solo para consulta si te bloqueás. Intentá resolver cada tarea antes de mirar.

---

## Tarea 0: Ocultar el password en las respuestas

**Parte A — `src/entities/user.entity.js`:**

```js
password: {
    type: 'varchar',
    select: false,
},
```

**Parte B — `src/routes/auth.routes.js` (login):**

```js
const userRepo = AppDataSource.getRepository('User');
const user = await userRepo
    .createQueryBuilder('user')
    .addSelect('user.password')
    .where('user.email = :email', { email })
    .getOne();
```

Con `select: false`, los `find()` y `findOne()` normales nunca incluyen `password`. Solo lo cargás cuando lo necesitás explícitamente con `addSelect()`.

---

## Tarea 1: Buscar usuario en la BD en el middleware de auth

**Archivo:** `src/middlewares/auth.middleware.js`

```js
const jwt = require('jsonwebtoken');
const AppDataSource = require('../data-source');

const JWT_SECRET = process.env.JWT_SECRET || 'unifranz-taller-secret';

async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Token no proporcionado' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, JWT_SECRET);

        const userRepo = AppDataSource.getRepository('User');
        const user = await userRepo.findOne({ where: { user_id: payload.sub } });

        if (!user) {
            return res.status(401).json({ message: 'Usuario no encontrado' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Token inválido o expirado' });
    }
}

module.exports = { authMiddleware, JWT_SECRET };
```

> Ahora `req.user` tiene `user_id`, `full_name`, `email`, etc. Las rutas deben usar `req.user.user_id` en vez de `req.user.sub`.

---

## Tarea 2: Validar formato de email

**Archivo:** `src/routes/auth.routes.js` — dentro del `router.post('/register', ...)`

Agregar después de validar que los campos no estén vacíos:

```js
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Formato de email inválido' });
}
```

Ubicación en el código:

```js
router.post('/register', async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({ message: 'Nombre completo, email y password son requeridos' });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Formato de email inválido' });
        }

        // ... resto del código igual
    }
});
```

---

## Tarea 3: Endpoint `GET /users/:id`

Crear archivo `src/routes/users.routes.js`:

```js
const { Router } = require('express');
const AppDataSource = require('../data-source');

const router = Router();

router.get('/:id', async (req, res) => {
    try {
        const userRepo = AppDataSource.getRepository('User');
        const user = await userRepo.findOne({
            where: { user_id: parseInt(req.params.id) },
        });

        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener usuario' });
    }
});

module.exports = router;
```

Registrar en `src/app.js`:

```js
const usersRoutes = require('./routes/users.routes');
// ...
app.use('/users', usersRoutes);
```

---

## Tarea 4: Endpoint `GET /users/:id/posts`

Agregar en `src/routes/users.routes.js`:

```js
router.get('/:id/posts', async (req, res) => {
    try {
        const userRepo = AppDataSource.getRepository('User');
        const user = await userRepo.findOne({
            where: { user_id: parseInt(req.params.id) },
        });

        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        const postRepo = AppDataSource.getRepository('Post');
        const posts = await postRepo.find({
            where: { author: { user_id: parseInt(req.params.id) } },
            relations: ['author'],
            order: { created_at: 'DESC' },
        });

        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener posts del usuario' });
    }
});
```

> Importante: esta ruta DEBE ir antes del `router.get('/:id', ...)` para que Express no capture `posts` como un `id`.

---

## Tarea 5: Paginación en `GET /posts`

**Archivo:** `src/routes/posts.routes.js` — modificar el `router.get('/', ...)`

```js
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const postRepo = AppDataSource.getRepository('Post');
        const [posts, total] = await postRepo.findAndCount({
            relations: ['author'],
            order: { created_at: 'DESC' },
            skip,
            take: limit,
        });

        res.json({
            data: posts,
            page,
            limit,
            total,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener posts' });
    }
});
```

Test: `GET /posts?page=1&limit=2`

---

## Tarea 6: Soft delete de posts

**1. Agregar columna `deleted_at` en `src/entities/post.entity.js`:**

```js
columns: {
    // ... columnas existentes ...
    deleted_at: {
        type: 'datetime',
        nullable: true,
        default: null,
        deleteDate: true,
    },
},
```

> `deleteDate: true` le dice a TypeORM que esta es la columna de soft delete. Con esto, `postRepo.softDelete()` y `postRepo.softRemove()` funcionan automáticamente, y los `find()` excluyen los eliminados.

**2. Modificar `DELETE /posts/:id` en `posts.routes.js`:**

```js
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const post = await postRepo.findOne({
            where: { post_id: parseInt(req.params.id) },
        });

        if (!post) {
            return res.status(404).json({ message: 'Post no encontrado' });
        }

        if (post.author_id !== req.user.sub) {
            return res.status(403).json({ message: 'No autorizado' });
        }

        await postRepo.softDelete({ post_id: parseInt(req.params.id) });

        res.json({ message: 'Post eliminado exitosamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al eliminar post' });
    }
});
```

Con `deleteDate: true` en la entidad, `softDelete()` establece `deleted_at = datetime('now')` y los `find()` automáticamente agregan `WHERE deleted_at IS NULL`. No hay que modificar GET ni GET /mine.

---

## Tarea 7: Rate limiting en login

**1. Instalar:**

```bash
npm install express-rate-limit
```

**2. En `src/routes/auth.routes.js`:**

```js
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { message: 'Demasiados intentos, intentá de nuevo en 15 minutos' },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post('/login', loginLimiter, async (req, res) => {
    // ... código del login sin cambios
});
```

---

## Tarea 8: Variables de entorno con dotenv

**1. Instalar:**

```bash
npm install dotenv
```

**2. Crear `.env` en `clase2/`:**

```env
PORT=3000
JWT_SECRET=mi-secreto-super-seguro-2026
```

**3. Al inicio de `src/app.js` (antes de todo):**

```js
require('dotenv').config();
require('reflect-metadata');
// ...
```

**4. En `src/middlewares/auth.middleware.js`:**

```js
const JWT_SECRET = process.env.JWT_SECRET;
```

(Quitar el fallback `|| 'unifranz-taller-secret'` para forzar el uso de la variable de entorno.)

**5. En `src/app.js`, usar `process.env.PORT`:**

```js
const PORT = process.env.PORT || 3000;
```

(Ya lo teníamos, con esto funciona desde `.env`.)

**6. Asegurar `.gitignore`:**

```
.env
```
(Ya está agregado.)

---

## Tarea 9: Agregar `relations` y `order` en GET /posts

**Archivo:** `src/routes/posts.routes.js` — modificar `router.get('/', ...)`

```js
router.get('/', async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const posts = await postRepo.find({
            relations: ['author'],
            order: { created_at: 'DESC' },
        });

        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener posts' });
    }
});
```

Con `relations: ['author']`, TypeORM hace LEFT JOIN con `users` y cada post incluye `author: { user_id, full_name, email, ... }`.

---

## Tarea 10: Insertar post usando la relación `author`

**Archivo:** `src/routes/posts.routes.js` — modificar `router.post('/', ...)`

```js
const post = postRepo.create({
    title,
    content,
    author: { user_id: req.user.sub },
});
```

Antes: `author_id: req.user.sub` (FK directo)
Ahora: `author: { user_id: req.user.sub }` (relación)

TypeORM resuelve automáticamente que `user_id` va a la columna `author_id` porque la relación tiene `joinColumn: { name: 'author_id' }`.

---

## Tarea 11: Filtrar /mine con where anidado

**Archivo:** `src/routes/posts.routes.js` — modificar `router.get('/mine', ...)`

```js
router.get('/mine', authMiddleware, async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const posts = await postRepo.find({
            where: { author: { user_id: req.user.sub } },
            order: { created_at: 'DESC' },
        });

        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener tus posts' });
    }
});
```

Antes: `where: { author_id: req.user.sub }`
Ahora: `where: { author: { user_id: req.user.sub } }`

TypeORM genera: `LEFT JOIN users ON ... WHERE users.user_id = ?`

---

## Tarea 12: Proteger el autor en PUT

**Archivo:** `src/routes/posts.routes.js` — ya está implementado así, solo hay que entender por qué

```js
// Bien: asignación manual, solo title y content
post.title = req.body.title;
post.content = req.body.content;
await postRepo.save(post);
```

```js
// Mal: merge copia todo, incluso author_id si viene en el body
postRepo.merge(post, req.body);
await postRepo.save(post);
```

**Explicación:** `merge` copia todas las propiedades del body al objeto `post`. Si un atacante envía `{ "author_id": 999 }`, cambiaría el autor del post. La asignación manual solo actualiza `title` y `content`, ignorando cualquier otro campo.

---

## Tarea 13: Validar longitud de title y content

**Archivo:** `src/routes/posts.routes.js` — en `router.post('/', ...)` y `router.put('/:id', ...)`

```js
const errors = {};

if (!title || title.length < 3) {
    errors.title = 'El título debe tener al menos 3 caracteres';
}

if (!content || content.length < 10) {
    errors.content = 'El contenido debe tener al menos 10 caracteres';
}

if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Errores de validación', errors });
}
```

Aplicar el mismo bloque en POST y en PUT.

---

## Tarea 14: Validar password ≥ 6 caracteres en register

**Archivo:** `src/routes/auth.routes.js` — en `router.post('/register', ...)`

Agregar después de validar que los campos no estén vacíos:

```js
if (password.length < 6) {
    return res.status(400).json({ message: 'El password debe tener al menos 6 caracteres' });
}
```
