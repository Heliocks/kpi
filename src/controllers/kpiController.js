const kpiService = require('../services/kpiService');
const catalogService = require('../services/catalogService');
const workPeriodService = require('../services/workPeriodService');
const { setFlash } = require('../middleware/viewDataMiddleware');
const { isCurrentAdmin } = require('../middleware/authMiddleware');

class KpiController {
  async index(req, res) {
    const [kpis, workPeriod, isAdmin] = await Promise.all([
      kpiService.listKpis(),
      workPeriodService.getCurrentPeriod(),
      isCurrentAdmin(req.user)
    ]);

    res.render('kpi/index', {
      title: 'KPI',
      activeMenu: 'kpi',
      kpis,
      isAdmin,
      workPeriod
    });
  }

  async createForm(req, res) {
    return this.renderForm(res);
  }

  async renderForm(res, kpi = null, formValues = kpi || this.emptyForm(), validationError = null) {
    const [catalogs, workPeriod, baseKpis] = await Promise.all([
      catalogService.getCatalogs(),
      workPeriodService.getCurrentPeriod(),
      kpiService.listManagementBaseKpis()
    ]);

    if (validationError) {
      res.status(422);
    }

    return res.render('kpi/new', {
      title: kpi ? 'Editar KPI' : 'Nuevo KPI',
      activeMenu: 'kpi',
      workPeriod,
      categories: catalogs.kpi_categories,
      baseKpis: baseKpis.filter((base) => base.id !== kpi?.id),
      options: kpiService.getFormOptions(),
      kpi,
      formValues,
      validationError
    });
  }

  async editForm(req, res) {
    try {
      const kpi = await kpiService.getKpiOrFail(req.params.id);
      return this.renderForm(res, kpi);
    } catch (error) {
      if (error.status !== 404) {
        throw error;
      }
      setFlash(req, 'error', error.message);
      return res.redirect('/kpi');
    }
  }

  async update(req, res) {
    let kpi;
    try {
      kpi = await kpiService.getKpiOrFail(req.params.id);
      await kpiService.updateKpi(kpi, req.body || {});
    } catch (error) {
      if (error.status === 404) {
        setFlash(req, 'error', error.message);
        return res.redirect('/kpi');
      }
      if (!kpi || (error.code && error.code !== '22003')) {
        throw error;
      }
      const message = error.code === '22003' ? 'Los umbrales exceden el rango permitido.' : error.message;
      const formValues = Object.fromEntries(
        Object.keys(this.emptyForm()).map((key) => [key, String(req.body?.[key] ?? '')])
      );
      return this.renderForm(res, kpi, formValues, message);
    }

    setFlash(req, 'success', 'KPI actualizado correctamente.');
    return res.redirect('/kpi');
  }

  async create(req, res) {
    try {
      await kpiService.createKpi(req.body);
      setFlash(req, 'success', 'KPI creado correctamente.');
      return res.redirect('/kpi');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/kpi/nuevo');
    }
  }

  async assignForm(req, res) {
    try {
      const assignmentData = await kpiService.getAssignmentData(req.params.id);

      return res.render('kpi/assign', {
        title: 'Asignar usuarios',
        activeMenu: 'kpi',
        kpi: assignmentData.kpi,
        users: assignmentData.users,
        assignedUserIds: assignmentData.assignedUserIds
      });
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/kpi');
    }
  }

  async updateAssignments(req, res) {
    try {
      await kpiService.assignUsers(req.params.id, req.body.userIds);
      setFlash(req, 'success', 'Usuarios asignados correctamente.');
      return res.redirect('/kpi');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect(`/kpi/${req.params.id}/asignar`);
    }
  }

  emptyForm() {
    return {
      nombre: '',
      tipo: 'captura',
      kpiBaseId: '',
      icono: '',
      descripcion: '',
      frecuencia: '',
      formato: '',
      objetivo: '',
      mejorDireccion: '',
      categoriaCatalogId: '',
      tipoAgregacion: '',
      valorMin: '',
      valorSuficiente: '',
      valorSobresaliente: ''
    };
  }
}

module.exports = new KpiController();
