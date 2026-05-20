const { Router } = require('express');
const dashboardController = require('../controllers/dashboardController');

const router = Router();

router.get('/', (req, res) => dashboardController.render(req, res));

module.exports = router;
