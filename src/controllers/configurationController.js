const workPeriodService = require('../services/workPeriodService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class ConfigurationController {
  async render(req, res) {
    const workPeriod = await workPeriodService.getCurrentPeriod();

    res.render('configuration/index', {
      title: 'Configuracion',
      activeMenu: 'configuracion',
      workPeriod
    });
  }

  async updatePeriod(req, res) {
    try {
      await workPeriodService.setCurrentPeriod(req.body.workYear, req.body.workMonth);
      setFlash(req, 'success', 'Periodo de trabajo actualizado correctamente.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/configuracion');
  }
}

module.exports = new ConfigurationController();
