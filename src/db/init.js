const dotenv = require('dotenv');
const { initializeDatabase, checkDatabaseConnection } = require('./bootstrap');
const { pool } = require('../config/db');

dotenv.config({ quiet: true });

(async () => {
  try {
    await checkDatabaseConnection();
    await initializeDatabase();
    console.log('Base de datos inicializada correctamente.');
  } catch (error) {
    console.error('No se pudo inicializar la base de datos:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
