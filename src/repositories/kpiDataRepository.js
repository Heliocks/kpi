const { query, withTransaction } = require('../config/db');

function toNullableString(value) {
  if (value === null || value === undefined) {
    return null;
  }

  return String(value);
}

function mapKpiDataRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    tipo: row.tipo,
    kpiBaseId: row.kpi_base_id ? Number(row.kpi_base_id) : null,
    icono: row.icono,
    frecuencia: row.frecuencia,
    formato: row.formato,
    objetivo: toNullableString(row.objetivo),
    currentValue: toNullableString(row.current_value)
  };
}

class KpiDataRepository {
  async getAssignedKpisWithData(userId, workYear, workMonth) {
    const { rows } = await query(
      `
        SELECT
          k.id,
          k.nombre,
          k.tipo,
          k.kpi_base_id,
          k.icono,
          k.frecuencia,
          k.formato,
          k.objetivo,
          CASE
            WHEN k.tipo = 'gestion' THEN management_values.avg_value::TEXT
            ELSE d.valor
          END AS current_value
        FROM kpi_user_assignments a
        INNER JOIN kpis k ON k.id = a.kpi_id
        LEFT JOIN kpi_data_entries d
          ON d.kpi_id = a.kpi_id
          AND d.user_id = a.user_id
          AND d.work_year = $2
          AND d.work_month = $3
          AND d.is_approved = TRUE
        LEFT JOIN LATERAL (
          SELECT AVG(REPLACE(s.valor, ',', '.')::NUMERIC) AS avg_value
          FROM kpi_data_entries s
          WHERE s.kpi_id = k.kpi_base_id
            AND s.work_year = $2
            AND s.work_month = $3
            AND s.is_approved = TRUE
            AND s.valor ~ '^-?\\d+(?:[\\.,]\\d+)?$'
        ) management_values ON k.tipo = 'gestion'
        WHERE a.user_id = $1
        ORDER BY k.id ASC
      `,
      [userId, workYear, workMonth]
    );

    return rows.map(mapKpiDataRow);
  }

