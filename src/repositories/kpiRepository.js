const { query, withTransaction } = require('../config/db');

function kpiValues(payload) {
  return [
    payload.nombre,
    payload.tipo,
    payload.kpiBaseId,
    payload.icono,
    payload.descripcion,
    payload.frecuencia,
    payload.formato,
    payload.objetivo,
    payload.mejorDireccion,
    payload.categoriaCatalogId,
    payload.tipoAgregacion,
    payload.valorMin,
    payload.valorSuficiente,
    payload.valorSobresaliente
  ];
}

function validateBaseKpi(baseKpi) {
  if (!baseKpi || baseKpi.tipo !== 'captura' || baseKpi.formato === 'fecha') {
    throw new Error('Debes seleccionar un KPI base valido (tipo captura y formato numerico/porcentaje).');
  }
}

function toIsoString(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.toISOString();
}

function toNullableString(value) {
  if (value === null || value === undefined) {
    return null;
  }

  return String(value);
}

function mapKpiRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    tipo: row.tipo,
    kpiBaseId: row.kpi_base_id ? Number(row.kpi_base_id) : null,
    kpiBaseNombre: row.kpi_base_nombre || null,
    icono: row.icono,
    descripcion: row.descripcion,
    frecuencia: row.frecuencia,
    formato: row.formato,
    objetivo: toNullableString(row.objetivo),
    mejorDireccion: row.mejor_direccion,
    categoriaCatalogId: row.categoria_catalog_id,
    categoriaNombre: row.categoria_nombre,
    tipoAgregacion: row.tipo_agregacion,
    valorMin: toNullableString(row.valor_min),
    valorSuficiente: toNullableString(row.valor_suficiente),
    valorSobresaliente: toNullableString(row.valor_sobresaliente),
    usuariosAsignados: Number(row.usuarios_asignados || 0),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at)
  };
}

const baseSelect = `
  SELECT
    k.id,
    k.nombre,
    k.tipo,
    k.kpi_base_id,
    kb.nombre AS kpi_base_nombre,
    k.icono,
    k.descripcion,
    k.frecuencia,
    k.formato,
    k.objetivo,
    k.mejor_direccion,
    k.categoria_catalog_id,
    c.name AS categoria_nombre,
    k.tipo_agregacion,
    k.valor_min,
    k.valor_suficiente,
    k.valor_sobresaliente,
    COUNT(ka.user_id)::INTEGER AS usuarios_asignados,
    k.created_at,
    k.updated_at
  FROM kpis k
  INNER JOIN catalogs c ON c.id = k.categoria_catalog_id
  LEFT JOIN kpis kb ON kb.id = k.kpi_base_id
  LEFT JOIN kpi_user_assignments ka ON ka.kpi_id = k.id
`;

class KpiRepository {
  async getAll() {
    const { rows } = await query(
      `
        ${baseSelect}
        GROUP BY
          k.id,
          k.nombre,
          k.tipo,
          k.kpi_base_id,
          kb.nombre,
          k.icono,
          k.descripcion,
          k.frecuencia,
          k.formato,
          k.objetivo,
          k.mejor_direccion,
          k.categoria_catalog_id,
          c.name,
          k.tipo_agregacion,
          k.valor_min,
          k.valor_suficiente,
          k.valor_sobresaliente,
          k.created_at,
          k.updated_at
        ORDER BY k.id DESC
      `
    );

    return rows.map(mapKpiRow);
  }

  async getById(id) {
    const { rows } = await query(
      `
        ${baseSelect}
        WHERE k.id = $1
        GROUP BY
          k.id,
          k.nombre,
          k.tipo,
          k.kpi_base_id,
          kb.nombre,
          k.icono,
          k.descripcion,
          k.frecuencia,
          k.formato,
          k.objetivo,
          k.mejor_direccion,
          k.categoria_catalog_id,
          c.name,
          k.tipo_agregacion,
          k.valor_min,
          k.valor_suficiente,
          k.valor_sobresaliente,
          k.created_at,
          k.updated_at
        LIMIT 1
      `,
      [id]
    );

    return rows[0] ? mapKpiRow(rows[0]) : null;
  }

