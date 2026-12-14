# Akkad Field Review

A phone app (PWA) for Akkad Pest Control technicians to check on site
**whether each chemical is working**. Built with Next.js.

## Pages
| Page | What it does |
|---|---|
| Sign in | Technician opens the personal login link the admin sent them (by WhatsApp) |
| Home | My numbers, big “New chemical check” button, recent checks |
| New check | 3 steps: visit and problem → is the chemical working → notes and photo |
| My checks | Search and filter my checks (working / partly / not working / follow-up) |
| Check detail | Full record, share by WhatsApp, call, edit, delete, mark follow-up done |
| Chemicals | Product list with actives, dose and field results |
| Team | Akkad technicians |
| Me | My stats, send my checks to the office (Excel), backup / restore, sign out |
| Admin | PIN protected: add / edit chemicals and technicians, send login links, reports, change PIN |

## What a check records
Customer, mobile, location, property, pest problem, chemical, method, dose,
days since treatment, pest activity before and now, result (working / partly /
not working), how fast it worked, dead pests found, use again, notes,
follow-up and photo.

## Where data is stored
- Each technician's checks are saved **on their phone** (IndexedDB), separate per technician.
- Technicians send their checks to the office from **Me → Send my checks (Excel)**.
- The chemicals and team lists for **every phone** come from
  `data/chemicals.json` and `data/team.json`. The admin can edit them in the app
  (on that device), then use **Admin → Settings → Copy list** and paste into
  these files on GitHub. Vercel redeploys and every phone gets the update.
- First admin PIN: **1234** — change it in Admin → Settings.

## Login links
Admin → Team → **Send** shares a technician's personal link (WhatsApp); **Copy** copies it.
Open the technician and tap **New link** to regenerate it; the old link stops working
once `data/team.json` is updated on GitHub.
The link carries the technician's name, so it works straight away, even for
someone added today. Opening it once signs the phone in; the app remembers it.
Marking a technician **Not active** (and updating `data/team.json`) signs them out.

## Deploy on Vercel
1. In Vercel: **Add New → Project → import this GitHub repo**.
2. Leave **Root Directory** as it is (the app is at the top level).
3. Framework: Next.js (detected). Click **Deploy**.
4. Open the link on the phone → **Install** (Android) or **Share → Add to Home Screen** (iPhone).

## Run on your computer
```bash

npm install
npm run dev
```
