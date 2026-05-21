const { Router } = require('express');
const jwt = require('jsonwebtoken');
const AppDataSource = require('../data-source');
const { hashPassword, comparePassword } = require('../utils/security');
const { JWT_SECRET } = require('../middlewares/auth.middleware');

const router = Router();

router.post('/register', async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({ message: 'Nombre completo, email y password son requeridos' });
        }

        const userRepo = AppDataSource.getRepository('User');

        const existingUser = await userRepo.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'El email ya está registrado' });
        }

        const hashedPassword = await hashPassword(password);

        const user = userRepo.create({
            full_name,
            email,
            password: hashedPassword,
        });
        await userRepo.save(user);

        res.status(201).json({
            message: 'Usuario registrado exitosamente',
            user,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al registrar usuario' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email y password son requeridos' });
        }

        const userRepo = AppDataSource.getRepository('User');
        const user = await userRepo.findOne({ where: { email } });

        if (!user) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const isPasswordValid = await comparePassword(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { sub: user.user_id },
            JWT_SECRET,
            { expiresIn: '2h' },
        );

        res.json({
            message: 'Login exitoso',
            token,
            user,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al iniciar sesión' });
    }
});

module.exports = router;
