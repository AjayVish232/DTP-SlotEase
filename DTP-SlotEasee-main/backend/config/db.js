const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DB_PATH = path.join(__dirname, '..', 'dtp_slotease.db');

let db = null;

// Convert PostgreSQL-style $1, $2 params to SQLite ? params
function convertParams(sql, params) {
  if (!params || params.length === 0) return { sql, params: [] };
  let convertedSql = sql;
  // Replace $N with ? (process in reverse order to avoid $1 replacing $10)
  for (let i = params.length; i >= 1; i--) {
    convertedSql = convertedSql.replace(new RegExp('\\$' + i, 'g'), '?');
  }
  return { sql: convertedSql, params };
}

// Wrapper that mimics pg Pool's query interface
const pool = {
  async query(sql, params = []) {
    if (!db) await initDB();
    
    const { sql: convertedSql, params: convertedParams } = convertParams(sql, params);
    const cleanSql = convertedSql.trim();
    
    try {
      if (cleanSql.toUpperCase().startsWith('SELECT') || cleanSql.toUpperCase().startsWith('WITH')) {
        const stmt = db.prepare(cleanSql);
        if (convertedParams.length > 0) stmt.bind(convertedParams);
        
        const rows = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        stmt.free();
        return { rows };
      } else if (cleanSql.toUpperCase().includes('RETURNING')) {
        // Handle INSERT/UPDATE ... RETURNING
        const baseSql = cleanSql.replace(/\s+RETURNING\s+.*/i, '');
        db.run(baseSql, convertedParams);
        
        // Get the last inserted/updated row
        const lastId = db.exec('SELECT last_insert_rowid() as id')[0]?.values[0][0];
        
        // Parse table name for the follow-up SELECT
        const tableMatch = baseSql.match(/(?:INSERT\s+INTO|UPDATE)\s+(\w+)/i);
        if (tableMatch) {
          const table = tableMatch[1];
          const selectStmt = db.prepare(`SELECT * FROM ${table} WHERE id = ?`);
          selectStmt.bind([lastId]);
          const rows = [];
          while (selectStmt.step()) {
            rows.push(selectStmt.getAsObject());
          }
          selectStmt.free();
          return { rows };
        }
        return { rows: [{ id: lastId }] };
      } else {
        db.run(cleanSql, convertedParams);
        return { rows: [] };
      }
    } catch (err) {
      console.error('SQL Error:', err.message);
      console.error('Query:', cleanSql);
      throw err;
    }
  },

  async connect() {
    if (!db) await initDB();
    return {
      query: async (sql, params) => pool.query(sql, params),
      release: () => {},
    };
  },
};

async function initDB() {
  const SQL = await initSqlJs();
  
  // Load existing DB or create new
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  
  // Enable WAL mode equivalent
  db.run('PRAGMA journal_mode=WAL');
  db.run('PRAGMA foreign_keys=ON');
  
  return db;
}

function saveDB() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

// Auto-save periodically
setInterval(saveDB, 5000);

// Save on exit
process.on('exit', saveDB);
process.on('SIGINT', () => { saveDB(); process.exit(); });
process.on('SIGTERM', () => { saveDB(); process.exit(); });

module.exports = pool;
module.exports.initDB = initDB;
module.exports.saveDB = saveDB;
