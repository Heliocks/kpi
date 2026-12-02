const userService = require('./userService');
const workPeriodService = require('./workPeriodService');
const kpiDataRepository = require('../repositories/kpiDataRepository');

class DataService {
  async getViewData(currentUserId, selectedUserId) {
    const [workPeriod, users] = await Promise.all([
      workPeriodService.getCurrentPeriod(),
      userService.listUsers()
    ]);

    const access = this.resolveAccess(currentUserId, selectedUserId, users);
    const kpis = access.selectedUser
      ? await kpiDataRepository.getAssignedKpisWithData(
          access.selectedUser.id,
          workPeriod.workYear,
          workPeriod.workMonth
        )
      : [];

    return {
      workPeriod,
      isAdmin: access.isAdmin,
      users: access.allowedUsers,
      selectedUser: access.selectedUser,
      kpis
    };
  }

  async saveData(currentUserId, selectedUserId, entriesPayload) {
    const [workPeriod, users] = await Promise.all([
      workPeriodService.getCurrentPeriod(),
      userService.listUsers()
    ]);

    const access = this.resolveAccess(currentUserId, selectedUserId, users, true);
    if (!access.selectedUser) {
      throw new Error('Debes seleccionar un usuario valido.');
    }

    const assignedKpis = await kpiDataRepository.getAssignedKpisWithData(
      access.selectedUser.id,
      workPeriod.workYear,
      workPeriod.workMonth
    );

    const valuesToSave = this.normalizeEntries(entriesPayload, assignedKpis);
    await kpiDataRepository.savePeriodValues(
      access.selectedUser.id,
      workPeriod.workYear,
      workPeriod.workMonth,
      valuesToSave
    );
  }

  async getHistoryData(currentUserId, selectedUserId, kpiId) {
    const [workPeriod, users] = await Promise.all([
      workPeriodService.getCurrentPeriod(),
      userService.listUsers()
    ]);

    const access = this.resolveAccess(currentUserId, selectedUserId, users, true);
    if (!access.selectedUser) {
      throw new Error('Debes seleccionar un usuario valido.');
    }

    const assignedKpis = await kpiDataRepository.getAssignedKpisWithData(
      access.selectedUser.id,
      workPeriod.workYear,
      workPeriod.workMonth
    );

    const parsedKpiId = this.parseKpiId(kpiId);
    const selectedKpi = assignedKpis.find((kpi) => kpi.id === parsedKpiId);
    if (!selectedKpi) {
      throw new Error('El KPI solicitado no esta asignado al usuario seleccionado.');
    }

    const history =
      selectedKpi.tipo === 'gestion' && selectedKpi.kpiBaseId
        ? await kpiDataRepository.getManagementHistoryByBaseKpi(selectedKpi.kpiBaseId)
        : await kpiDataRepository.getHistoryByKpiAndUser(parsedKpiId, access.selectedUser.id);

    return {
      workPeriod,
      users: access.allowedUsers,
      selectedUser: access.selectedUser,
      kpi: selectedKpi,
      history
    };
  }

  resolveAccess(currentUserId, selectedUserId, users, strictSelection) {
    const activeUsers = users.filter((user) => user.isActive);
    const currentUser = activeUsers.find((user) => user.id === currentUserId);

    if (!currentUser) {
      throw new Error('Usuario activo no encontrado.');
    }

    const isAdmin = String(currentUser.rolNombre || '').trim().toUpperCase() === 'ADMINISTRADOR';
    const allowedUsers = isAdmin
      ? activeUsers
      : activeUsers.filter(
          (user) => user.departamentoCatalogId === currentUser.departamentoCatalogId
        );

    const normalizedSelectedId = String(selectedUserId || '').trim();
    const selectedFromRequest = allowedUsers.find((user) => user.id === normalizedSelectedId);
    if (strictSelection && normalizedSelectedId && !selectedFromRequest) {
      throw new Error('No tienes permisos para capturar datos de ese usuario.');
    }

    const selectedUser =
      selectedFromRequest ||
      allowedUsers.find((user) => user.id === currentUser.id) ||
      allowedUsers[0] ||
      null;

    return {
      isAdmin,
      allowedUsers,
      selectedUser
    };
  }

  normalizeEntries(entriesPayload, assignedKpis) {
    const entries = entriesPayload && typeof entriesPayload === 'object' ? entriesPayload : {};

    return assignedKpis
      .filter((kpi) => kpi.tipo !== 'gestion')
      .map((kpi) => {
        const rawValue = String(this.getEntryValue(entries, kpi.id) || '').trim();
        const normalizedValue = this.normalizeByFormat(rawValue, kpi.formato, kpi.nombre);

        return {
          kpiId: kpi.id,
          formato: kpi.formato,
          valor: normalizedValue
        };
      });
  }

  normalizeByFormat(value, format, kpiName) {
    if (!value) {
      return null;
    }

    if (format === 'fecha') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error(`El KPI "${kpiName}" debe tener una fecha con formato AAAA-MM-DD.`);
      }

      const parsed = new Date(`${value}T00:00:00Z`);
      const valid =
        !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;

      if (!valid) {
        throw new Error(`La fecha capturada para "${kpiName}" no es valida.`);
      }

      return value;
    }

    const normalized = value.replace(',', '.');
    const numericValue = Number(normalized);

    if (Number.isNaN(numericValue)) {
      throw new Error(`El KPI "${kpiName}" debe contener un valor numerico.`);
    }

    return String(numericValue);
  }

  parseKpiId(kpiId) {
    const parsedId = Number(kpiId);

    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new Error('KPI invalido.');
    }

    return parsedId;
  }

  getEntryValue(entries, kpiId) {
    const prefixedKey = `kpi_${kpiId}`;

    if (Object.prototype.hasOwnProperty.call(entries, prefixedKey)) {
      return entries[prefixedKey];
    }

    if (Object.prototype.hasOwnProperty.call(entries, String(kpiId))) {
      return entries[String(kpiId)];
    }

    return '';
  }
}

module.exports = new DataService();
