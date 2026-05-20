const { Router } = require('express');
const catalogController = require('../controllers/catalogController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = Router();

router.use(requireAdmin);
router.get('/', (req, res) => catalogController.index(req, res));
router.post('/:type', (req, res) => catalogController.create(req, res));
router.put('/:type/:id', (req, res) => catalogController.update(req, res));
router.delete('/:type/:id', (req, res) => catalogController.delete(req, res));

module.exports = router;
