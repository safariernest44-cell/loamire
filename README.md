# Loamire — Textiles & Atelier website

Node.js + Express + EJS, with a SQLite database (built into Node 22.13+) and an admin panel.

## Run it on your computer (PowerShell)

```powershell
npm install        # first time only
npm run dev        # auto-restarts when you save a file  (or: npm start)
```

- Website: http://localhost:3000
- Admin panel: http://localhost:3000/admin  (password = `ADMIN_PASSWORD` in `.env`)

## What's where

| File / folder | What it does |
|---|---|
| `data/site.js` | Brand text, phone, socials, services, colour palette, form options. **Edit contact details here.** |
| `server.js` | Public pages, contact form, custom colour requests |
| `routes/request.js` | Atelier "Start your piece" form (with private photo uploads) |
| `routes/admin.js` | Admin login, fabrics, looks, enquiries |
| `db.js` / `paths.js` | Database and where data + photos are stored |
| `views/` | Page templates (EJS = HTML with `<%= %>` placeholders) |
| `public/css/style.css` | All the styling (brand colours at the top) |
| `seed/` | Starter fabrics, looks and photos for the live site's first start |
| `render.yaml` | Hosting settings for Render |

## Admin panel

- **Fabrics**: colourways with photo, price, in stock / sold out
- **Atelier looks**: lookbook pieces grouped by collection, show or hide
- **Enquiries**: contact form, custom colour requests and Atelier requests (with photos), plus WhatsApp / call / email buttons

## Put it online for free (Render + Cloudinary)

Render's free plan wipes the server's files on every restart, so the site keeps its data on
**Cloudinary** (free) instead: photos are stored there, and a **private backup of the database**
is restored when the site starts and re-uploaded a few seconds after anything changes.

1. Create a free **Cloudinary** account (cloudinary.com). On the dashboard, copy the
   **API environment variable** — it looks like `cloudinary://123456…:abc…@your-cloud-name`. Keep it secret.
2. In **Render**: **New → Blueprint** → pick the `loamire` repository. Render reads `render.yaml` (free plan).
3. When asked, fill in:
   - **ADMIN_PASSWORD** — a new, strong password for the live admin panel
   - **CLOUDINARY_URL** — the value from step 1
4. After a few minutes the site is live at `https://loamire.onrender.com` (or similar).
   The logs should say *"Cloudinary storage is on"*.

Good to know about the free plan:
- The site **sleeps after 15 minutes without visitors**; the next visit takes about 30–60 seconds.
- If the Cloudinary key is wrong, the site **refuses to start** (so it can never start empty and overwrite your backup). Fix the key in Render → Environment.
- A dated copy of the database is also kept each day in Cloudinary (`loamire/backup/daily/`).

On the very first start the site begins from `seed/` (current fabrics, looks and photos).
Refresh the seed before the first upload if you changed fabrics or looks on your computer:

```powershell
npm run seed
```

### Upgrading later (paid, always on)

In `render.yaml` set `plan: starter`, remove `CLOUDINARY_URL`, add `DATA_DIR=/var/data` and a 1 GB disk
mounted at `/var/data`. (Photos already on Cloudinary keep working.)

## Updating the live site

Push new code to GitHub; Render redeploys automatically and the data is kept (on Cloudinary or the disk).
Once live, manage fabrics and looks in the **live** admin panel.

## Back up

- On your computer: copy `data/loamire.db`, `public/uploads/` and `data/enquiry-uploads/`.
- Free plan: the database backups are in your Cloudinary Media Library under `loamire/backup/`.
