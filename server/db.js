const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, 'bloodbank.sqlite');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let SQL = null;
let db = null;

function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, DB_PATH);
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function run(sql, params = [], { skipSave = false } = {}) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  const idRow = queryOne('SELECT last_insert_rowid() AS id, changes() AS changes');
  if (!skipSave) saveDb();
  return { lastInsertRowid: idRow.id, changes: idRow.changes };
}

function transaction(fn) {
  db.run('BEGIN TRANSACTION');
  try {
    const result = fn();
    db.run('COMMIT');
    saveDb();
    return result;
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

function ensureSettingsRow() {
  const existing = queryOne('SELECT id FROM clinic_settings WHERE id = 1');
  if (!existing) {
    run(
      `INSERT INTO clinic_settings (id, facility_name, coordinator_name, critical_threshold, low_threshold, cooldown_days, expiring_alert_days)
       VALUES (1, 'Blood Bank Operations', 'On-Duty Coordinator', 1, 3, 56, 7)`,
      [],
      { skipSave: true }
    );
  }
}

function getDbStats() {
  const versionRow = queryOne('SELECT sqlite_version() AS version');
  const counts = queryOne(`
    SELECT
      (SELECT COUNT(*) FROM donors) AS donors,
      (SELECT COUNT(*) FROM blood_inventory) AS inventory,
      (SELECT COUNT(*) FROM blood_requests) AS requests,
      (SELECT COUNT(*) FROM donation_records) AS donations,
      (SELECT COUNT(*) FROM activity_logs) AS logs
  `);
  let fileSizeBytes = 0;
  let lastModified = null;
  if (fs.existsSync(DB_PATH)) {
    const stat = fs.statSync(DB_PATH);
    fileSizeBytes = stat.size;
    lastModified = stat.mtime.toISOString();
  }
  const totalRecords =
    (counts.donors || 0) +
    (counts.inventory || 0) +
    (counts.requests || 0) +
    (counts.donations || 0) +
    (counts.logs || 0);

  return {
    connected: Boolean(db),
    engine: `SQLite ${versionRow ? versionRow.version : ''}`.trim(),
    fileName: path.basename(DB_PATH),
    fileSizeBytes,
    lastModified,
    counts,
    totalRecords,
  };
}

async function initDatabase() {
  if (db) return db;
  SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.run(schema);
  ensureSettingsRow();
  saveDb();
  return db;
}

module.exports = {
  initDatabase,
  queryAll,
  queryOne,
  run,
  transaction,
  saveDb,
  getDbStats,
  DB_PATH,
};
