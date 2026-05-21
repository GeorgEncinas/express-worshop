const { Router } = require('express');
const AppDataSource = require('../data-source');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = Router();

router.get('/', async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const posts = await postRepo.find();

        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener posts' });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ message: 'Título y contenido son requeridos' });
        }

        const postRepo = AppDataSource.getRepository('Post');

        const post = postRepo.create({
            title,
            content,
            author_id: req.user.sub,
        });
        await postRepo.save(post);

        res.status(201).json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al crear post' });
    }
});

router.get('/mine', authMiddleware, async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const posts = await postRepo.find({
            where: { author_id: req.user.sub },
            order: { created_at: 'DESC' },
        });

        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener tus posts' });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const postRepo = AppDataSource.getRepository('Post');
        const post = await postRepo.findOne({
            where: { post_id: parseInt(req.params.id) },
        });

        if (!post) {
            return res.status(404).json({ message: 'Post no encontrado' });
        }

        if (post.author_id !== req.user.sub) {
            return res.status(403).json({ message: 'No autorizado, solo el autor puede editar' });
        }

        post.title = req.body.title;
        post.content = req.body.content;
        await postRepo.save(post);

        res.json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar post' });
    }
});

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
            return res.status(403).json({ message: 'No autorizado, solo el autor puede eliminar' });
        }

        await postRepo.delete({ post_id: parseInt(req.params.id) });

        res.json({ message: 'Post eliminado exitosamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al eliminar post' });
    }
});

module.exports = router;
