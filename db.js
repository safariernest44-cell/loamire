// SQLite database (built into Node.js — nothing extra to install).
// The database file is created automatically at data/loamire.db on first run.

const { DatabaseSync } = require('node:sqlite');
const site = require('./data/site');
const paths = require('./paths');

const db = new DatabaseSync(paths.db);

db.exec(`
  CREATE TABLE IF NOT EXISTS fabrics (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    description TEXT DEFAULT '',
    price       TEXT DEFAULT '',
    colors      TEXT DEFAULT '',
    image       TEXT DEFAULT '',
    in_stock    INTEGER DEFAULT 1,
    sort        INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS looks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    description TEXT DEFAULT '',
    price       TEXT DEFAULT '',
    colors      TEXT DEFAULT '',
    image       TEXT DEFAULT '',
    published   INTEGER DEFAULT 1,
    sort        INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    phone       TEXT DEFAULT '',
    email       TEXT DEFAULT '',
    interest    TEXT DEFAULT '',
    message     TEXT DEFAULT '',
    is_read     INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// ---------- Upgrades to older databases ----------
const lookCols = db.prepare('PRAGMA table_info(looks)').all().map((c) => c.name);
if (!lookCols.includes('collection')) db.exec("ALTER TABLE looks ADD COLUMN collection TEXT DEFAULT ''");
const enquiryCols = db.prepare('PRAGMA table_info(enquiries)').all().map((c) => c.name);
// JSON list of private photo file names sent with an enquiry
if (!enquiryCols.includes('attachments')) db.exec("ALTER TABLE enquiries ADD COLUMN attachments TEXT DEFAULT '[]'");

// ---------- One-time content updates (only touch looks that still have the old values,
// so anything changed in the admin panel is left alone) ----------
{
  // Sharper, larger lookbook photos (Dec 2026)
  const swapPhoto = db.prepare('UPDATE looks SET image = ? WHERE image = ?');
  for (const set of ['midnight', 'fuchsia', 'tropical']) {
    for (let i = 1; i <= 5; i++) swapPhoto.run(`/uploads/lookbook-${set}-${i}-hd.jpg`, `/uploads/lookbook-${set}-${i}.jpg`);
  }
  // Titles and descriptions from the "Dark Elements" flyer for the black collection
  const retitle = db.prepare('UPDATE looks SET title = ?, description = ? WHERE image = ? AND title = ?');
  [
    ['Corset Ruffle Maxi', 'Corset Midi Dress with Ruffle Detail', 'Structured corset bodice with asymmetric ruffle detailing and front slit. Feminine, bold and elegant.'],
    ['Halter Top + Tiered Ruffle Skirt', 'Halter Neck Top + Tiered Mini Skirt', 'A chic halter neck top with a keyhole detail, paired with a flouncy tiered mini skirt. Playful, stylish and effortless.'],
    ['Corset Wide-Leg Jumpsuit', 'Corset Top + Wide-Leg Trousers', 'A structured corset top with high-waisted wide-leg trousers. Chic, modern and powerful.'],
    ['One-Shoulder Ruffle Mini', 'One Shoulder Draped Mini Dress', 'A statement one-shoulder design with sculptural detail, ruching and asymmetric drape. Bold and striking.'],
    ['Oversized Shirt + Tailored Shorts Set', 'Utility Shirt + Tailored Shorts Set', 'Relaxed, modern and versatile. The perfect balance of comfort and luxury.'],
  ].forEach(([oldTitle, title, description], i) => retitle.run(title, description, `/uploads/lookbook-midnight-${i + 1}-hd.jpg`, oldTitle));
}

// ---------- First-run starter content (edit or delete it in the admin panel) ----------
if (db.prepare('SELECT COUNT(*) AS n FROM fabrics').get().n === 0) {
  const insert = db.prepare(
    'INSERT INTO fabrics (name, description, price, colors, sort) VALUES (?, ?, ?, ?, ?)'
  );
  site.starterFabrics.forEach((f, i) => insert.run(f.name, f.description, f.price, f.colors.join(','), i));
}

if (db.prepare('SELECT COUNT(*) AS n FROM looks').get().n === 0) {
  const insert = db.prepare(
    'INSERT INTO looks (title, category, description, colors, sort) VALUES (?, ?, ?, ?, ?)'
  );
  site.starterLooks.forEach((l, i) => insert.run(l.title, l.category, l.description, l.colors.join(','), i));
}

module.exports = db;
