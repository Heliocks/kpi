const catalogService = require('../services/catalogService');
const { setFlash } = require('../middleware/viewDataMiddleware');

class CatalogController {
  async index(req, res) {
    const catalogs = await catalogService.getCatalogs();

    res.render('configuration/catalogs/index', {
      title: 'Catalogos',
      activeMenu: 'configuracion',
      catalogs,
      catalogTypes: catalogService.getCatalogTypes(),
      editing: {
        type: req.query.type || null,
        id: req.query.id || null
      }
    });
  }

  async create(req, res) {
    try {
      await catalogService.createItem(req.params.type, req.body);
      setFlash(req, 'success', 'Elemento del catalogo creado.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/configuracion/catalogos');
  }

  async update(req, res) {
    try {
      await catalogService.updateItem(req.params.type, req.params.id, req.body);
      setFlash(req, 'success', 'Elemento del catalogo actualizado.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/configuracion/catalogos');
  }

  async delete(req, res) {
    try {
      await catalogService.deleteItem(req.params.type, req.params.id);
      setFlash(req, 'success', 'Elemento del catalogo eliminado.');
    } catch (error) {
      setFlash(req, 'error', error.message);
    }

    return res.redirect('/configuracion/catalogos');
  }
}

module.exports = new CatalogController();
