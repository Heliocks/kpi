const bcrypt = require('bcryptjs');
const userService = require('./userService');

class AuthService {
  async login(correo, password) {
    const user = await userService.findByEmail(correo || '');

    if (!user) {
      throw new Error('Credenciales invalidas.');
    }

    const validPassword = await bcrypt.compare(password || '', user.passwordHash);
    if (!validPassword) {
      throw new Error('Credenciales invalidas.');
    }

    if (!user.isActive) {
      throw new Error('Tu usuario esta inactivo. Contacta al administrador.');
    }

    const users = await userService.listUsers();
    const userWithLabels = users.find((item) => item.id === user.id);

    return {
      id: user.id,
      nombre: user.nombre,
      correo: user.correo,
      usuario: userWithLabels?.usuario || user.usuario,
      departamentoNombre: userWithLabels?.departamentoNombre || 'Sin definir',
      rolNombre: userWithLabels?.rolNombre || 'Sin definir',
      grupoNombre: userWithLabels?.grupoNombre || 'Sin grupo'
    };
  }
}

module.exports = new AuthService();
