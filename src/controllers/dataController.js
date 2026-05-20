const dataService = require('../services/dataService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class DataController {
  async index(req, res) {
    try {
      const data = await dataService.getViewData(req.session.user.id, req.query.userId);

      return res.render('data/index', {
        title: 'Datos',
        activeMenu: 'datos',
        workPeriod: data.workPeriod,
        users: data.users,
        selectedUser: data.selectedUser,
        isAdmin: data.isAdmin,
        kpis: data.kpis
      });
    } catch (error) {
      setFlash(req, 'error', error.message);
      return res.redirect('/tablero');
    }
  }

  async save(req, res) {
    const selectedUserId = req.body.userId;
    const entriesPayload = this.resolveEntriesPayload(req.body);

    try {
      await dataService.saveData(req.session.user.id, selectedUserId, entriesPayload);
      setFlash(req, 'success', 'Datos guardados y enviados a aprobacion.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    const redirectUser = encodeURIComponent(String(selectedUserId || '').trim());
    return res.redirect(redirectUser ? `/datos?userId=${redirectUser}` : '/datos');
  }

  async history(req, res) {
    try {
      const data = await dataService.getHistoryData(
        req.session.user.id,
        req.query.userId,
        req.query.kpiId
      );

      return res.render('data/history', {
        title: 'Historial KPI',
        activeMenu: 'datos',
        workPeriod: data.workPeriod,
        users: data.users,
        selectedUser: data.selectedUser,
        kpi: data.kpi,
        history: data.history
      });
    } catch (error) {
      setFlash(req, 'error', error.message);
      const userId = encodeURIComponent(String(req.query.userId || '').trim());
      return res.redirect(userId ? `/datos?userId=${userId}` : '/datos');
    }
  }

  resolveEntriesPayload(body) {
    if (body.entries && typeof body.entries === 'object') {
      return body.entries;
    }

    const entries = {};
    const fields = Object.entries(body || {});

    for (const [key, value] of fields) {
      const match = /^entries\[(.+)\]$/.exec(key);
      if (!match) {
        continue;
      }

      entries[match[1]] = value;
    }

    return entries;
  }
}

module.exports = new DataController();
