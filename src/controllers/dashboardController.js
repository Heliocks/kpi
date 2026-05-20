class DashboardController {
  render(req, res) {
    res.render('dashboard/index', {
      title: 'Tablero',
      activeMenu: 'tablero'
    });
  }
}

module.exports = new DashboardController();
