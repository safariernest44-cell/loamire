// Where photos and the database backup are kept.
//
// - CLOUDINARY_URL not set (your computer, or Render with a disk): photos are saved on disk as before.
// - CLOUDINARY_URL set (free Render plan, whose files are wiped on every restart):
//     * product photos  -> Cloudinary (public)
//     * customer photos -> Cloudinary (private, only viewable through signed links in the admin panel)
//     * database        -> a private backup file on Cloudinary, restored when the site starts
//                          and re-uploaded a few seconds after anything changes.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const paths = require('./paths');

const cleanValue = (v) => (v || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');

// Easiest setup: cloud name + API key in render.yaml, and only the secret pasted into Render as
// CLOUDINARY_API_SECRET. When the secret is set, it takes priority over CLOUDINARY_URL.
if (cleanValue(process.env.CLOUDINARY_API_SECRET)) {
  const secret = cleanValue(process.env.CLOUDINARY_API_SECRET).replace(/^CLOUDINARY_API_SECRET=/i, '');
  process.env.CLOUDINARY_URL =
    `cloudinary://${cleanValue(process.env.CLOUDINARY_API_KEY)}:${secret}@${cleanValue(process.env.CLOUDINARY_CLOUD_NAME)}`;
}

// Clean up common copy-paste mistakes: "CLOUDINARY_URL=cloudinary://…", quotes, spaces, line breaks
if (process.env.CLOUDINARY_URL) {
  process.env.CLOUDINARY_URL = process.env.CLOUDINARY_URL.trim()
    .replace(/^CLOUDINARY_URL\s*=\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\s+/g, '');
}
const enabled = !!process.env.CLOUDINARY_URL;

if (enabled) {
  const ok = /^cloudinary:\/\/[^:@\s]+:[^@\s]+@[^\s/]+$/.test(process.env.CLOUDINARY_URL);
  const placeholder = /<.*>|your_api_secret|\*{3,}/i.test(process.env.CLOUDINARY_URL);
  if (!ok || placeholder) {
    // Describe what is wrong without ever printing the secret
    const u = process.env.CLOUDINARY_URL;
    const m = u.match(/^(.*?):\/\/([^:@]*)(?::([^@]*))?(?:@(.*))?$/) || [];
    const [, scheme = '', key = '', secret = '', cloud = ''] = m;
    const mask = (s) => (s.length > 7 ? `${s.slice(0, 4)}…${s.slice(-3)}` : s ? '(too short)' : '(missing)');
    console.error(
      'Cloudinary settings are not right. Expected  cloudinary://API_KEY:API_SECRET@CLOUD_NAME\n' +
      `  starts with "cloudinary://": ${scheme === 'cloudinary' ? 'yes' : 'NO'}\n` +
      `  API key:    ${key ? mask(key) : '(missing)'}${key && !/^\d+$/.test(key) ? '  <- should be only digits' : ''}\n` +
      `  API secret: ${secret ? `${secret.length} characters` : '(missing)'}${placeholder ? '  <- still a placeholder like <your_api_secret>' : ''}\n` +
      `  cloud name: ${cloud || '(missing)'}\n` +
      'Easiest fix: in Render → your service → Environment, set CLOUDINARY_API_SECRET to just the secret, then redeploy.'
    );
    process.exit(1);
  }
}
const cloudinary = enabled ? require('cloudinary').v2 : null;
if (enabled) cloudinary.config({ secure: true }); // reads CLOUDINARY_URL

const FOLDER = 'loamire';
const DB_ID = `${FOLDER}/backup/loamire.db`;
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const newName = (file) => `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] || '.jpg'}`;

function uploadBuffer(buffer, options) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(options, (err, result) => (err ? reject(err) : resolve(result))).end(buffer);
  });
}

// ---------- Product photos (fabrics, looks) ----------
async function saveProductPhoto(file) {
  if (!enabled) {
    const name = newName(file);
    fs.writeFileSync(path.join(paths.uploads, name), file.buffer);
    return `/uploads/${name}`;
  }
  const r = await uploadBuffer(file.buffer, { folder: `${FOLDER}/products`, resource_type: 'image' });
  return r.secure_url;
}

function deleteProductPhoto(url) {
  if (!url) return;
  if (url.startsWith('/uploads/')) {
    fs.rm(path.join(paths.uploads, path.basename(url)), { force: true }, () => {});
  } else if (enabled && url.includes('res.cloudinary.com')) {
    const m = url.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
    if (m) cloudinary.uploader.destroy(m[1]).catch((e) => console.error('Could not delete photo:', e.message));
  }
}

