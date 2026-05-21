# Tareas — Taller Backend API REST

## Tarea 0: Ocultar el password en las respuestas

**Archivos:** `src/entities/user.entity.js` y `src/routes/auth.routes.js`

Fijate que al hacer `GET /posts` el campo `author` incluye el password del usuario. Eso nunca debe exponerse.

**Parte A — EntitySchema:** Agregá `select: false` en la columna `password` de la entidad User. Esto hace que TypeORM nunca retorne ese campo en consultas normales (find, findOne, etc.).

**Parte B — Login:** Como el login necesita comparar el password, ahora falla porque `user.password` es `undefined`. Arreglalo usando `createQueryBuilder` con `.addSelect('user.password')` para pedir el password explícitamente solo en el login.

**Pistas:**
- En el entity: `password: { type: 'varchar', select: false }`
- En login: `userRepo.createQueryBuilder('user').addSelect('user.password').where('user.email = :email', { email }).getOne()`

---

## Tarea 1: Buscar usuario en la BD en el middleware de auth

**Archivo:** `src/middlewares/auth.middleware.js`

Actualmente el middleware solo decodifica el JWT y asigna `req.user = payload` (que contiene `{ sub, iat, exp }`). Si un usuario es eliminado de la base de datos, el token seguiría siendo válido hasta que expire.

Modificá el middleware para que después de verificar el JWT, busque al usuario en la base de datos con `user_id = payload.sub`. Si no existe, retornar 401.

**Pistas:**
- Importar `AppDataSource` desde `../data-source`
- Usar `getRepository('User')` y `findOne({ where: { user_id: payload.sub } })`
- Si el usuario existe, asignarlo a `req.user`
- Convertir el middleware a `async`

**Dato:** Después de esta tarea, `req.user` será el objeto User completo. Vas a tener que cambiar `req.user.sub` por `req.user.user_id` en las rutas de posts.

---

## Tarea 2: Validar que el email tenga formato correcto

**Archivo:** `src/routes/auth.routes.js`

Actualmente el registro solo verifica que los campos no estén vacíos, pero no valida que el email tenga un formato válido.

**Pistas:**
- Usar una expresión regular: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- Retornar 400 con mensaje `'Formato de email inválido'`

---

## Tarea 3: Endpoint `GET /users/:id`

Crear un endpoint público que retorne los datos de un usuario por su ID. El password ya está protegido con `select: false`.

**Pistas:**
- Crear `src/routes/users.routes.js`
- Registrar la ruta en `src/app.js` con `app.use('/users', usersRoutes)`
- Si el usuario no existe, retornar 404

---

## Tarea 4: Endpoint `GET /users/:id/posts`

Listar todos los posts de un usuario específico por su ID.

**Pistas:**
- Usar `find({ where: { author: { user_id: id } }, relations: ['author'], order: { created_at: 'DESC' } })`
- Verificar primero que el usuario exista, si no → 404
- Esta ruta debe ir ANTES de `/:id` para que Express no confunda `posts` con un `id`

---

## Tarea 5: Paginación en `GET /posts`

Agregar paginación al listado público de posts.

**Ruta:** `GET /posts?page=1&limit=10`

**Pistas:**
- Usar `findAndCount()` en vez de `find()`
- `skip = (page - 1) * limit`, `take = limit`
- Retornar: `{ data, page, limit, total }`
- Valores por defecto: `page=1`, `limit=10`

---

## Tarea 6: Soft delete de posts

En lugar de eliminar físicamente el post, marcarlo como eliminado (soft delete).

**Pistas:**
- Agregar columna `deleted_at` (datetime, nullable, default null) en `post.entity.js` con `deleteDate: true`
- En `DELETE`, usar `softDelete()` en vez de `delete()`
- Con `deleteDate: true`, TypeORM automáticamente excluye los eliminados de los `find()`

---

## Tarea 7: Rate limiting en login

Proteger el endpoint de login contra fuerza bruta.

**Pistas:**
- Instalar `express-rate-limit`
- Limitar a 5 intentos por IP cada 15 minutos
- Aplicar solo a `POST /auth/login`

---

## Tarea 8: Variables de entorno con dotenv

Mover configuración sensible a un archivo `.env`.

**Pistas:**
- Instalar `dotenv`
- Crear `.env` con `PORT` y `JWT_SECRET`
- Cargar al inicio de `app.js` con `require('dotenv').config()`
- `.env` ya está en `.gitignore`

---

## Tarea 9: Agregar `relations` y `order` en GET /posts

**Archivo:** `src/routes/posts.routes.js`

Actualmente `GET /posts` hace `postRepo.find()` sin incluir al autor ni ordenar. El resultado es un array de posts donde `author` no aparece.

**Pistas:**
- Agregar `relations: ['author']` para que TypeORM haga el JOIN con la tabla users
- Agregar `order: { created_at: 'DESC' }` para que los posts más recientes salgan primero
- No hace falta `.map()` ni nada extra, TypeORM resuelve la relación

---

## Tarea 10: Insertar post usando la relación `author`

**Archivo:** `src/routes/posts.routes.js`

Actualmente `POST /posts` inserta con `author_id: req.user.sub` (FK directo). Cambialo para usar la relación con el objeto User.

**Pistas:**
- En vez de `author_id: req.user.sub`, usar `author: { user_id: req.user.sub }`
- TypeORM toma el `user_id` del objeto `author` y lo inserta como FK en `author_id`
- La entidad Post ya tiene la relación definida con `joinColumn: { name: 'author_id' }`

---

## Tarea 11: Filtrar /mine con where anidado

**Archivo:** `src/routes/posts.routes.js`

Actualmente `GET /posts/mine` filtra con `where: { author_id: req.user.sub }`. Cambialo para usar la relación.

**Pistas:**
- Usar `where: { author: { user_id: req.user.sub } }`
- TypeORM genera un LEFT JOIN y filtra por `user_id` del autor automáticamente

---

## Tarea 12: Proteger el autor en PUT

**Archivo:** `src/routes/posts.routes.js`

Actualmente `PUT /posts/:id` asigna manualmente `post.title` y `post.content`. Pero un atacante podría enviar `author_id` en el body y cambiar el autor del post (aunque no lo verías porque las líneas solo asignan title y content).

**Pistas:**
- Ya está implementado manual (`post.title = req.body.title`, `post.content = req.body.content`), lo cual es correcto
- Tu tarea es entender POR QUÉ no usamos `postRepo.merge(post, req.body)` y documentarlo con un comentario
- `merge` copiaría TODAS las propiedades del body al objeto post, incluyendo `author_id` si alguien lo envía maliciosamente

---

## Tarea 13: Validar longitud de title y content

**Archivo:** `src/routes/posts.routes.js`

Actualmente `POST /posts` solo verifica que `title` y `content` no estén vacíos. Agregá validación de longitud mínima.

**Pistas:**
- `title`: mínimo 3 caracteres
- `content`: mínimo 10 caracteres
- Retornar 400 con un objeto `{ errors: { title: '...', content: '...' } }` indicando qué campo falló y por qué
- Aplicar la misma validación en `PUT /posts/:id`

---

## Tarea 14: Validar password ≥ 6 caracteres en register

**Archivo:** `src/routes/auth.routes.js`

Actualmente el registro solo verifica que el password no esté vacío. Agregá una validación de longitud mínima.

**Pistas:**
- El password debe tener al menos 6 caracteres
- Retornar 400 con mensaje `'El password debe tener al menos 6 caracteres'`
- La validación va antes de hashear el password
