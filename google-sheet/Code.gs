// Akkad Field Review → Google Sheet
// 1. Optional: type a password between the quotes and put the SAME password in Vercel as SHEET_SECRET.
//    Leave it empty to work like the pestcontrol.ae website sheet (address only).
const SECRET = '';

const HEAD = ['Received', 'Date', 'Technician', 'Chemical', 'Result', 'Insects', 'Amount', 'Unit',
  'Right after', 'Infestation now', 'Problems', 'Photo', 'Review ID', 'Time', 'Area', 'Smell', 'Stain', 'Irritation'];
const ID_COL = 13; // Review ID stays in column M; newer columns are added after it

function feedbackSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('Feedback') || ss.insertSheet('Feedback', 0);
  // older sheets get the new column titles added
  if (sh.getLastRow() > 0 && sh.getRange(1, HEAD.length).getValue() !== HEAD[HEAD.length - 1]) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#1d2759').setFontColor('#ffffff');
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#1d2759').setFontColor('#ffffff');
    sh.setColumnWidths(1, HEAD.length, 130);
    // colour the Result column
    const range = sh.getRange('E2:E');
    const rule = (text, bg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(bg).setRanges([range]).build();
    sh.setConditionalFormatRules([rule('Working', '#c8efd4'), rule('Partly', '#fde9b8'), rule('Not working', '#f8c9c5')]);
  }
  return sh;
}

// 2. Run this once (Run ▶ with "setup" selected). It makes the Feedback and Summary tabs.
function setup() {
  feedbackSheet_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Summary')) {
    const s = ss.insertSheet('Summary');
    s.getRange('A1').setFormula('=QUERY(Feedback!A:M,"select D, count(M) where D is not null group by D pivot E label D \'Chemical\'",1)');
    s.getRange('G1').setFormula('=QUERY(Feedback!A:M,"select C, count(M) where C is not null group by C label C \'Technician\', count(M) \'Reviews\'",1)');
    s.setFrozenRows(1);
  }
}

function photoFolder_() {
  const it = DriveApp.getFoldersByName('Akkad review photos');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Akkad review photos');
}

// The admin Reports page reads the latest reviews from here
function listRows_() {
  const sh = feedbackSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const n = Math.min(last - 1, 1000);
  const tz = Session.getScriptTimeZone();
  return sh.getRange(last - n + 1, 1, n, HEAD.length).getValues().map(function (v) {
    const d = v[1] instanceof Date ? Utilities.formatDate(v[1], tz, 'yyyy-MM-dd') : String(v[1]);
    return { received: v[0] instanceof Date ? v[0].getTime() : 0, date: d, technician: String(v[2]), chemical: String(v[3]),
      result: String(v[4]), insects: String(v[5]), amount: String(v[6]), unit: String(v[7]), after: String(v[8]),
      now: String(v[9]), problems: String(v[10]), photo: String(v[11]), id: String(v[12]),
      time: v[13] instanceof Date ? Utilities.formatDate(v[13], tz, 'HH:mm') : String(v[13]), area: String(v[14]) };
  });
}

// The admin page shows a review photo (only files inside the photo folder)
function photo_(id) {
  const file = DriveApp.getFileById(String(id));
  const folderId = photoFolder_().getId();
  const parents = file.getParents();
  let inside = false;
  while (parents.hasNext()) if (parents.next().getId() === folderId) inside = true;
  if (!inside) return { ok: false, error: 'not_a_review_photo' };
  return { ok: true, data: Utilities.base64Encode(file.getBlob().getBytes()) };
}

// The app sends reviews here
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (SECRET && data.secret !== SECRET) return out({ ok: false, error: 'wrong_password' });
    if (data.action === 'list') return out({ ok: true, rows: listRows_() });
    if (data.action === 'photo') return out(photo_(data.id));
    lock.waitLock(20000);
    const sh = feedbackSheet_();
    const last = sh.getLastRow();
    const have = last > 1 ? sh.getRange(2, ID_COL, last - 1, 1).getValues().map(r => String(r[0])) : [];
    const saved = [];
    (data.reviews || []).forEach(r => {
      if (!r.id) return;
      if (have.indexOf(String(r.id)) < 0) {
        let photo = '';
        if (r.photo && r.photo.indexOf('data:image/') === 0) {
          const b64 = r.photo.split(',')[1];
          const name = [r.date, r.technician, r.chemical].join(' - ') + '.jpg';
          photo = photoFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name)).getUrl();
        }
        sh.appendRow([new Date(), r.date, r.technician, r.chemical, r.result, r.insects, r.amount, r.unit,
          r.after, r.now, r.problems, photo, r.id, r.time || '', r.area || '', r.smell || '', r.stain || '', r.irritation || '']);
      }
      saved.push(r.id);
    });
    return out({ ok: true, saved: saved });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function doGet() {
  return ContentService.createTextOutput('Akkad feedback sheet is connected.');
}
