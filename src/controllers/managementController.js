const managementService = require('../services/managementService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class ManagementController {
  async index(req, res) {
    const pendingGroups = await managementService.getPendingApprovals(req.session.user.id);

    return res.render('management/index', {
      title: 'Gestion',
      activeMenu: 'gestion',
      pendingGroups
    });
  }

  async approveOne(req, res) {
    try {
      await managementService.approveOne(req.session.user.id, req.body);
      setFlash(req, 'success', 'Dato aprobado correctamente.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/gestion');
  }

  async approveAll(req, res) {
    try {
      const total = await managementService.approveAll(req.session.user.id);
      setFlash(req, 'success', `Se aprobaron ${total} registros.`);
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/gestion');
  }

  async rejectOne(req, res) {
    try {
      await managementService.rejectOne(req.session.user.id, req.body);
      setFlash(req, 'success', 'Dato rechazado y eliminado correctamente.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/gestion');
  }
}

module.exports = new ManagementController();
