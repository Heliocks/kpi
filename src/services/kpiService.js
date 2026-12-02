const kpiRepository = require('../repositories/kpiRepository');
const catalogService = require('./catalogService');
const userService = require('./userService');
const {
  KPI_ICON_GROUPS,
  KPI_ICON_OPTIONS,
  KPI_FREQUENCY_OPTIONS,
  KPI_FORMAT_OPTIONS,
  KPI_DIRECTION_OPTIONS,
  KPI_AGGREGATION_OPTIONS,
  KPI_TYPE_OPTIONS
} = require('../config/constants');

class KpiService {
  async listKpis() {
    return kpiRepository.getAll();
  }

  async listManagementBaseKpis() {
    const kpis = await this.listKpis();
    return kpis.filter((kpi) => kpi.tipo !== 'gestion' && kpi.formato !== 'fecha');
  }

  getFormOptions() {
    return {
      iconGroups: KPI_ICON_GROUPS,
      iconOptions: KPI_ICON_OPTIONS,
      frequencyOptions: KPI_FREQUENCY_OPTIONS,
      formatOptions: KPI_FORMAT_OPTIONS,
      directionOptions: KPI_DIRECTION_OPTIONS,
      aggregationOptions: KPI_AGGREGATION_OPTIONS,
      typeOptions: KPI_TYPE_OPTIONS
    };
  }

  async createKpi(payload) {
    const input = await this.validatePayload(payload);
    return kpiRepository.create(input);
  }

  async updateKpi(kpi, payload) {
    const input = await this.validatePayload(payload, kpi);
    return kpiRepository.update(kpi.id, input);
  }

  async countByCategoryId(categoryId) {
    return kpiRepository.countByCategoryId(categoryId);
  }

  async getAssignmentData(kpiId) {
    const kpi = await this.getKpiOrFail(kpiId);
    const [users, assignedUserIds] = await Promise.all([
      userService.listUsers(),
      kpiRepository.getAssignedUserIds(kpi.id)
    ]);

    return {
      kpi,
      users: users.filter((user) => user.isActive),
      assignedUserIds
    };
  }

  async assignUsers(kpiId, rawUserIds) {
    const kpi = await this.getKpiOrFail(kpiId);
    const userIds = this.normalizeUserIds(rawUserIds);

    if (userIds.length) {
      const users = await userService.listUsers();
      const validUserIds = new Set(users.filter((user) => user.isActive).map((user) => user.id));
      const invalidId = userIds.find((userId) => !validUserIds.has(userId));

      if (invalidId) {
        throw new Error('Solo puedes asignar usuarios activos y validos.');
      }
    }

    await kpiRepository.replaceAssignments(kpi.id, userIds);
  }

