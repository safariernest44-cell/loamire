// Loamire website — start here.
// Run with:  npm start      (or "npm run dev" to auto-restart when you save a file)

const cloud = require('./cloud');

(async () => {
  // On the free Render plan the database is restored from Cloudinary before anything opens it
  await cloud.restoreDatabase();

  const app = require('./app');
  const db = require('./db');
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Loamire site running at http://localhost:${PORT}`);
    console.log(`Admin panel:           http://localhost:${PORT}/admin`);
  });

  cloud.startBackups(db);
})().catch((err) => {
  console.error('The site could not start:', err);
  process.exit(1);
});
