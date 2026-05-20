const fs = require('fs/promises');
const path = require('path');
const { withTransaction, query } = require('../config/db');

const defaultCatalogs = [
  { id: 'dept-001', type: 'departments', name: 'Direccion General', isActive: true },
  { id: 'dept-002', type: 'departments', name: 'Operacion', isActive: true },
  { id: 'role-001', type: 'roles', name: 'ADMINISTRADOR', isActive: true },
  { id: 'role-002', type: 'roles', name: 'ANALISTA', isActive: true },
  { id: 'role-003', type: 'roles', name: 'COORDINADOR', isActive: true },
  { id: 'role-004', type: 'roles', name: 'GERENTE', isActive: true },
  { id: 'role-005', type: 'roles', name: 'DIRECTOR', isActive: true },
  { id: 'kcat-001', type: 'kpi_categories', name: 'General', isActive: true },
  { id: 'kcat-002', type: 'kpi_categories', name: 'Operacion', isActive: true },
  { id: 'grup-001', type: 'groups', name: 'Corporativo', isActive: true },
  { id: 'grup-002', type: 'groups', name: 'Operacion', isActive: true }
];

const defaultAdmin = {
  id: 'user-001',
  nombre: 'Administrador KPI',
  correo: 'admin@kpi.local',
  usuario: 'admin.kpi',
  departamentoCatalogId: 'dept-001',
  rolCatalogId: 'role-001',
  grupoCatalogId: null,
  jefeDirectoUserId: null,
  aprobadorDesignadoUserId: null,
  isActive: true,
  passwordHash: '$2b$10$K/9kPnFQfh.8kDuCEJZCAuw1rOQ5WQ6P/81n3n/78QF/LdYcL65Bu'
};

async function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');

  await withTransaction(async (client) => {
    await client.query(schemaSql);

    for (const catalog of defaultCatalogs) {
      await client.query(
        `
          INSERT INTO catalogs (id, type, name, is_active)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (id) DO UPDATE
          SET
            type = EXCLUDED.type,
            name = EXCLUDED.name,
            is_active = EXCLUDED.is_active,
            updated_at = NOW()
        `,
        [catalog.id, catalog.type, catalog.name, catalog.isActive]
      );
    }

    await client.query(
      `
        INSERT INTO work_period_settings (id, work_year, work_month)
        VALUES (1, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER)
        ON CONFLICT (id) DO NOTHING
      `
    );

    const existingUsers = await client.query('SELECT id FROM users LIMIT 1');

    if (existingUsers.rowCount === 0) {
      await client.query(
        `
          INSERT INTO users (
            id,
            nombre,
            correo,
            usuario,
            departamento_catalog_id,
            rol_catalog_id,
            grupo_catalog_id,
            jefe_directo_user_id,
            aprobador_designado_user_id,
            is_active,
            password_hash
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        `,
        [
          defaultAdmin.id,
          defaultAdmin.nombre,
          defaultAdmin.correo,
          defaultAdmin.usuario,
          defaultAdmin.departamentoCatalogId,
          defaultAdmin.rolCatalogId,
          defaultAdmin.grupoCatalogId,
          defaultAdmin.jefeDirectoUserId,
          defaultAdmin.aprobadorDesignadoUserId,
          defaultAdmin.isActive,
          defaultAdmin.passwordHash
        ]
      );
    }
  });
}

async function checkDatabaseConnection() {
  await query('SELECT 1');
}

module.exports = {
  initializeDatabase,
  checkDatabaseConnection
};
