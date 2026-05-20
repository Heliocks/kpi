const authService = require('../services/authService');
const { setFlash } = require('../middleware/viewDataMiddleware');
const { DEFAULT_LOGIN } = require('../config/constants');

class AuthController {
  showLogin(req, res) {
    res.render('auth/login', {
      title: 'Iniciar sesion',
      defaultLogin: DEFAULT_LOGIN
    });
  }

  async login(req, res) {
    try {
      const user = await authService.login(req.body.correo, req.body.password);
      req.session.user = user;
      return res.redirect('/tablero');
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/login');
    }
  }

  logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/login');
    });
  }
}

module.exports = new AuthController();
