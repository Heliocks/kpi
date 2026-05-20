const { query } = require('../config/db');

function toIsoString(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.toISOString();
}

function mapUserRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    correo: row.correo,
    usuario: row.usuario,
    departamentoCatalogId: row.departamento_catalog_id,
    rolCatalogId: row.rol_catalog_id,
    grupoCatalogId: row.grupo_catalog_id,
    jefeDirectoUserId: row.jefe_directo_user_id,
    aprobadorDesignadoUserId: row.aprobador_designado_user_id,
    passwordHash: row.password_hash,
    isActive: row.is_active,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at)
  };
}

const baseSelect = `
  SELECT
    id,
    nombre,
    correo,
    usuario,
    departamento_catalog_id,
    rol_catalog_id,
    grupo_catalog_id,
    jefe_directo_user_id,
    aprobador_designado_user_id,
    password_hash,
    is_active,
    created_at,
    updated_at
  FROM users
`;

class UserRepository {
  async getAll() {
    const { rows } = await query(`${baseSelect} ORDER BY created_at DESC`);
    return rows.map(mapUserRow);
  }

  async getById(id) {
    const { rows } = await query(`${baseSelect} WHERE id = $1 LIMIT 1`, [id]);
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async findByEmail(correo) {
    const { rows } = await query(`${baseSelect} WHERE LOWER(correo) = LOWER($1) LIMIT 1`, [correo]);
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async create(user) {
    const { rows } = await query(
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
          password_hash,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING
          id,
          nombre,
          correo,
          usuario,
          departamento_catalog_id,
          rol_catalog_id,
          grupo_catalog_id,
          jefe_directo_user_id,
          aprobador_designado_user_id,
          password_hash,
          is_active,
          created_at,
          updated_at
      `,
      [
        user.id,
        user.nombre,
        user.correo,
        user.usuario,
        user.departamentoCatalogId,
        user.rolCatalogId,
        user.grupoCatalogId,
        user.jefeDirectoUserId,
        user.aprobadorDesignadoUserId,
        user.passwordHash,
        user.isActive
      ]
    );

    return mapUserRow(rows[0]);
  }

  async update(id, user) {
    const { rows } = await query(
      `
        UPDATE users
        SET
          nombre = $2,
          correo = $3,
          usuario = $4,
          departamento_catalog_id = $5,
          rol_catalog_id = $6,
          grupo_catalog_id = $7,
          jefe_directo_user_id = $8,
          aprobador_designado_user_id = $9,
          password_hash = $10,
          updated_at = NOW()
        WHERE id = $1
        RETURNING
          id,
          nombre,
          correo,
          usuario,
          departamento_catalog_id,
          rol_catalog_id,
          grupo_catalog_id,
          jefe_directo_user_id,
          aprobador_designado_user_id,
          password_hash,
          is_active,
          created_at,
          updated_at
      `,
      [
        id,
        user.nombre,
        user.correo,
        user.usuario,
        user.departamentoCatalogId,
        user.rolCatalogId,
        user.grupoCatalogId,
        user.jefeDirectoUserId,
        user.aprobadorDesignadoUserId,
        user.passwordHash
      ]
    );

    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async setActive(id, isActive) {
    const { rows } = await query(
      `
        UPDATE users
        SET
          is_active = $2,
          updated_at = NOW()
        WHERE id = $1
        RETURNING
          id,
          nombre,
          correo,
          usuario,
          departamento_catalog_id,
          rol_catalog_id,
          grupo_catalog_id,
          jefe_directo_user_id,
          aprobador_designado_user_id,
          password_hash,
          is_active,
          created_at,
          updated_at
      `,
      [id, isActive]
    );

    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async delete(id) {
    const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id]);
    return rowCount > 0;
  }
}

module.exports = new UserRepository();
