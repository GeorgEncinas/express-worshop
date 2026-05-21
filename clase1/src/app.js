const express = require('express');

const app = express();
app.use(express.json());

let items = [];

function logger(req, res, next) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
}

function validarBody(req, res, next) {
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ message: 'El body no puede estar vacío' });
    }
    next();
}

app.get('/items', logger, (req, res) => {
    res.json(items);
});

app.post('/items', logger, validarBody, (req, res) => {
    const nuevoItem = { ...req.body, id: items.length + 1 };
    items.push(nuevoItem);
    res.status(201).json(nuevoItem);
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
