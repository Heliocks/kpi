const { Router } = require('express');
const kpiController = require('../controllers/kpiController');
const { isCurrentAdmin } = require('../middleware/authMiddleware');

const router = Router();

async function requireKpiEditor(req, res, next) {
  if (await isCurrentAdmin(req.user)) {
    return next();
  }

  return res.status(403).render('error', {
    title: 'Acceso denegado',
    message: 'No tienes permisos para editar indicadores.'
  });
}

router.get('/', (req, res) => kpiController.index(req, res));
router.get('/nuevo', (req, res) => kpiController.createForm(req, res));
router.post('/', (req, res) => kpiController.create(req, res));
router.get('/:id/editar', requireKpiEditor, (req, res) => kpiController.editForm(req, res));
router.put('/:id', requireKpiEditor, (req, res) => kpiController.update(req, res));
router.get('/:id/asignar', (req, res) => kpiController.assignForm(req, res));
router.put('/:id/asignacion', (req, res) => kpiController.updateAssignments(req, res));

module.exports = router;
