// "Start your piece" — the Atelier request form for Custom and Made-to-measure.
// Inspiration photos are stored privately in data/enquiry-uploads (only admins can view them).

const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const site = require('../data/site');

const router = express.Router();
const opts = site.atelier.request;
const SERVICES = ['Custom', 'Made-to-measure'];

const privateDir = require('../paths').enquiryUploads;

const upload = multer({
  storage: multer.diskStorage({
    destination: privateDir,
    filename: (req, file, cb) => {
      const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype];
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: opts.maxPhotos },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

const removeFiles = (files = []) => files.forEach((f) => fs.rm(f.path, { force: true }, () => {}));
const today = () => new Date().toISOString().slice(0, 10);

function fabricChoices() {
  const ours = db.prepare('SELECT name FROM fabrics WHERE in_stock = 1 ORDER BY sort, id').all().map((r) => r.name);
  return { ours, other: ['A custom colour (I’ll describe it)', 'I’ll bring my own fabric', 'Help me choose'] };
}

function render(res, extra = {}) {
  res.render('request', {
    title: 'Start your piece',
    opts,
    services: SERVICES,
    fabrics: fabricChoices(),
    today: today(),
    errors: [],
    form: { service: 'Custom', measure: 'fitting', unit: 'cm', m: {} },
    ...extra,
  });
}

router.get('/', (req, res) => {
  const service = SERVICES.includes(req.query.service) ? req.query.service : 'Custom';
  render(res, {
    sent: req.query.sent === '1',
    form: {
      service,
      look: (req.query.look || '').slice(0, 160),
      fabric: (req.query.fabric || '').slice(0, 120),
      measure: 'fitting',
      unit: 'cm',
      m: {},
    },
  });
});

router.post('/', (req, res) => {
  upload.array('photos', opts.maxPhotos)(req, res, (uploadErr) => {
    const files = req.files || [];
    const b = req.body || {};
    const pick = (v, list) => (list.includes(v) ? v : '');
    const fabrics = fabricChoices();

    const form = {
      service: pick(b.service, SERVICES),
      look: (b.look || '').trim().slice(0, 160),
      occasion: pick(b.occasion, opts.occasions),
      date: /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : '',
      garment: pick(b.garment, opts.garments),
      fabric: pick(b.fabric, [...fabrics.ours, ...fabrics.other]),
      budget: pick(b.budget, opts.budgets),
      measure: b.measure === 'now' ? 'now' : 'fitting',
      unit: b.unit === 'in' ? 'in' : 'cm',
      m: {},
      description: (b.description || '').trim().slice(0, 3000),
      name: (b.name || '').trim().slice(0, 120),
      phone: (b.phone || '').trim().slice(0, 40),
      email: (b.email || '').trim().slice(0, 160),
    };
    opts.measurements.forEach(({ key }) => {
      const v = (b[`m_${key}`] || '').trim();
      if (/^\d{1,3}(\.\d)?$/.test(v)) form.m[key] = v;
    });

    const errors = [];
    if (uploadErr) {
      errors.push(
        uploadErr.code === 'LIMIT_FILE_SIZE' ? 'Each photo must be under 8 MB.'
        : uploadErr.code === 'LIMIT_FILE_COUNT' || uploadErr.code === 'LIMIT_UNEXPECTED_FILE' ? `Please send up to ${opts.maxPhotos} photos.`
        : 'Your photos could not be uploaded. Please try again.'
      );
    }
    if (!form.service) errors.push('Please choose Custom or Made-to-measure.');
    if (!form.garment) errors.push('Please choose what you would like made.');
    if (!form.date) errors.push('Please tell us when you need it.');
    else if (form.date < today()) errors.push('The date you need it by is in the past.');
    if (!form.description) errors.push('Please describe your piece.');
    if (form.measure === 'now' && Object.keys(form.m).length === 0) errors.push('Please enter your measurements, or choose “Measure me at a fitting”.');
    if (!form.name) errors.push('Please enter your name.');
    if (!form.phone && !form.email) errors.push('Please give a phone number or an email so we can reply.');
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.push('That email address does not look right.');

    if (errors.length) {
      removeFiles(files); // customer re-selects photos after fixing the errors
      res.status(400);
      return render(res, { errors, form, sent: false });
    }

    const measurements =
      form.measure === 'fitting'
        ? 'Measure me at a fitting'
        : opts.measurements.filter(({ key }) => form.m[key]).map(({ key, label }) => `${label} ${form.m[key]} ${form.unit}`).join(', ');

    const lines = [
      `Service: ${form.service}`,
      form.service === 'Made-to-measure' && form.look ? `Look: ${form.look}` : null,
      `Garment: ${form.garment}`,
      `Occasion: ${form.occasion || 'Not given'}`,
      `Needed by: ${form.date}`,
      `Fabric: ${form.fabric || 'Not chosen'}`,
      `Budget: ${form.budget || 'Not given'}`,
      `Measurements: ${measurements}`,
      `Inspiration photos: ${files.length || 'none'}`,
      '',
      form.description,
    ].filter((l) => l !== null);

    db.prepare('INSERT INTO enquiries (name, phone, email, interest, message, attachments) VALUES (?, ?, ?, ?, ?, ?)')
      .run(form.name, form.phone, form.email, `${form.service} (Atelier)`, lines.join('\n'), JSON.stringify(files.map((f) => f.filename)));

    console.log(`New ${form.service} request from ${form.name} (${files.length} photos)`);
    res.redirect('/atelier/request?sent=1');
  });
});

module.exports = router;
