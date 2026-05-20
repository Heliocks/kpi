const { Router } = require('express');
const userController = require('../controllers/userController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = Router();

router.use(requireAdmin);
router.get('/', (req, res) => userController.index(req, res));
router.get('/nuevo', (req, res) => userController.createForm(req, res));
router.post('/', (req, res) => userController.create(req, res));
router.get('/:id/editar', (req, res) => userController.editForm(req, res));
router.put('/:id', (req, res) => userController.update(req, res));
router.put('/:id/status', (req, res) => userController.updateStatus(req, res));
router.delete('/:id', (req, res) => userController.delete(req, res));

module.exports = router;
