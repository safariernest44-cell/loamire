// Loamire website + admin panel (the routes and pages).
// Started by server.js, which first restores the database when Cloudinary storage is on.

const express = require('express');
const session = require('express-session');
const crypto = require('crypto');
const path = require('path');
const site = require('./data/site');
const db = require('./db');
const adminRoutes = require('./routes/admin');
const requestRoutes = require('./routes/request');
const colourName = require('./public/js/colour-names');
const paths = require('./paths');
const SqliteSessionStore = require('./session-store');
const cloud = require('./cloud');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.warn('SESSION_SECRET is not set — using a temporary one (admins are logged out on restart).');
}
if (!process.env.ADMIN_PASSWORD) {
  console.warn('ADMIN_PASSWORD is not set — the admin panel cannot be used until it is.');
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
if (isProd) app.set('trust proxy', 1); // hosts like Render sit behind an HTTPS proxy

// Basic security headers
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (isProd) res.set('Strict-Transport-Security', 'max-age=15552000');
  next();
});

app.use('/uploads', express.static(paths.uploads, { maxAge: '7d' }));
app.use('/uploads', express.static(path.join(paths.seed, 'uploads'), { maxAge: '7d' })); // starter photos, always available
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(
  session({
    store: new SqliteSessionStore(db),
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 8 * 60 * 60 * 1000 },
  })
);

// Values every page can use
app.use((req, res, next) => {
  res.locals.site = site;
  res.locals.currentPath = req.path;
  res.locals.isAdmin = !!req.session.isAdmin;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  res.locals.colorsOf = (str) => {
    const c = (str || '').split(',').filter(Boolean);
    return [c[0] || '#5b1820', c[1] || '#b5562c', c[2] || '#e3c9a8'];
  };
  res.locals.colourName = (hex) => {
    const p = site.customColour.palette.find((c) => c.hex === (hex || '').toLowerCase());
    return p ? p.name : colourName(hex);
  };
  res.locals.enquiryPhotoUrl = cloud.enquiryPhotoUrl;
  res.locals.waLink = (text) =>
    `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;
  next();
});

// ---------- Public pages ----------
app.get('/', (req, res) => {
  const fabrics = db.prepare('SELECT * FROM fabrics ORDER BY sort, id LIMIT 5').all();
  const looks = db.prepare('SELECT * FROM looks WHERE published = 1 ORDER BY sort, id LIMIT 5').all();
  res.render('index', { title: 'Home', fabrics, looks });
});

function renderTextiles(res, extra = {}) {
  const fabrics = db.prepare('SELECT * FROM fabrics ORDER BY sort, id').all();
  // Fabrics whose name matches an Atelier collection get a "See it styled" link
  const styled = new Set(
    db.prepare("SELECT DISTINCT collection FROM looks WHERE published = 1 AND collection <> ''").all().map((r) => r.collection)
  );
  const d = site.customColour.defaults;
  res.render('textiles', {
    title: 'Textiles',
    fabrics,
    styled,
    customSent: false,
    customErrors: [],
    customForm: { c1: d[0], c2: d[1], c3: d[2], use_accent: true, technique: '', yards: '' },
    ...extra,
  });
}

app.get('/textiles', (req, res) => renderTextiles(res, { customSent: req.query.requested === '1' }));

// ---------- "Choose your own colour" request ----------
app.post('/textiles/custom-colour', (req, res) => {
  const b = req.body;
  const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : '');
  const palette = site.customColour.palette;
  const label = (h) => {
    const p = palette.find((c) => c.hex === h);
    return p ? `${p.name} (${h})` : `${colourName(h)}, custom shade (${h})`;
  };
  const techniques = site.customColour.techniques.map((t) => t.name);

  const form = {
    c1: hex(b.c1), c2: hex(b.c2), c3: hex(b.c3),
    use_accent: !!b.use_accent,
    technique: techniques.includes(b.technique) ? b.technique : '',
    yards: (b.yards || '').trim().slice(0, 10),
    name: (b.name || '').trim().slice(0, 120),
    phone: (b.phone || '').trim().slice(0, 40),
    email: (b.email || '').trim().slice(0, 160),
    notes: (b.notes || '').trim().slice(0, 2000),
  };

  const errors = [];
  if (!form.c1 || !form.c2) errors.push('Please choose your colours.');
  if (!form.technique) errors.push('Please choose a dye style.');
  const yards = Number(form.yards);
  if (!Number.isFinite(yards) || yards < 1 || yards > 500) errors.push('Please enter how many yards you need (1–500).');
  if (!form.name) errors.push('Please enter your name.');
  if (!form.phone && !form.email) errors.push('Please give a phone number or an email so we can reply.');
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.push('That email address does not look right.');

  if (errors.length) {
    res.status(400);
    return renderTextiles(res, { customErrors: errors, customForm: form });
  }

  const lines = [
    `Main colour: ${label(form.c1)}`,
    `Second colour: ${label(form.c2)}`,
    form.use_accent && form.c3 ? `Accent colour: ${label(form.c3)}` : 'Accent colour: none',
    `Dye style: ${form.technique}`,
    `Quantity: ${yards} yard${yards === 1 ? '' : 's'}`,
  ];
  if (form.notes) lines.push('', `Notes: ${form.notes}`);

  db.prepare('INSERT INTO enquiries (name, phone, email, interest, message) VALUES (?, ?, ?, ?, ?)')
    .run(form.name, form.phone, form.email, 'Custom colour fabric', lines.join('\n'));
  console.log(`New custom colour request from ${form.name}`);
  res.redirect('/textiles?requested=1#custom-colour');
});

app.get('/atelier', (req, res) => {
  const looks = db.prepare('SELECT * FROM looks WHERE published = 1 ORDER BY sort, id').all();
  const collections = [...new Set(looks.map((l) => l.collection).filter(Boolean))];
  res.render('atelier', { title: 'Atelier', looks, collections });
});

app.use('/atelier/request', requestRoutes);

app.get('/contact', (req, res) => {
  const form = { interest: req.query.interest || '', message: '' };
  if (req.query.item) form.message = `Hello Loamire, I'm interested in: ${req.query.item}`;
  res.render('contact', { title: 'Contact', errors: [], sent: false, form });
});

