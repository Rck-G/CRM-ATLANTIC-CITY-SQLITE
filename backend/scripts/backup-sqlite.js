'use strict';
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function createBackup() {
  const projectRoot = path.resolve(__dirname, '../..');
  const configuredDb = process.env.SQLITE_FILE || './database/atlantic_crm.db';
  const source = path.isAbsolute(configuredDb) ? configuredDb : path.resolve(projectRoot, configuredDb);
  if (!fs.existsSync(source)) throw new Error(`No existe la base SQLite: ${source}`);
  const backupDir = path.resolve(process.env.BACKUP_DIR || path.join(path.dirname(source), 'backups'));
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(backupDir, `atlantic-crm-${stamp}.sqlite`);
  const db = new DatabaseSync(source);
  try {
    db.exec('PRAGMA busy_timeout=15000');
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  } finally { db.close(); }

  const verify = new DatabaseSync(file, { readOnly: true });
  try {
    const check = verify.prepare('PRAGMA integrity_check').get();
    if (!check || check.integrity_check !== 'ok') throw new Error('El respaldo no superó integrity_check');
  } catch (error) {
    try { fs.rmSync(file, { force: true }); } catch {}
    throw error;
  } finally { verify.close(); }

  const configuredRetention = Number(process.env.BACKUP_RETENTION_DAYS || 30);
  const retentionDays = Number.isFinite(configuredRetention) ? Math.max(1, configuredRetention) : 30;
  const cutoff = Date.now() - retentionDays * 86400000;
  for (const name of fs.readdirSync(backupDir)) {
    if (!/^atlantic-crm-.*\.sqlite$/.test(name)) continue;
    const candidate = path.join(backupDir, name);
    try { if (fs.statSync(candidate).mtimeMs < cutoff) fs.rmSync(candidate, { force: true }); } catch {}
  }
  return { file, backupDir };
}

if (require.main === module) {
  try { const result = createBackup(); console.log(`Respaldo creado y verificado: ${result.file}`); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { createBackup };
