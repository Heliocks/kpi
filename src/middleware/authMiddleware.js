const userService = require('../services/userService');

function isAdminRole(user) {
  const roleName = String(user?.rolNombre || '').trim().toUpperCase();
  return roleName === 'ADMINISTRADOR';
}

async function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.session.flash = {
      type: 'error',
      message: 'Tu sesion expiro. Inicia sesion de nuevo.'
    };
    return res.redirect('/login');
  }

  const user = await userService.getUserById(req.session.user.id);
  if (!user || !user.isActive) {
    delete req.session.user;
    req.session.flash = {
      type: 'error',
      message: 'Tu usuario esta inactivo. Contacta al administrador.'
    };
    return res.redirect('/login');
  }

  return next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || !isAdminRole(req.session.user)) {
    req.session.flash = {
      type: 'error',
      message: 'No tienes permisos para acceder a Configuracion.'
    };
    return res.redirect('/tablero');
  }

  return next();
}

function redirectIfAuthenticated(req, res, next) {
  if (req.session.user) {
    return res.redirect('/tablero');
  }

  return next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  redirectIfAuthenticated
};
