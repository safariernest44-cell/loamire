// Where the site keeps its changing data (database + photos).
//
// - On your computer (no DATA_DIR set): data/loamire.db, public/uploads, data/enquiry-uploads
// - On a host such as Render: set DATA_DIR to the persistent disk (e.g. /var/data) and
//   everything is kept there, so it survives restarts and updates.
//   On the very first start the disk is filled from the seed/ folder (current fabrics, looks and photos).

const path = require('path');
const fs = require('fs');

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : null;

const paths = {
  dataDir: DATA_DIR || path.join(ROOT, 'data'),
  db: path.join(DATA_DIR || path.join(ROOT, 'data'), 'loamire.db'),
  uploads: DATA_DIR ? path.join(DATA_DIR, 'uploads') : path.join(ROOT, 'public', 'uploads'),
  enquiryUploads: path.join(DATA_DIR || path.join(ROOT, 'data'), 'enquiry-uploads'),
  seed: path.join(ROOT, 'seed'),
};

for (const dir of [paths.dataDir, paths.uploads, paths.enquiryUploads]) fs.mkdirSync(dir, { recursive: true });

// First start on an empty disk: copy in the starter database and photos.
// (With Cloudinary storage on, cloud.js does this instead, after trying to restore the backup.)
if (DATA_DIR && !process.env.CLOUDINARY_URL && !fs.existsSync(paths.db) && fs.existsSync(path.join(paths.seed, 'loamire.db'))) {
  fs.copyFileSync(path.join(paths.seed, 'loamire.db'), paths.db);
  const seedUploads = path.join(paths.seed, 'uploads');
  let n = 0;
  if (fs.existsSync(seedUploads)) {
    for (const f of fs.readdirSync(seedUploads)) {
      fs.copyFileSync(path.join(seedUploads, f), path.join(paths.uploads, f));
      n++;
    }
  }
  console.log(`First start: copied starter database and ${n} photos into ${DATA_DIR}`);
}

module.exports = paths;
