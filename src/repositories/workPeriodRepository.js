const { query } = require('../config/db');

class WorkPeriodRepository {
  async getCurrent() {
    const { rows } = await query(
      'SELECT id, work_year, work_month, updated_at FROM work_period_settings WHERE id = 1 LIMIT 1'
    );

    if (!rows[0]) {
      return null;
    }

    return {
      id: rows[0].id,
      workYear: rows[0].work_year,
      workMonth: rows[0].work_month,
      updatedAt: rows[0].updated_at
    };
  }

  async upsert(workYear, workMonth) {
    const { rows } = await query(
      `
        INSERT INTO work_period_settings (id, work_year, work_month, updated_at)
        VALUES (1, $1, $2, NOW())
        ON CONFLICT (id) DO UPDATE
        SET
          work_year = EXCLUDED.work_year,
          work_month = EXCLUDED.work_month,
          updated_at = NOW()
        RETURNING id, work_year, work_month, updated_at
      `,
      [workYear, workMonth]
    );

    return {
      id: rows[0].id,
      workYear: rows[0].work_year,
      workMonth: rows[0].work_month,
      updatedAt: rows[0].updated_at
    };
  }
}

module.exports = new WorkPeriodRepository();