// ---------- Customer inspiration photos (private) ----------
async function saveEnquiryPhoto(file) {
  if (!enabled) {
    const name = newName(file);
    fs.writeFileSync(path.join(paths.enquiryUploads, name), file.buffer);
    return name;
  }
  const r = await uploadBuffer(file.buffer, { folder: `${FOLDER}/enquiries`, resource_type: 'image', type: 'authenticated' });
  return `cld:${r.public_id}.${r.format}`;
}

function enquiryPhotoUrl(ref) {
  if (ref.startsWith('cld:')) {
    if (!enabled) return '';
    const full = ref.slice(4);
    const dot = full.lastIndexOf('.');
    return cloudinary.url(full.slice(0, dot), { type: 'authenticated', sign_url: true, format: full.slice(dot + 1) });
  }
  return `/admin/enquiry-files/${encodeURIComponent(ref)}`;
}

function deleteEnquiryPhoto(ref) {
  if (ref.startsWith('cld:')) {
    if (!enabled) return;
    const full = ref.slice(4);
    cloudinary.uploader.destroy(full.slice(0, full.lastIndexOf('.')), { type: 'authenticated' })
      .catch((e) => console.error('Could not delete customer photo:', e.message));
  } else {
    fs.rm(path.join(paths.enquiryUploads, path.basename(ref)), { force: true }, () => {});
  }
}

// ---------- Database backup ----------
async function restoreDatabase() {
  if (enabled && !fs.existsSync(paths.db)) {
    try {
      // Does a backup exist? (404 = not yet; any other error, e.g. a wrong key, stops the start-up,
      // because starting empty would later overwrite the real backup.)
      let exists = true;
      try {
        await cloudinary.api.resource(DB_ID, { resource_type: 'raw', type: 'private' });
      } catch (e) {
        const code = e?.error?.http_code || e?.http_code;
        if (code === 404) exists = false;
        else throw new Error(`Cloudinary could not be reached or the key is wrong (${code || e?.error?.message || e.message})`);
      }
      if (exists) {
        const url = cloudinary.utils.private_download_url(DB_ID, '', { resource_type: 'raw', type: 'private' });
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Cloudinary answered ${res.status} when downloading the backup`);
        fs.writeFileSync(paths.db, Buffer.from(await res.arrayBuffer()));
        console.log('Restored the database from the Cloudinary backup.');
      } else {
        console.log('No Cloudinary backup yet — starting from the seed data.');
      }
    } catch (err) {
      console.error('Could not restore the database backup:', err.message);
      throw err;
    }
  }
  // Very first start anywhere: begin with the current fabrics, looks and photos
  const seedDb = path.join(paths.seed, 'loamire.db');
  if (!fs.existsSync(paths.db) && fs.existsSync(seedDb)) {
    fs.copyFileSync(seedDb, paths.db);
    console.log('Started from the seed database.');
  }
}

let db = null;
let lastChanges = -1;
let uploading = null;
let lastDaily = '';

function changesSoFar() {
  return db.prepare('SELECT total_changes() AS n').get().n;
}

async function backupNow(reason = 'change') {
  if (!enabled || !db) return;
  if (uploading) await uploading;
  const now = changesSoFar();
  const today = new Date().toISOString().slice(0, 10);
  if (now === lastChanges && lastDaily === today && reason !== 'force') return;

  uploading = (async () => {
    const tmp = path.join(paths.dataDir, `backup-${Date.now()}.db`);
    try {
      db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
      await cloudinary.uploader.upload(tmp, { resource_type: 'raw', type: 'private', public_id: DB_ID, overwrite: true, invalidate: true });
      if (lastDaily !== today) {
        // One extra copy per day, so an older version can be recovered if ever needed
        await cloudinary.uploader.upload(tmp, { resource_type: 'raw', type: 'private', public_id: `${FOLDER}/backup/daily/${today}.db`, overwrite: true });
        lastDaily = today;
      }
      lastChanges = now;
    } catch (err) {
      console.error('Database backup to Cloudinary failed (will retry):', err.message);
    } finally {
      fs.rm(tmp, { force: true }, () => {});
      uploading = null;
    }
  })();
  return uploading;
}

function startBackups(database) {
  if (!enabled) return;
  db = database;
  // Make sure a backup exists right away (first start from seed), then watch for changes
  backupNow('force');
  setInterval(() => backupNow(), 5000).unref();

  let stopping = false;
  const stop = async (signal) => {
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received — saving a final backup…`);
    await backupNow('force');
    process.exit(0);
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
  console.log('Cloudinary storage is on: photos and database backups go to Cloudinary.');
}

module.exports = {
  enabled,
  saveProductPhoto,
  deleteProductPhoto,
  saveEnquiryPhoto,
  enquiryPhotoUrl,
  deleteEnquiryPhoto,
  restoreDatabase,
  startBackups,
  backupNow,
};