app.post('/contact', (req, res) => {
  const form = {
    name: (req.body.name || '').trim().slice(0, 120),
    phone: (req.body.phone || '').trim().slice(0, 40),
    email: (req.body.email || '').trim().slice(0, 160),
    interest: (req.body.interest || '').trim().slice(0, 80),
    message: (req.body.message || '').trim().slice(0, 3000),
  };

  const errors = [];
  if (!form.name) errors.push('Please enter your name.');
  if (!form.phone && !form.email) errors.push('Please give a phone number or an email so we can reply.');
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.push('That email address does not look right.');
  if (!form.message) errors.push('Please tell us a little about what you need.');

  if (errors.length) {
    return res.status(400).render('contact', { title: 'Contact', errors, sent: false, form });
  }

  db.prepare('INSERT INTO enquiries (name, phone, email, interest, message) VALUES (?, ?, ?, ?, ?)')
    .run(form.name, form.phone, form.email, form.interest, form.message);

  console.log(`New enquiry from ${form.name} (${form.interest || 'general'})`);
  res.render('contact', { title: 'Contact', errors: [], sent: true, form: {} });
});

// ---------- Admin panel ----------
app.use('/admin', adminRoutes);

// ---------- 404 ----------
app.use((req, res) => res.status(404).render('404', { title: 'Page not found' }));

// ---------- Unexpected errors (e.g. a photo upload to Cloudinary failing) ----------
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).send('Sorry, something went wrong. Please go back and try again.');
});

module.exports = app;
