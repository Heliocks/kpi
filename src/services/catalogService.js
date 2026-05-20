const catalogRepository = require('../repositories/catalogRepository');
const userRepository = require('../repositories/userRepository');
const kpiRepository = require('../repositories/kpiRepository');
const { CATALOG_TYPES } = require('../config/constants');
const { createId } = require('../utils/id');

class CatalogService {
  async getCatalogs() {
    return catalogRepository.getAll();
  }

  getCatalogTypes() {
    return Object.values(CATALOG_TYPES);
  }

  getCatalogLabel(type) {
    return CATALOG_TYPES[type]?.label || type;
  }

  async createItem(type, payload) {
    this.validateType(type);

    const name = payload.name?.trim();
    if (!name) {
      throw new Error('El nombre del catalogo es obligatorio.');
    }

    const rows = await catalogRepository.getType(type);
    this.ensureUniqueName(rows, name);

    const item = {
      id: createId(type.slice(0, 4)),
      name,
      isActive: payload.isActive === 'on' || payload.isActive === true
    };

    return catalogRepository.create(type, item);
  }

  async updateItem(type, id, payload) {
    this.validateType(type);

    const name = payload.name?.trim();
    if (!name) {
      throw new Error('El nombre del catalogo es obligatorio.');
    }

    const rows = await catalogRepository.getType(type);
    const current = rows.find((row) => row.id === id);

    if (!current) {
      throw new Error('No se encontro el registro del catalogo.');
    }

    this.ensureUniqueName(rows, name, id);

    const updated = await catalogRepository.update(type, id, {
      name,
      isActive: payload.isActive === 'on' || payload.isActive === true
    });

    if (!updated) {
      throw new Error('No se encontro el registro del catalogo.');
    }

    return updated;
  }

  async deleteItem(type, id) {
    this.validateType(type);
    await this.ensureNotInUse(type, id);

    const deleted = await catalogRepository.delete(type, id);

    if (!deleted) {
      throw new Error('No se encontro el registro del catalogo.');
    }
  }

  async ensureNotInUse(type, id) {
    const users = await userRepository.getAll();
    const fieldByType = {
      departments: 'departamentoCatalogId',
      roles: 'rolCatalogId',
      groups: 'grupoCatalogId'
    };

    const field = fieldByType[type];
    const inUse = users.some((user) => user[field] === id);
    const inUseByKpiCategory =
      type === 'kpi_categories' ? (await kpiRepository.countByCategoryId(id)) > 0 : false;

    if (inUse || inUseByKpiCategory) {
      throw new Error('No se puede eliminar: este valor esta siendo usado en el sistema.');
    }
  }

  validateType(type) {
    if (!catalogRepository.isValidType(type)) {
      throw new Error('Tipo de catalogo invalido.');
    }
  }

  ensureUniqueName(rows, name, currentId) {
    const duplicate = rows.some(
      (row) => row.name.toLowerCase() === name.toLowerCase() && row.id !== currentId
    );

    if (duplicate) {
      throw new Error('Ya existe un elemento con ese nombre.');
    }
  }
}

module.exports = new CatalogService();