  async savePeriodValues(userId, workYear, workMonth, values) {
    await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT id, tipo, formato FROM kpis
         WHERE id = ANY($1::INTEGER[]) ORDER BY id FOR SHARE`,
        [values.map((value) => value.kpiId)]
      );
      const currentKpis = new Map(rows.map((row) => [row.id, row]));
      for (const value of values) {
        const kpi = currentKpis.get(value.kpiId);
        if (kpi?.tipo !== 'captura' || kpi.formato !== value.formato) {
          throw new Error('La configuracion del KPI cambio. Vuelve a cargar la captura.');
        }

        if (value.valor === null) {
          await client.query(
            `
              DELETE FROM kpi_data_entries
              WHERE kpi_id = $1
                AND user_id = $2
                AND work_year = $3
                AND work_month = $4
            `,
            [value.kpiId, userId, workYear, workMonth]
          );

          continue;
        }

        await client.query(
          `
            INSERT INTO kpi_data_entries (
              kpi_id,
              user_id,
              work_year,
              work_month,
              valor,
              is_approved,
              approved_by_user_id,
              approved_at,
              updated_at
            )
            VALUES ($1, $2, $3, $4, $5, FALSE, NULL, NULL, NOW())
            ON CONFLICT (kpi_id, user_id, work_year, work_month) DO UPDATE
            SET
              valor = EXCLUDED.valor,
              is_approved = FALSE,
              approved_by_user_id = NULL,
              approved_at = NULL,
              updated_at = NOW()
          `,
          [value.kpiId, userId, workYear, workMonth, value.valor]
        );
      }
    });
  }

  async getHistoryByKpiAndUser(kpiId, userId) {
    const { rows } = await query(
      `
        SELECT
          work_year,
          work_month,
          valor,
          updated_at
        FROM kpi_data_entries
        WHERE kpi_id = $1
          AND user_id = $2
          AND is_approved = TRUE
        ORDER BY work_year DESC, work_month DESC
      `,
      [kpiId, userId]
    );

    return rows.map((row) => ({
      workYear: row.work_year,
      workMonth: row.work_month,
      valor: toNullableString(row.valor),
      updatedAt: row.updated_at
    }));
  }

  async getManagementHistoryByBaseKpi(baseKpiId) {
    const { rows } = await query(
      `
        SELECT
          work_year,
          work_month,
          AVG(REPLACE(valor, ',', '.')::NUMERIC) AS avg_value,
          MAX(updated_at) AS updated_at
        FROM kpi_data_entries
        WHERE kpi_id = $1
          AND is_approved = TRUE
          AND valor ~ '^-?\\d+(?:[\\.,]\\d+)?$'
        GROUP BY work_year, work_month
        ORDER BY work_year DESC, work_month DESC
      `,
      [baseKpiId]
    );

    return rows.map((row) => ({
      workYear: row.work_year,
      workMonth: row.work_month,
      valor: toNullableString(row.avg_value),
      updatedAt: row.updated_at
    }));
  }

  async getPendingApprovalsByApprover(approverUserId) {
    const { rows } = await query(
      `
        SELECT
          d.kpi_id,
          d.user_id,
          d.work_year,
          d.work_month,
          d.valor,
          d.updated_at,
          k.nombre AS kpi_nombre,
          k.icono AS kpi_icono,
          k.formato AS kpi_formato,
          u.nombre AS usuario_nombre,
          u.usuario AS usuario_login
        FROM kpi_data_entries d
        INNER JOIN users u ON u.id = d.user_id
        INNER JOIN kpis k ON k.id = d.kpi_id
        WHERE d.is_approved = FALSE
          AND u.aprobador_designado_user_id = $1
        ORDER BY d.work_year DESC, d.work_month DESC, d.updated_at DESC
      `,
      [approverUserId]
    );

    return rows.map((row) => ({
      kpiId: row.kpi_id,
      userId: row.user_id,
      workYear: row.work_year,
      workMonth: row.work_month,
      valor: toNullableString(row.valor),
      updatedAt: row.updated_at,
      kpiNombre: row.kpi_nombre,
      kpiIcono: row.kpi_icono,
      kpiFormato: row.kpi_formato,
      usuarioNombre: row.usuario_nombre,
      usuarioLogin: row.usuario_login
    }));
  }

  async approveOne(approverUserId, target) {
    const { rowCount } = await query(
      `
        UPDATE kpi_data_entries d
        SET
          is_approved = TRUE,
          approved_by_user_id = $1,
          approved_at = NOW(),
          updated_at = NOW()
        FROM users u
        WHERE d.kpi_id = $2
          AND d.user_id = $3
          AND d.work_year = $4
          AND d.work_month = $5
          AND d.is_approved = FALSE
          AND u.id = d.user_id
          AND u.aprobador_designado_user_id = $1
      `,
      [approverUserId, target.kpiId, target.userId, target.workYear, target.workMonth]
    );

    return rowCount > 0;
  }

  async approveAllByApprover(approverUserId) {
    const { rowCount } = await query(
      `
        UPDATE kpi_data_entries d
        SET
          is_approved = TRUE,
          approved_by_user_id = $1,
          approved_at = NOW(),
          updated_at = NOW()
        FROM users u
        WHERE d.is_approved = FALSE
          AND u.id = d.user_id
          AND u.aprobador_designado_user_id = $1
      `,
      [approverUserId]
    );

    return rowCount;
  }

  async rejectOne(approverUserId, target) {
    const { rowCount } = await query(
      `
        DELETE FROM kpi_data_entries d
        USING users u
        WHERE d.kpi_id = $2
          AND d.user_id = $3
          AND d.work_year = $4
          AND d.work_month = $5
          AND d.is_approved = FALSE
          AND u.id = d.user_id
          AND u.aprobador_designado_user_id = $1
      `,
      [approverUserId, target.kpiId, target.userId, target.workYear, target.workMonth]
    );

    return rowCount > 0;
  }
}

module.exports = new KpiDataRepository();