  async validatePayload(payload, currentKpi) {
    const nombre = String(payload.nombre || '').trim();
    const icono = String(payload.icono || '').trim();
    const descripcion = String(payload.descripcion || '').trim();
    const frecuencia = String(payload.frecuencia || '').trim().toLowerCase();
    const formato = String(payload.formato || '').trim().toLowerCase();
    const objetivo = String(payload.objetivo || '').trim();
    const mejorDireccion = String(payload.mejorDireccion || '').trim().toLowerCase();
    const categoriaCatalogId = String(payload.categoriaCatalogId || '').trim();
    const tipoAgregacion = String(payload.tipoAgregacion || '').trim().toLowerCase();
    const tipo = String(payload.tipo || 'captura').trim().toLowerCase();
    const kpiBaseIdRaw = String(payload.kpiBaseId || '').trim();

    if (!nombre || nombre.length > 250) {
      throw new Error('El nombre del KPI es obligatorio y debe tener maximo 250 caracteres.');
    }

    if (!KPI_ICON_OPTIONS.includes(icono)) {
      throw new Error('Debes seleccionar un icono valido.');
    }

    if (descripcion.length > 500) {
      throw new Error('La descripcion debe tener maximo 500 caracteres.');
    }

    if (!KPI_FREQUENCY_OPTIONS.includes(frecuencia)) {
      throw new Error('La frecuencia seleccionada no es valida.');
    }

    if (!KPI_FORMAT_OPTIONS.includes(formato)) {
      throw new Error('El formato seleccionado no es valido.');
    }

    if (objetivo.length > 120) {
      throw new Error('El objetivo debe tener maximo 120 caracteres.');
    }

    if (!KPI_DIRECTION_OPTIONS.includes(mejorDireccion)) {
      throw new Error('La mejor direccion seleccionada no es valida.');
    }

    if (!KPI_AGGREGATION_OPTIONS.includes(tipoAgregacion)) {
      throw new Error('La forma de agregar KPI no es valida.');
    }

    if (!KPI_TYPE_OPTIONS.includes(tipo)) {
      throw new Error('El tipo de KPI seleccionado no es valido.');
    }

    const valorMin = this.parseDecimal(payload.valorMin, 'Min');
    const valorSuficiente = this.parseDecimal(payload.valorSuficiente, 'Suficiente');
    const valorSobresaliente = this.parseDecimal(payload.valorSobresaliente, 'Sobresaliente');

    const ascendingOrder = valorMin <= valorSuficiente && valorSuficiente <= valorSobresaliente;
    const descendingOrder = valorMin >= valorSuficiente && valorSuficiente >= valorSobresaliente;

    if (!ascendingOrder && !descendingOrder) {
      throw new Error(
        'Los valores deben cumplir un orden consistente: Min <= Suficiente <= Sobresaliente o Min >= Suficiente >= Sobresaliente.'
      );
    }

    const catalogs = await catalogService.getCatalogs();
    const selectedCategory = catalogs.kpi_categories.find((item) => item.id === categoriaCatalogId);

    if (!selectedCategory) {
      throw new Error('Debes seleccionar una categoria KPI valida.');
    }

    if (!selectedCategory.isActive && selectedCategory.id !== currentKpi?.categoriaCatalogId) {
      throw new Error('Solo puedes seleccionar categorias KPI activas.');
    }

    let kpiBaseId = null;
    if (tipo === 'gestion') {
      const parsedKpiBaseId = this.parsePositiveInteger(kpiBaseIdRaw, 'KPI base');
      const availableBaseKpis = await this.listManagementBaseKpis();
      const selectedBaseKpi = availableBaseKpis.find(
        (kpi) => kpi.id === parsedKpiBaseId && kpi.id !== currentKpi?.id
      );

      if (!selectedBaseKpi) {
        throw new Error(
          'Debes seleccionar un KPI base valido (tipo captura y formato numerico/porcentaje).'
        );
      }

      kpiBaseId = parsedKpiBaseId;
    }

    return {
      nombre,
      tipo,
      kpiBaseId,
      icono,
      descripcion: descripcion || null,
      frecuencia,
      formato,
      objetivo: objetivo || null,
      mejorDireccion,
      categoriaCatalogId,
      tipoAgregacion,
      valorMin,
      valorSuficiente,
      valorSobresaliente
    };
  }

  parsePositiveInteger(rawValue, fieldName) {
    const parsedValue = Number(rawValue);

    if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
      throw new Error(`${fieldName} invalido.`);
    }

    return parsedValue;
  }

  parseDecimal(rawValue, fieldName) {
    const parsedValue = String(rawValue || '').trim().replace(',', '.');

    if (!parsedValue) {
      throw new Error(`El valor ${fieldName} es obligatorio.`);
    }

    const numericValue = Number(parsedValue);
    if (!Number.isFinite(numericValue)) {
      throw new Error(`El valor ${fieldName} debe ser numerico.`);
    }

    return numericValue;
  }

  async getKpiOrFail(kpiId) {
    const parsedId = Number(kpiId);

    if (!Number.isInteger(parsedId) || parsedId <= 0 || parsedId > 2147483647) {
      throw Object.assign(new Error('El KPI solicitado no es valido.'), { status: 404 });
    }

    const kpi = await kpiRepository.getById(parsedId);
    if (!kpi) {
      throw Object.assign(new Error('KPI no encontrado.'), { status: 404 });
    }

    return kpi;
  }

  normalizeUserIds(rawUserIds) {
    if (Array.isArray(rawUserIds)) {
      return Array.from(
        new Set(
          rawUserIds
            .map((value) => String(value || '').trim())
            .filter(Boolean)
        )
      );
    }

    const singleValue = String(rawUserIds || '').trim();
    return singleValue ? [singleValue] : [];
  }
}

module.exports = new KpiService();
