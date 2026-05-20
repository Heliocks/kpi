const { Router } = require('express');
const managementController = require('../controllers/managementController');

const router = Router();

router.get('/', (req, res) => managementController.index(req, res));
router.put('/aprobar', (req, res) => managementController.approveOne(req, res));
router.put('/aprobar-todos', (req, res) => managementController.approveAll(req, res));
router.put('/rechazar', (req, res) => managementController.rejectOne(req, res));

module.exports = router;
