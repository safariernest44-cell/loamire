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
