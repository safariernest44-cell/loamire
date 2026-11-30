// Admin panel: login, fabrics, Atelier looks, enquiries.

const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const site = require('../data/site');

const router = express.Router();
const paths = require('../paths');
const cloud = require('../cloud');
const privateDir = paths.enquiryUploads;

// ---------- Photo uploads (to disk, or to Cloudinary on the free hosting plan) ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

// Receives the photo and saves it; req.photoUrl is then its address.
// A too-large file or a failed upload shows a message instead of crashing.
const photo = (req, res, next) =>
  upload.single('image')(req, res, async (err) => {
    const back = () => res.redirect(req.originalUrl.replace(/\/delete$/, ''));
    if (err) {
      req.session.flash = { type: 'error', text: err.code === 'LIMIT_FILE_SIZE' ? 'Photo is too large (max 8 MB).' : 'Photo upload failed.' };
      return back();
    }
    if (req.file) {
      try {
        req.photoUrl = await cloud.saveProductPhoto(req.file);
      } catch (e) {
        console.error('Photo upload failed:', e.message);
        req.session.flash = { type: 'error', text: 'The photo could not be saved. Please try again.' };
        return back();
      }
    }
    next();
  });

const removeUpload = (p) => cloud.deleteProductPhoto(p);

const flash = (req, text, type = 'ok') => { req.session.flash = { type, text }; };
const colorsFromBody = (b) => [b.c1, b.c2, b.c3].filter((c) => /^#[0-9a-f]{6}$/i.test(c || '')).join(',');

// ---------- Login ----------
function passwordMatches(input) {
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected) return false;
  const a = crypto.createHash('sha256').update(String(input)).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

const failedLogins = new Map(); // ip -> { count, until }

router.get('/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.render('admin/login', { title: 'Admin login', error: null, noPassword: !process.env.ADMIN_PASSWORD });
});

router.post('/login', (req, res) => {
  const ip = req.ip;
  const rec = failedLogins.get(ip) || { count: 0, until: 0 };
  if (rec.until > Date.now()) {
    return res.status(429).render('admin/login', { title: 'Admin login', error: 'Too many attempts. Try again in a few minutes.', noPassword: false });
  }
  if (passwordMatches(req.body.password || '')) {
    failedLogins.delete(ip);
    return req.session.regenerate(() => {
      req.session.isAdmin = true;
      res.redirect('/admin');
    });
  }
  rec.count += 1;
  if (rec.count >= 5) { rec.until = Date.now() + 10 * 60 * 1000; rec.count = 0; }
  failedLogins.set(ip, rec);
  res.status(401).render('admin/login', { title: 'Admin login', error: 'Wrong password.', noPassword: !process.env.ADMIN_PASSWORD });
});

router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

// Everything below needs a logged-in admin
router.use((req, res, next) => (req.session.isAdmin ? next() : res.redirect('/admin/login')));

// ---------- Dashboard ----------
router.get('/', (req, res) => {
  const count = (sql) => db.prepare(sql).get().n;
  res.render('admin/dashboard', {
    title: 'Dashboard',
    stats: {
      fabrics: count('SELECT COUNT(*) AS n FROM fabrics'),
      looks: count('SELECT COUNT(*) AS n FROM looks'),
      unread: count('SELECT COUNT(*) AS n FROM enquiries WHERE is_read = 0'),
      enquiries: count('SELECT COUNT(*) AS n FROM enquiries'),
    },
    recent: db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 5').all(),
  });
});

// ---------- Fabrics ----------
router.get('/fabrics', (req, res) => {
  res.render('admin/fabrics', { title: 'Fabrics', fabrics: db.prepare('SELECT * FROM fabrics ORDER BY sort, id').all() });
});

router.get('/fabrics/new', (req, res) => {
  res.render('admin/fabric-form', { title: 'New fabric', item: { name: '', description: '', price: '', colors: '', image: '', in_stock: 1, sort: 0 } });
});

router.post('/fabrics/new', photo, (req, res) => {
  const b = req.body;
  if (!b.name?.trim()) { removeUpload(req.photoUrl); flash(req, 'Name is required.', 'error'); return res.redirect('/admin/fabrics/new'); }
  db.prepare('INSERT INTO fabrics (name, description, price, colors, image, in_stock, sort) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(b.name.trim(), b.description || '', b.price || '', colorsFromBody(b), req.photoUrl || '', b.in_stock ? 1 : 0, Number(b.sort) || 0);
  flash(req, `Added “${b.name.trim()}”.`);
  res.redirect('/admin/fabrics');
});

router.get('/fabrics/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM fabrics WHERE id = ?').get(req.params.id);
  if (!item) return res.redirect('/admin/fabrics');
  res.render('admin/fabric-form', { title: `Edit ${item.name}`, item });
});

