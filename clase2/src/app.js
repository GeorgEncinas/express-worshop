require('reflect-metadata');

const express = require('express');
const AppDataSource = require('./data-source');
const authRoutes = require('./routes/auth.routes');
const postsRoutes = require('./routes/posts.routes');
const { loggerMiddleware } = require('./middlewares/logger.middleware');

const app = express();

app.use(express.json());
app.use(loggerMiddleware);

app.use('/auth', authRoutes);
app.use('/posts', postsRoutes);

const PORT = process.env.PORT || 3000;

AppDataSource.initialize()
    .then(() => {
        console.log('Base de datos SQLite conectada');
        const server = app.listen(PORT, () => {
            console.log(`Servidor corriendo en http://localhost:${PORT}`);
        });

        const shutdown = (signal) => {
            console.log(`\n[${signal}] Cerrando servidor...`);
            server.closeAllConnections();
            server.close(() => {
                if (AppDataSource.isInitialized) {
                    AppDataSource.destroy().then(() => {
                        console.log('Base de datos cerrada');
                    });
                }
            });
        };

        process.on('SIGINT', (signal) => shutdown(signal));
        process.on('SIGTERM', (signal) => shutdown(signal));
    })
    .catch((error) => {
        console.error('Error al conectar la base de datos:', error);
    });
