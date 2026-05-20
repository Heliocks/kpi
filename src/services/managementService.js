const kpiDataRepository = require('../repositories/kpiDataRepository');

class ManagementService {
  async getPendingApprovals(currentUserId) {
    const pendingItems = await kpiDataRepository.getPendingApprovalsByApprover(currentUserId);
    const groupedByUser = pendingItems.reduce((acc, item) => {
      const key = item.userId;
      const currentGroup = acc[key] || {
        userId: item.userId,
        usuarioNombre: item.usuarioNombre,
        usuarioLogin: item.usuarioLogin,
        items: []
      };

      currentGroup.items.push(item);
      acc[key] = currentGroup;

      return acc;
    }, {});

    return Object.values(groupedByUser);
  }

  async approveOne(currentUserId, payload) {
    const target = this.parseTarget(payload);

    const approved = await kpiDataRepository.approveOne(currentUserId, target);
    if (!approved) {
      throw new Error('No se encontro un registro pendiente para aprobar.');
    }
  }

  async rejectOne(currentUserId, payload) {
    const target = this.parseTarget(payload);

    const rejected = await kpiDataRepository.rejectOne(currentUserId, target);
    if (!rejected) {
      throw new Error('No se encontro un registro pendiente para rechazar.');
    }
  }

  async approveAll(currentUserId) {
    return kpiDataRepository.approveAllByApprover(currentUserId);
  }

  parsePositiveInteger(rawValue, field) {
    const parsed = Number(rawValue);

    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`${field} invalido.`);
    }

    return parsed;
  }

  parseMonth(rawValue) {
    const month = this.parsePositiveInteger(rawValue, 'Mes de trabajo');
    if (month < 1 || month > 12) {
      throw new Error('Mes de trabajo invalido.');
    }

    return month;
  }

  parseTarget(payload) {
    const target = {
      kpiId: this.parsePositiveInteger(payload.kpiId, 'KPI'),
      userId: String(payload.userId || '').trim(),
      workYear: this.parsePositiveInteger(payload.workYear, 'Anio de trabajo'),
      workMonth: this.parseMonth(payload.workMonth)
    };

    if (!target.userId) {
      throw new Error('Usuario invalido para gestion.');
    }

    return target;
  }
}

module.exports = new ManagementService();
