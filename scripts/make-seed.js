// Snapshot the current fabrics, looks and their photos into seed/,
// which fills the live site's disk the first time it starts.
// Customer enquiries and admin logins are NOT included.
//
// Run with:  npm run seed

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const paths = require('../paths');
require('../db'); // make sure the database exists and is up to date

const seedDir = paths.seed;
const seedDb = path.join(seedDir, 'loamire.db');
const seedUploads = path.join(seedDir, 'uploads');

fs.rmSync(seedDir, { recursive: true, force: true });
fs.mkdirSync(seedUploads, { recursive: true });

const live = new DatabaseSync(paths.db);
live.exec(`VACUUM INTO '${seedDb.replace(/'/g, "''")}'`);
live.close();

const seed = new DatabaseSync(seedDb);
seed.exec('DELETE FROM enquiries');
seed.exec('DROP TABLE IF EXISTS sessions');
seed.exec('VACUUM');

const images = [
  ...seed.prepare("SELECT image FROM fabrics WHERE image LIKE '/uploads/%'").all(),
  ...seed.prepare("SELECT image FROM looks WHERE image LIKE '/uploads/%'").all(),
].map((r) => path.basename(r.image));
const counts = {
  fabrics: seed.prepare('SELECT COUNT(*) AS n FROM fabrics').get().n,
  looks: seed.prepare('SELECT COUNT(*) AS n FROM looks').get().n,
};
seed.close();

let copied = 0, missing = 0;
for (const f of new Set(images)) {
  const src = path.join(paths.uploads, f);
  if (fs.existsSync(src)) { fs.copyFileSync(src, path.join(seedUploads, f)); copied++; } else missing++;
}

console.log(`Seed ready: ${counts.fabrics} fabrics, ${counts.looks} looks, ${copied} photos${missing ? `, ${missing} missing photos` : ''}.`);