router.post('/fabrics/:id', photo, (req, res) => {
  const item = db.prepare('SELECT * FROM fabrics WHERE id = ?').get(req.params.id);
  if (!item) return res.redirect('/admin/fabrics');
  const b = req.body;
  if (!b.name?.trim()) { removeUpload(req.photoUrl); flash(req, 'Name is required.', 'error'); return res.redirect(`/admin/fabrics/${item.id}`); }
  let image = item.image;
  if (req.file || b.remove_image) { removeUpload(item.image); image = req.photoUrl || ''; }
  db.prepare('UPDATE fabrics SET name=?, description=?, price=?, colors=?, image=?, in_stock=?, sort=? WHERE id=?')
    .run(b.name.trim(), b.description || '', b.price || '', colorsFromBody(b), image, b.in_stock ? 1 : 0, Number(b.sort) || 0, item.id);
  flash(req, `Saved “${b.name.trim()}”.`);
  res.redirect('/admin/fabrics');
});

router.post('/fabrics/:id/delete', (req, res) => {
  const item = db.prepare('SELECT * FROM fabrics WHERE id = ?').get(req.params.id);
  if (item) {
    removeUpload(item.image);
    db.prepare('DELETE FROM fabrics WHERE id = ?').run(item.id);
    flash(req, `Deleted “${item.name}”.`);
  }
  res.redirect('/admin/fabrics');
});

// ---------- Atelier looks ----------
const categories = site.atelier.services.map((s) => s.key);

router.get('/looks', (req, res) => {
  res.render('admin/looks', { title: 'Atelier looks', looks: db.prepare('SELECT * FROM looks ORDER BY sort, id DESC').all() });
});

const existingCollections = () =>
  db.prepare("SELECT DISTINCT collection FROM looks WHERE collection <> '' ORDER BY collection").all().map((r) => r.collection);

router.get('/looks/new', (req, res) => {
  res.render('admin/look-form', { title: 'New look', categories, collections: existingCollections(), item: { title: '', collection: '', category: categories[0], description: '', price: '', colors: '', image: '', published: 1, sort: 0 } });
});

router.post('/looks/new', photo, (req, res) => {
  const b = req.body;
  if (!b.title?.trim()) { removeUpload(req.photoUrl); flash(req, 'Title is required.', 'error'); return res.redirect('/admin/looks/new'); }
  db.prepare('INSERT INTO looks (title, collection, category, description, price, colors, image, published, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(b.title.trim(), (b.collection || '').trim(), categories.includes(b.category) ? b.category : categories[0], b.description || '', b.price || '', colorsFromBody(b), req.photoUrl || '', b.published ? 1 : 0, Number(b.sort) || 0);
  flash(req, `Added “${b.title.trim()}”.`);
  res.redirect('/admin/looks');
});

router.get('/looks/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM looks WHERE id = ?').get(req.params.id);
  if (!item) return res.redirect('/admin/looks');
  res.render('admin/look-form', { title: `Edit ${item.title}`, categories, collections: existingCollections(), item });
});

router.post('/looks/:id', photo, (req, res) => {
  const item = db.prepare('SELECT * FROM looks WHERE id = ?').get(req.params.id);
  if (!item) return res.redirect('/admin/looks');
  const b = req.body;
  if (!b.title?.trim()) { removeUpload(req.photoUrl); flash(req, 'Title is required.', 'error'); return res.redirect(`/admin/looks/${item.id}`); }
  let image = item.image;
  if (req.file || b.remove_image) { removeUpload(item.image); image = req.photoUrl || ''; }
  db.prepare('UPDATE looks SET title=?, collection=?, category=?, description=?, price=?, colors=?, image=?, published=?, sort=? WHERE id=?')
    .run(b.title.trim(), (b.collection || '').trim(), categories.includes(b.category) ? b.category : categories[0], b.description || '', b.price || '', colorsFromBody(b), image, b.published ? 1 : 0, Number(b.sort) || 0, item.id);
  flash(req, `Saved “${b.title.trim()}”.`);
  res.redirect('/admin/looks');
});

router.post('/looks/:id/delete', (req, res) => {
  const item = db.prepare('SELECT * FROM looks WHERE id = ?').get(req.params.id);
  if (item) {
    removeUpload(item.image);
    db.prepare('DELETE FROM looks WHERE id = ?').run(item.id);
    flash(req, `Deleted “${item.title}”.`);
  }
  res.redirect('/admin/looks');
});

// ---------- Enquiries ----------
router.get('/enquiries', (req, res) => {
  res.render('admin/enquiries', { title: 'Enquiries', enquiries: db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all() });
});

router.post('/enquiries/:id/toggle', (req, res) => {
  db.prepare('UPDATE enquiries SET is_read = 1 - is_read WHERE id = ?').run(req.params.id);
  res.redirect('/admin/enquiries');
});

const attachmentsOf = (e) => { try { return JSON.parse(e.attachments || '[]'); } catch { return []; } };

// Private inspiration photos sent with Atelier requests (admins only)
router.get('/enquiry-files/:file', (req, res) => {
  const name = path.basename(req.params.file);
  if (!/^[\w-]+\.(jpg|png|webp)$/.test(name)) return res.sendStatus(404);
  res.sendFile(path.join(privateDir, name), (err) => err && !res.headersSent && res.sendStatus(404));
});

router.post('/enquiries/:id/delete', (req, res) => {
  const e = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id);
  if (e) attachmentsOf(e).forEach((f) => cloud.deleteEnquiryPhoto(f));
  db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id);
  flash(req, 'Enquiry deleted.');
  res.redirect('/admin/enquiries');
});

module.exports = router;
