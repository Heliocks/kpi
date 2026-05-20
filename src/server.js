const dotenv = require('dotenv');
const app = require('./app');
const { initializeDatabase, checkDatabaseConnection } = require('./db/bootstrap');

dotenv.config({ quiet: true });

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await checkDatabaseConnection();
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`KPI app activa en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar la aplicacion:', error);
    process.exit(1);
  }
}

startServer();
