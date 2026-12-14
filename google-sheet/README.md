# Connect the app to a Google Sheet

Every review a technician saves is sent to your sheet automatically
(and waits on the phone if there is no internet, then sends later).

## A. Make the sheet (once)
1. Open **sheets.new** in your browser (signed in to the company Google account). Name it `Akkad chemical feedback`.
2. Menu **Extensions → Apps Script**.
3. Delete what is there, and paste everything from **`Code.gs`** (this folder).
4. On the line `const SECRET = 'CHANGE-THIS-PASSWORD';` type your own password between the quotes.
5. Click **Save** (disk icon). At the top choose the function **setup**, click **Run**, and allow the permissions Google asks for.
6. Click **Deploy → New deployment**. Type: **Web app**. *Execute as:* **Me**. *Who has access:* **Anyone**. Click **Deploy**.
7. Copy the **Web app URL** (it ends with `/exec`).

## B. Tell the app (Vercel)
1. Vercel → your project → **Settings → Environment Variables**.
2. Add `SHEET_URL` = the Web app URL you copied.
3. Add `SHEET_SECRET` = the same password you typed in step A4.
4. **Deployments → ⋯ → Redeploy**.

## What you get
- Tab **Feedback**: one row per review – date, technician, chemical, result, insects, amount, answers, photo link.
- Tab **Summary**: count of Working / Partly / Not working per chemical, and reviews per technician.
- Photos are saved in your Google Drive folder **Akkad review photos**; the sheet has the link.

If you change `Code.gs` later: **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