  async create(payload) {
    const { rows } = await withTransaction(async (client) => {
      if (payload.kpiBaseId) {
        const { rows: bases } = await client.query(
          'SELECT tipo, formato FROM kpis WHERE id = $1 FOR SHARE',
          [payload.kpiBaseId]
        );
        validateBaseKpi(bases[0]);
      }

      return client.query(
        `
          INSERT INTO kpis (
            nombre,
            tipo,
            kpi_base_id,
            icono,
            descripcion,
            frecuencia,
            formato,
            objetivo,
            mejor_direccion,
            categoria_catalog_id,
            tipo_agregacion,
            valor_min,
            valor_suficiente,
            valor_sobresaliente
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          RETURNING
            id,
            nombre,
            tipo,
            kpi_base_id,
            icono,
            descripcion,
            frecuencia,
            formato,
            objetivo,
            mejor_direccion,
            categoria_catalog_id,
            tipo_agregacion,
            valor_min,
            valor_suficiente,
            valor_sobresaliente,
            created_at,
            updated_at
        `,
        kpiValues(payload)
      );
    });

    if (!rows[0]) {
      return null;
    }

    const createdRow = rows[0];
    const categoryName = await query('SELECT name FROM catalogs WHERE id = $1 LIMIT 1', [
      createdRow.categoria_catalog_id
    ]);
    const baseKpiName = createdRow.kpi_base_id
      ? await query('SELECT nombre FROM kpis WHERE id = $1 LIMIT 1', [createdRow.kpi_base_id])
      : null;

    return mapKpiRow({
      ...createdRow,
      categoria_nombre: categoryName.rows[0]?.name || 'Sin categoria',
      kpi_base_nombre: baseKpiName?.rows[0]?.nombre || null,
      usuarios_asignados: 0
    });
  }

  async update(id, payload) {
    await withTransaction(async (client) => {
      const ids = payload.kpiBaseId ? [id, payload.kpiBaseId] : [id];
      // Captures and KPI creation take shared locks on these same rows.
      const { rows } = await client.query(
        `SELECT id, tipo, formato, categoria_catalog_id FROM kpis
         WHERE id = ANY($1::INTEGER[]) ORDER BY id FOR NO KEY UPDATE`,
        [ids]
      );
      const current = rows.find((row) => row.id === id);
      if (!current) {
        throw Object.assign(new Error('KPI no encontrado.'), { status: 404 });
      }

      if (payload.kpiBaseId) {
        validateBaseKpi(rows.find((row) => row.id === payload.kpiBaseId && row.id !== id));
      }

      if (payload.tipo !== current.tipo || payload.formato !== current.formato) {
        const { rows: [usage] } = await client.query(
          `SELECT
             EXISTS (SELECT 1 FROM kpi_data_entries WHERE kpi_id = $1) AS has_entries,
             EXISTS (SELECT 1 FROM kpis WHERE kpi_base_id = $1) AS has_dependents`,
          [id]
        );

        if (usage.has_entries) {
          throw new Error('No puedes cambiar el tipo o formato de un KPI que tiene capturas.');
        }
        if (usage.has_dependents && (payload.tipo !== 'captura' || payload.formato === 'fecha')) {
          throw new Error('Otro KPI depende de este indicador como base.');
        }
      }

      if (payload.categoriaCatalogId !== current.categoria_catalog_id) {
        const { rows: [category] } = await client.query(
          "SELECT is_active FROM catalogs WHERE id = $1 AND type = 'kpi_categories' FOR SHARE",
          [payload.categoriaCatalogId]
        );
        if (!category?.is_active) {
          throw new Error('Solo puedes seleccionar categorias KPI activas.');
        }
      }

      await client.query(
        `UPDATE kpis
         SET nombre = $1, tipo = $2, kpi_base_id = $3, icono = $4,
             descripcion = $5, frecuencia = $6, formato = $7, objetivo = $8,
             mejor_direccion = $9, categoria_catalog_id = $10, tipo_agregacion = $11,
             valor_min = $12, valor_suficiente = $13, valor_sobresaliente = $14,
             updated_at = NOW()
         WHERE id = $15`,
        [...kpiValues(payload), id]
      );
    });
  }

  async countByCategoryId(categoryId) {
    const { rows } = await query(
      'SELECT COUNT(*)::INTEGER AS total FROM kpis WHERE categoria_catalog_id = $1',
      [categoryId]
    );

    return rows[0]?.total || 0;
  }

  async getAssignedUserIds(kpiId) {
    const { rows } = await query(
      'SELECT user_id FROM kpi_user_assignments WHERE kpi_id = $1 ORDER BY user_id',
      [kpiId]
    );

    return rows.map((row) => row.user_id);
  }

  async replaceAssignments(kpiId, userIds) {
    const uniqueUserIds = Array.from(new Set(userIds));

    await withTransaction(async (client) => {
      await client.query('DELETE FROM kpi_user_assignments WHERE kpi_id = $1', [kpiId]);

      if (!uniqueUserIds.length) {
        return;
      }

      await client.query(
        `
          INSERT INTO kpi_user_assignments (kpi_id, user_id)
          SELECT $1, UNNEST($2::VARCHAR(40)[])
        `,
        [kpiId, uniqueUserIds]
      );
    });
  }
}

module.exports = new KpiRepository();
