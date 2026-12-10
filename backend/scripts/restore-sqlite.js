#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const source = path.resolve(process.argv[2] || '');
const target = path.resolve(process.env.SQLITE_FILE || '/data/atlantic_crm.db');
if (!process.argv[2] || !fs.existsSync(source) || !fs.statSync(source).isFile()) {
  console.error('Uso: node backend/scripts/restore-sqlite.js <respaldo.sqlite>');
  process.exit(2);
}
if (source === target) throw new Error('El origen y destino no pueden ser el mismo archivo.');
const check = new DatabaseSync(source, { readOnly: true });
try {
  const result = check.prepare('PRAGMA integrity_check').get();
  if (!result || result.integrity_check !== 'ok') throw new Error('El respaldo no superó integrity_check.');
  const tables = check.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").get().n;
  if (Number(tables) < 10) throw new Error('El respaldo no parece contener el esquema del CRM.');
} finally { check.close(); }
fs.mkdirSync(path.dirname(target), { recursive: true });
if (fs.existsSync(target)) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.copyFileSync(target, `${target}.before-restore-${stamp}.bak`);
}
const temp = `${target}.restore-${process.pid}.tmp`;
fs.copyFileSync(source, temp);
const restored = new DatabaseSync(temp);
try {
  const result = restored.prepare('PRAGMA integrity_check').get();
  if (!result || result.integrity_check !== 'ok') throw new Error('La copia temporal no superó integrity_check.');
  restored.exec('PRAGMA wal_checkpoint(TRUNCATE)');
} finally { restored.close(); }
for (const suffix of ['-wal', '-shm']) {
  try { fs.rmSync(target + suffix, { force: true }); } catch {}
}
fs.renameSync(temp, target);
console.log(`Base restaurada correctamente en ${target}`);
