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

## Put it online (Render)

1. Create free accounts at **github.com** and **render.com**.
2. Upload this folder to a new **private** GitHub repository.
3. In Render: **New → Blueprint** → pick the repository. Render reads `render.yaml` and creates:
   - the website (Starter plan, always on)
   - a 1 GB disk at `/var/data` for the database and photos
4. When asked, type a strong **ADMIN_PASSWORD**. `SESSION_SECRET` is generated for you.
5. After a few minutes the site is live at `https://loamire.onrender.com` (or similar).
6. Optional: **Settings → Custom Domains** to add `loamire.com`, then copy the DNS records Render shows into your domain registrar.

On the first start the disk is filled from `seed/`. After that, everything added in the admin panel lives on the disk and survives updates.

**Before uploading**, refresh the seed if you changed fabrics or looks on your computer:

```powershell
npm run seed
```

## Updating the live site

Push new code to GitHub; Render redeploys automatically. The disk (enquiries, photos, admin changes) is kept.
Note: once live, manage fabrics and looks in the **live** admin panel. Running `npm run seed` again does not overwrite a live site that already has data.

## Back up

- On your computer: copy `data/loamire.db`, `public/uploads/` and `data/enquiry-uploads/`.
- On Render: enable disk snapshots, or download `/var/data` from the Shell tab.
