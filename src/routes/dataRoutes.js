const { Router } = require('express');
const dataController = require('../controllers/dataController');

const router = Router();

router.get('/historial', (req, res) => dataController.history(req, res));
router.get('/', (req, res) => dataController.index(req, res));
router.put('/', (req, res) => dataController.save(req, res));

module.exports = router;
