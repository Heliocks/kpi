const { Router } = require('express');
const kpiController = require('../controllers/kpiController');

const router = Router();

router.get('/', (req, res) => kpiController.index(req, res));
router.get('/nuevo', (req, res) => kpiController.createForm(req, res));
router.post('/', (req, res) => kpiController.create(req, res));
router.get('/:id/asignar', (req, res) => kpiController.assignForm(req, res));
router.put('/:id/asignacion', (req, res) => kpiController.updateAssignments(req, res));

module.exports = router;
