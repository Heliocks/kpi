const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const catalogService = require('./catalogService');
const { createId } = require('../utils/id');

class UserService {
  async listUsers() {
    const [users, catalogs] = await Promise.all([
      userRepository.getAll(),
      catalogService.getCatalogs()
    ]);

    const departmentMap = this.toMap(catalogs.departments);
    const roleMap = this.toMap(catalogs.roles);
    const groupMap = this.toMap(catalogs.groups);
    const userNameMap = users.reduce((acc, user) => {
      acc[user.id] = user.nombre;
      return acc;
    }, {});

    return users.map((user) => ({
      id: user.id,
      nombre: user.nombre,
      correo: user.correo,
      usuario: user.usuario,
      departamentoCatalogId: user.departamentoCatalogId,
      rolCatalogId: user.rolCatalogId,
      grupoCatalogId: user.grupoCatalogId || null,
      jefeDirectoUserId: user.jefeDirectoUserId || null,
      aprobadorDesignadoUserId: user.aprobadorDesignadoUserId || null,
      isActive: user.isActive,
      estadoNombre: user.isActive ? 'Activo' : 'Inactivo',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      departamentoNombre: departmentMap[user.departamentoCatalogId] || 'Sin definir',
      rolNombre: roleMap[user.rolCatalogId] || 'Sin definir',
      grupoNombre: groupMap[user.grupoCatalogId] || 'Sin grupo',
      jefeDirectoNombre: userNameMap[user.jefeDirectoUserId] || 'Sin jefe directo',
      aprobadorDesignadoNombre: userNameMap[user.aprobadorDesignadoUserId] || 'Sin aprobador'
    }));
  }

  async getUserById(id) {
    return userRepository.getById(id);
  }

  async createUser(payload) {
    await this.validatePayload(payload);

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const newUser = {
      id: createId('user'),
      nombre: payload.nombre.trim(),
      correo: payload.correo.trim().toLowerCase(),
      usuario: payload.usuario.trim(),
      departamentoCatalogId: payload.departamentoCatalogId,
      rolCatalogId: payload.rolCatalogId,
      grupoCatalogId: this.normalizeOptionalId(payload.grupoCatalogId),
      jefeDirectoUserId: this.normalizeOptionalId(payload.jefeDirectoUserId),
      aprobadorDesignadoUserId: this.normalizeOptionalId(payload.aprobadorDesignadoUserId),
      passwordHash,
      isActive: true
    };

    return userRepository.create(newUser);
  }

  async updateUser(id, payload) {
    const existingUser = await userRepository.getById(id);

    if (!existingUser) {
      throw new Error('Usuario no encontrado.');
    }

    await this.validatePayload(payload, id, existingUser);

    let passwordHash = existingUser.passwordHash;
    if (payload.password?.trim()) {
      passwordHash = await bcrypt.hash(payload.password.trim(), 10);
    }

    const updated = await userRepository.update(id, {
      nombre: payload.nombre.trim(),
      correo: payload.correo.trim().toLowerCase(),
      usuario: existingUser.usuario,
      departamentoCatalogId: payload.departamentoCatalogId,
      rolCatalogId: payload.rolCatalogId,
      grupoCatalogId: this.normalizeOptionalId(payload.grupoCatalogId),
      jefeDirectoUserId: this.normalizeOptionalId(payload.jefeDirectoUserId),
      aprobadorDesignadoUserId: this.normalizeOptionalId(payload.aprobadorDesignadoUserId),
      passwordHash
    });

    if (!updated) {
      throw new Error('Usuario no encontrado.');
    }

    return updated;
  }

  async setUserStatus(id, isActive) {
    const updated = await userRepository.setActive(id, isActive);

    if (!updated) {
      throw new Error('Usuario no encontrado.');
    }

    return updated;
  }

  async deleteUser(id) {
    const deleted = await userRepository.delete(id);

    if (!deleted) {
      throw new Error('Usuario no encontrado.');
    }
  }

  async findByEmail(correo) {
    return userRepository.findByEmail(correo || '');
  }

