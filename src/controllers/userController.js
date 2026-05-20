const userService = require('../services/userService');
const catalogService = require('../services/catalogService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class UserController {
  async index(req, res) {
    const [users, catalogs] = await Promise.all([
      userService.listUsers(),
      catalogService.getCatalogs()
    ]);

    res.render('configuration/users/index', {
      title: 'Usuarios',
      activeMenu: 'configuracion',
      users,
      catalogs,
      mode: null,
      formValues: this.emptyForm(),
      selectedUserId: null
    });
  }

  async createForm(req, res) {
    const [users, catalogs] = await Promise.all([
      userService.listUsers(),
      catalogService.getCatalogs()
    ]);

    res.render('configuration/users/index', {
      title: 'Usuarios',
      activeMenu: 'configuracion',
      users,
      catalogs,
      mode: 'create',
      formValues: this.emptyForm(),
      selectedUserId: null
    });
  }

  async editForm(req, res) {
    const [users, catalogs, user] = await Promise.all([
      userService.listUsers(),
      catalogService.getCatalogs(),
      userService.getUserById(req.params.id)
    ]);

    if (!user) {
      setFlash(req, 'error', 'Usuario no encontrado.');
      return res.redirect('/configuracion/usuarios');
    }

    res.render('configuration/users/index', {
      title: 'Usuarios',
      activeMenu: 'configuracion',
      users,
      catalogs,
      mode: 'edit',
      formValues: {
        nombre: user.nombre,
        correo: user.correo,
        usuario: user.usuario,
        departamentoCatalogId: user.departamentoCatalogId,
        rolCatalogId: user.rolCatalogId,
        grupoCatalogId: user.grupoCatalogId || '',
        jefeDirectoUserId: user.jefeDirectoUserId || '',
        aprobadorDesignadoUserId: user.aprobadorDesignadoUserId || '',
        password: ''
      },
      selectedUserId: user.id
    });
  }

  async create(req, res) {
    try {
      await userService.createUser(req.body);
      setFlash(req, 'success', 'Usuario creado correctamente.');
      return res.redirect('/configuracion/usuarios');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/configuracion/usuarios/nuevo');
    }
  }

  async update(req, res) {
    try {
      await userService.updateUser(req.params.id, req.body);
      setFlash(req, 'success', 'Usuario actualizado correctamente.');
      return res.redirect('/configuracion/usuarios');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect(`/configuracion/usuarios/${req.params.id}/editar`);
    }
  }

  async delete(req, res) {
    try {
      if (req.session.user.id === req.params.id) {
        throw new Error('No puedes eliminar el usuario con sesion activa.');
      }

      await userService.deleteUser(req.params.id);
      setFlash(req, 'success', 'Usuario eliminado correctamente.');
      return res.redirect('/configuracion/usuarios');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/configuracion/usuarios');
    }
  }

  async updateStatus(req, res) {
    try {
      const isActive = req.body.isActive === 'true';

      if (req.session.user.id === req.params.id && !isActive) {
        throw new Error('No puedes inactivar tu propio usuario mientras tienes sesion activa.');
      }

      await userService.setUserStatus(req.params.id, isActive);
      setFlash(req, 'success', `Usuario ${isActive ? 'activado' : 'inactivado'} correctamente.`);
      return res.redirect('/configuracion/usuarios');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/configuracion/usuarios');
    }
  }

  emptyForm() {
    return {
      nombre: '',
      correo: '',
      usuario: '',
      departamentoCatalogId: '',
      rolCatalogId: '',
      grupoCatalogId: '',
      jefeDirectoUserId: '',
      aprobadorDesignadoUserId: '',
      password: ''
    };
  }
}

module.exports = new UserController();
