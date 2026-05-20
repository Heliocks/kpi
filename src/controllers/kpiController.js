const kpiService = require('../services/kpiService');
const catalogService = require('../services/catalogService');
const workPeriodService = require('../services/workPeriodService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class KpiController {
  async index(req, res) {
    const [kpis, workPeriod] = await Promise.all([
      kpiService.listKpis(),
      workPeriodService.getCurrentPeriod()
    ]);

    res.render('kpi/index', {
      title: 'KPI',
      activeMenu: 'kpi',
      kpis,
      workPeriod
    });
  }

  async createForm(req, res) {
    const [catalogs, workPeriod, baseKpis] = await Promise.all([
      catalogService.getCatalogs(),
      workPeriodService.getCurrentPeriod(),
      kpiService.listManagementBaseKpis()
    ]);

    res.render('kpi/new', {
      title: 'Nuevo KPI',
      activeMenu: 'kpi',
      workPeriod,
      categories: catalogs.kpi_categories,
      baseKpis,
      options: kpiService.getFormOptions(),
      formValues: this.emptyForm()
    });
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
