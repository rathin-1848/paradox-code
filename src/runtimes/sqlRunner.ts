import initSqlJs, {type Database, type SqlJsStatic} from 'sql.js';
import type {SqlQueryResult, SqlTableSchema} from '../types/ide';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    const base = import.meta.env.BASE_URL || '/';
    sqlModulePromise = initSqlJs({
      locateFile: () => `${base}sql-wasm.wasm`,
    });
  }
  return sqlModulePromise;
}

export class LocalSqlSession {
  private db: Database | null = null;

  async init(initialBytes?: Uint8Array): Promise<void> {
    const SQL = await getSqlJs();
    if (this.db) {
      this.db.close();
    }
    this.db = initialBytes ? new SQL.Database(initialBytes) : new SQL.Database();
  }

  private ensureDb(): Database {
    if (!this.db) {
      throw new Error('SQLite database not initialized yet.');
    }
    return this.db;
  }

  executeScript(sql: string): SqlQueryResult[] {
    const db = this.ensureDb();
    const start = performance.now();
    const results: SqlQueryResult[] = [];
    const statements = db.exec(sql);
    const durationMs = Math.max(1, Math.round(performance.now() - start));

    if (statements.length === 0) {
      results.push({
        columns: [],
        rows: [],
        rowsAffected: db.getRowsModified(),
        durationMs,
        statementType: 'modify',
      });
    } else {
      for (const stmt of statements) {
        results.push({
          columns: stmt.columns,
          rows: stmt.values as Array<Array<string | number | null>>,
          rowsAffected: db.getRowsModified(),
          durationMs,
          statementType: 'select',
        });
      }
    }
    return results;
  }

  listTables(): SqlTableSchema[] {
    const db = this.ensureDb();
    const res = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
    );
    if (res.length === 0) return [];
    const tableNames = res[0].values.map((row) => String(row[0]));
    return tableNames.map((name) => {
      const safeName = name.replace(/"/g, '""');
      const pragma = db.exec(`PRAGMA table_info("${safeName}");`);
      const columns =
        pragma[0]?.values.map((r) => ({
          cid: Number(r[0]),
          name: String(r[1]),
          type: String(r[2] || 'TEXT'),
          notnull: Number(r[3]),
          pk: Number(r[5]),
        })) ?? [];
      const countRes = db.exec(`SELECT COUNT(*) FROM "${safeName}";`);
      const rowCount = Number(countRes[0]?.values[0]?.[0] ?? 0);
      return {name, columns, rowCount};
    });
  }

  importCsvAsTable(tableName: string, csvText: string): number {
    const db = this.ensureDb();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 1) throw new Error('CSV is empty.');

    const parseLine = (line: string) =>
      line.split(',').map((cell) => cell.trim().replace(/^"(.*)"$/, '$1'));

    const headers = parseLine(lines[0]).map((h, i) =>
      h.replace(/[^a-zA-Z0-9_]/g, '_') || `col_${i + 1}`
    );
    const safeTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_') || 'imported_table';
    const colDefs = headers.map((h) => `"${h}" TEXT`).join(', ');
    db.run(`CREATE TABLE IF NOT EXISTS "${safeTable}" (${colDefs});`);

    const placeholders = headers.map(() => '?').join(', ');
    const stmt = db.prepare(`INSERT INTO "${safeTable}" VALUES (${placeholders});`);
    let inserted = 0;
    for (let i = 1; i < lines.length; i++) {
      const vals = parseLine(lines[i]);
      const padded = headers.map((_, idx) => vals[idx] ?? '');
      stmt.run(padded);
      inserted++;
    }
    stmt.free();
    return inserted;
  }

  exportBinary(): Uint8Array {
    return this.ensureDb().export();
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

export function resultToCsv(result: SqlQueryResult): string {
  const esc = (v: string | number | null) => {
    const s = v === null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = result.columns.map(esc).join(',');
  const body = result.rows.map((r) => r.map(esc).join(',')).join('\n');
  return `${header}\n${body}`;
}