  async validatePayload(payload, currentId, existingUser) {
    const nombre = payload.nombre?.trim();
    const correo = payload.correo?.trim().toLowerCase();
    const usuario = payload.usuario?.trim();

    if (!nombre) {
      throw new Error('El nombre es obligatorio.');
    }

    if (!correo || !/^\S+@\S+\.\S+$/.test(correo)) {
      throw new Error('El correo es obligatorio y debe tener formato valido.');
    }

    if (!payload.departamentoCatalogId || !payload.rolCatalogId) {
      throw new Error('Departamento y rol son obligatorios.');
    }

    if (!currentId && !usuario) {
      throw new Error('El usuario es obligatorio.');
    }

    if (usuario && /\s/.test(usuario)) {
      throw new Error('El usuario no debe contener espacios.');
    }

    if (currentId && existingUser && usuario && usuario !== existingUser.usuario) {
      throw new Error('El usuario no puede modificarse una vez creado.');
    }

    const users = await userRepository.getAll();

    const duplicateEmail = users.some(
      (user) => user.correo.toLowerCase() === correo && user.id !== currentId
    );

    if (duplicateEmail) {
      throw new Error('El correo ya esta registrado.');
    }

    if (!currentId) {
      const duplicateUsername = users.some(
        (user) => user.usuario.toLowerCase() === usuario.toLowerCase()
      );

      if (duplicateUsername) {
        throw new Error('El usuario ya esta registrado.');
      }
    }

    if (!currentId && !payload.password?.trim()) {
      throw new Error('La contrasena es obligatoria para crear usuarios.');
    }

    this.validateUserRelations(payload, users, currentId);
    await this.validateCatalogSelection(payload);
  }

  async validateCatalogSelection(payload) {
    const catalogs = await catalogService.getCatalogs();

    const selectedDepartment = catalogs.departments.find(
      (item) => item.id === payload.departamentoCatalogId
    );
    const selectedRole = catalogs.roles.find((item) => item.id === payload.rolCatalogId);
    const normalizedGroupId = this.normalizeOptionalId(payload.grupoCatalogId);
    const selectedGroup = normalizedGroupId
      ? catalogs.groups.find((item) => item.id === normalizedGroupId)
      : null;

    if (!selectedDepartment || !selectedRole) {
      throw new Error('Debes seleccionar valores validos de los catalogos.');
    }

    if (!selectedDepartment.isActive || !selectedRole.isActive) {
      throw new Error('Solo puedes seleccionar catalogos activos.');
    }

    if (normalizedGroupId && !selectedGroup) {
      throw new Error('El grupo seleccionado no es valido.');
    }

    if (selectedGroup && !selectedGroup.isActive) {
      throw new Error('Solo puedes seleccionar grupos activos.');
    }
  }

  toMap(rows) {
    return rows.reduce((acc, row) => {
      acc[row.id] = row.name;
      return acc;
    }, {});
  }

  normalizeOptionalId(value) {
    const parsedValue = String(value || '').trim();
    return parsedValue || null;
  }

  validateUserRelations(payload, users, currentId) {
    const jefeDirectoUserId = this.normalizeOptionalId(payload.jefeDirectoUserId);
    const aprobadorDesignadoUserId = this.normalizeOptionalId(payload.aprobadorDesignadoUserId);

    if (currentId && (jefeDirectoUserId === currentId || aprobadorDesignadoUserId === currentId)) {
      throw new Error('Jefe directo y aprobador designado deben ser usuarios distintos al usuario editado.');
    }

    const usersById = users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    if (jefeDirectoUserId) {
      const jefeDirecto = usersById[jefeDirectoUserId];

      if (!jefeDirecto) {
        throw new Error('El jefe directo seleccionado no es valido.');
      }

      if (!jefeDirecto.isActive) {
        throw new Error('Solo puedes asignar un jefe directo activo.');
      }
    }

    if (aprobadorDesignadoUserId) {
      const aprobadorDesignado = usersById[aprobadorDesignadoUserId];

      if (!aprobadorDesignado) {
        throw new Error('El aprobador designado seleccionado no es valido.');
      }

      if (!aprobadorDesignado.isActive) {
        throw new Error('Solo puedes asignar un aprobador designado activo.');
      }
    }
  }
}

module.exports = new UserService();
