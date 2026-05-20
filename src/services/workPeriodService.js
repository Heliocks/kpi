const workPeriodRepository = require('../repositories/workPeriodRepository');

class WorkPeriodService {
  async getCurrentPeriod() {
    const current = await workPeriodRepository.getCurrent();

    if (current) {
      return current;
    }

    const now = new Date();
    return workPeriodRepository.upsert(now.getUTCFullYear(), now.getUTCMonth() + 1);
  }

  async setCurrentPeriod(workYear, workMonth) {
    const parsedYear = Number(workYear);
    const parsedMonth = Number(workMonth);

    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      throw new Error('El anio de trabajo debe estar entre 2000 y 2100.');
    }

    if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
      throw new Error('El mes de trabajo debe estar entre 1 y 12.');
    }

    return workPeriodRepository.upsert(parsedYear, parsedMonth);
  }
}

module.exports = new WorkPeriodService();
