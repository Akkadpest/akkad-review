# Akkad Field Review

A phone app (PWA) for Akkad Pest Control technicians to check on site
**whether each chemical is working**, with a few tap questions. Built with Next.js.

## Pages
| Page | What it does |
|---|---|
| Sign in | Technician opens the personal login link the admin sent them (by WhatsApp) |
| Home | My numbers, big “Review chemicals” button, recent reviews |
| Review | Tap one chemical → 5 tap questions → photo after a bad answer → My feedback → back to pick the next chemical |
| My reviews | Search and filter my reviews (working / partly / not working / with photo) |
| Review detail | All answers and the photo, send to office, delete |
| Chemicals | Product list with photos, actives and results |
| Team | Akkad technicians |
| Me | My stats, send my reviews to the office (Excel), backup / restore, sign out |
| Admin | PIN protected: chemicals (photo, amount unit, insects shown), team and login links, reports with latest feedback and photos, change PIN |

## The review questions (per chemical)
1. Which insects? (more than one allowed; “Other” stands alone)
2. How much did you use? (ml, g, spots or traps – the admin sets this per chemical)
3. Spray: right after, what did the insects do? (came out and died / still moving / nothing happened). Gel and bait: did the insects eat it? (came and ate it / came but did not eat / did not come to it)
4. Infestation now (none / less / same / more)
5. After using the chemical, one from each pair: strong smell or less smell / stain or no stain / skin-eye irritation or no irritation

The app decides the result: **Working**, **Partly** or **Not working**.
A photo is required after a bad answer (nothing happened, same or more insects, or any problem). After a good review the photo is optional.

## Google Sheet (office database)
Every saved review is sent to a Google Sheet automatically. Setup steps: [`google-sheet/README.md`](google-sheet/README.md).
Needs one Vercel environment variable: `SHEETS_URL` (the same way the pestcontrol.ae website saves to its sheet). `SHEET_SECRET` is optional.

## Technician login
One address for everyone: the technician writes their name and the technician password. It is `123` until you set `TECH_PASSWORD` in Vercel. Personal login links from Admin → Team still work.

## Schedule
Admin → Schedule: pick the date and paste the day page copied from the booking system. Only job number, time and area are kept (in the `Schedule` tab of the Google Sheet). Each technician sees their own jobs on the home screen and taps a job to review the chemical used; time, area and job number are filled in from the schedule.

## Admin PIN
Set `ADMIN_PIN` (4 numbers) in Vercel for one admin PIN on every phone. Until it is set, each device has its own PIN (starts as 1234).

## Where data is stored
- Each technician's reviews are saved **on their phone** (IndexedDB), separate per technician.
- Technicians send reviews with **Send to office** (WhatsApp, with photos) or **Me → Send my reviews (Excel)**.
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
