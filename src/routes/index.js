const { Router } = require('express');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const configurationRoutes = require('./configurationRoutes');
const userRoutes = require('./userRoutes');
const catalogRoutes = require('./catalogRoutes');
const kpiRoutes = require('./kpiRoutes');
const dataRoutes = require('./dataRoutes');
const managementRoutes = require('./managementRoutes');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = Router();

router.use(authRoutes);

router.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/tablero');
  }
  return res.redirect('/login');
});

router.use('/tablero', requireAuth, dashboardRoutes);
router.use('/kpi', requireAuth, kpiRoutes);
router.use('/datos', requireAuth, dataRoutes);
router.use('/gestion', requireAuth, managementRoutes);
router.use('/configuracion', requireAuth, requireAdmin, configurationRoutes);
router.use('/configuracion/usuarios', requireAuth, requireAdmin, userRoutes);
router.use('/configuracion/catalogos', requireAuth, requireAdmin, catalogRoutes);

module.exports = router;
