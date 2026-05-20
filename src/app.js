const express = require('express');
const path = require('path');
const session = require('express-session');
const methodOverride = require('method-override');
const dotenv = require('dotenv');
const routes = require('./routes');
const { attachViewData } = require('./middleware/viewDataMiddleware');

dotenv.config({ quiet: true });

const app = express();

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(process.cwd(), 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'kpi-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8
    }
  })
);

app.use(attachViewData);
app.use(routes);

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Pagina no encontrada',
    message: 'La ruta solicitada no existe.',
    activeMenu: null
  });
});

app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).render('error', {
    title: 'Error interno',
    message: 'Ocurrio un error inesperado. Intenta nuevamente.',
    activeMenu: null
  });
});

module.exports = app;
