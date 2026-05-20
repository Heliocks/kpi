const { Router } = require('express');
const configurationController = require('../controllers/configurationController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = Router();

router.use(requireAdmin);
router.get('/', (req, res) => configurationController.render(req, res));
router.put('/periodo', (req, res) => configurationController.updatePeriod(req, res));

module.exports = router;
