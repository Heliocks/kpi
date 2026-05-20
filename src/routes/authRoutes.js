const { Router } = require('express');
const authController = require('../controllers/authController');
const { redirectIfAuthenticated } = require('../middleware/authMiddleware');

const router = Router();

router.get('/login', redirectIfAuthenticated, (req, res) => authController.showLogin(req, res));
router.post('/login', redirectIfAuthenticated, (req, res) => authController.login(req, res));
router.post('/logout', (req, res) => authController.logout(req, res));

module.exports = router;
