const { query } = require('../config/db');
const { CATALOG_TYPES } = require('../config/constants');

const emptyCatalogs = {
  departments: [],
  roles: [],
  kpi_categories: [],
  groups: []
};

function mapCatalogRow(row) {
  return {
    id: row.id,
    name: row.name,
    isActive: row.is_active
  };
}

class CatalogRepository {
  async getAll() {
    const result = {
      departments: [],
      roles: [],
      kpi_categories: [],
      groups: []
    };

    const { rows } = await query(
      `
        SELECT id, type, name, is_active
        FROM catalogs
        ORDER BY type, name
      `
    );

    for (const row of rows) {
      if (result[row.type]) {
        result[row.type].push(mapCatalogRow(row));
      }
    }

    return {
      ...emptyCatalogs,
      ...result
    };
  }

  async getType(type) {
    const { rows } = await query(
      `
        SELECT id, type, name, is_active
        FROM catalogs
        WHERE type = $1
        ORDER BY name
      `,
      [type]
    );

    return rows.map(mapCatalogRow);
  }

  async create(type, item) {
    const { rows } = await query(
      `
        INSERT INTO catalogs (id, type, name, is_active)
        VALUES ($1, $2, $3, $4)
        RETURNING id, type, name, is_active
      `,
      [item.id, type, item.name, item.isActive]
    );

    return rows[0] ? mapCatalogRow(rows[0]) : null;
  }

  async update(type, id, item) {
    const { rows } = await query(
      `
        UPDATE catalogs
        SET
          name = $3,
          is_active = $4,
          updated_at = NOW()
        WHERE type = $1 AND id = $2
        RETURNING id, type, name, is_active
      `,
      [type, id, item.name, item.isActive]
    );

    return rows[0] ? mapCatalogRow(rows[0]) : null;
  }

  async delete(type, id) {
    const { rowCount } = await query(
      `
        DELETE FROM catalogs
        WHERE type = $1 AND id = $2
      `,
      [type, id]
    );

    return rowCount > 0;
  }

  async findByTypeAndId(type, id) {
    const { rows } = await query(
      `
        SELECT id, type, name, is_active
        FROM catalogs
        WHERE type = $1 AND id = $2
        LIMIT 1
      `,
      [type, id]
    );

    return rows[0] ? mapCatalogRow(rows[0]) : null;
  }

  isValidType(type) {
    return Boolean(CATALOG_TYPES[type]);
  }
}

module.exports = new CatalogRepository();
