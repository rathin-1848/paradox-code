import React, {useEffect, useRef, useState} from 'react';
import {
  Database,
  Download,
  Play,
  Save,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import {downloadSingleFile} from '../exporters/projectExporter';
import {LocalSqlSession, resultToCsv} from '../runtimes/sqlRunner';
import {useIdeStore} from '../stores/useIdeStore';
import type {SqlQueryResult, SqlTableSchema} from '../types/ide';

export const SqlWorkspace: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const createFile = useIdeStore((s) => s.createFile);
  const setRightPane = useIdeStore((s) => s.setRightPane);
  const addToast = useIdeStore((s) => s.addToast);

  const sessionRef = useRef<LocalSqlSession | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const dbInputRef = useRef<HTMLInputElement>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SqlQueryResult[]>([]);
  const [tables, setTables] = useState<SqlTableSchema[]>([]);
  const [adHocSql, setAdHocSql] = useState('');

  useEffect(() => {
    const session = new LocalSqlSession();
    sessionRef.current = session;
    void session
      .init()
      .then(() => {
        setReady(true);
        setTables(session.listTables());
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to initialize SQLite WASM');
      });
    return () => {
      session.close();
    };
  }, []);

  if (!activeProject) return null;

  const activeFileNode = activeProject.activeTab
    ? activeProject.files[activeProject.activeTab]
    : null;
  const activeSql =
    adHocSql.trim() ||
    (activeFileNode && activeFileNode.path.toLowerCase().endsWith('.sql')
      ? activeFileNode.content
      : '');

  const runSqlQuery = (sqlToRun: string) => {
    if (!sessionRef.current || !ready) return;
    if (!sqlToRun.trim()) {
      setError('Enter SQL statements or open a .sql file first.');
      return;
    }
    try {
      setError(null);
      const res = sessionRef.current.executeScript(sqlToRun);
      setResults(res);
      setTables(sessionRef.current.listTables());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionRef.current) return;
    try {
      const text = await file.text();
      const tableName = file.name.replace(/\.csv$/i, '');
      const count = sessionRef.current.importCsvAsTable(tableName, text);
      setTables(sessionRef.current.listTables());
      runSqlQuery(`SELECT * FROM "${tableName.replace(/[^a-zA-Z0-9_]/g, '_')}" LIMIT 50;`);
      addToast({type: 'success', title: `Imported ${count} rows into "${tableName}"`});
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleImportSqlite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionRef.current) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await sessionRef.current.init(bytes);
      setTables(sessionRef.current.listTables());
      setResults([]);
      setError(null);
      addToast({type: 'success', title: `Loaded SQLite database "${file.name}"`});
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadSqlite = () => {
    if (!sessionRef.current) return;
    const bytes = sessionRef.current.exportBinary();
    const blob = new Blob([bytes.buffer as ArrayBuffer], {type: 'application/x-sqlite3'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || 'database'}.sqlite`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveToProjectVfs = () => {
    if (!sessionRef.current) return;
    const bytes = sessionRef.current.exportBinary();
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const dataUrl = `data:application/x-sqlite3;base64,${btoa(binary)}`;
    createFile('database.sqlite', dataUrl);
    addToast({type: 'success', title: 'Saved database.sqlite into project files'});
  };

  return (
    <div className="w-[44%] min-w-[340px] max-w-[700px] border-l border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <Database className="w-4 h-4 text-emerald-500" aria-hidden="true" />
          <span>SQLite Workspace (Local WASM)</span>
        </div>
        <button
          type="button"
          aria-label="Close SQL Workspace"
          onClick={() => setRightPane('none')}
          className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Controls */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!ready}
            onClick={() => runSqlQuery(activeSql)}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Execute SQL
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-3 h-3" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => dbInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-3 h-3" aria-hidden="true" />
            Import .sqlite
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={handleDownloadSqlite}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            Download .sqlite
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={handleSaveToProjectVfs}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Save className="w-3 h-3" aria-hidden="true" />
            Save DB
          </button>
        </div>

        <input
          ref={csvInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => void handleImportCsv(e)}
          className="hidden"
        />
        <input
          ref={dbInputRef}
          type="file"
          accept=".sqlite,.db,.sqlite3"
          onChange={(e) => void handleImportSqlite(e)}
          className="hidden"
        />

        <textarea
          rows={3}
          value={adHocSql}
          onChange={(e) => setAdHocSql(e.target.value)}
          placeholder="Optional quick query (leave blank to run the active .sql editor tab)..."
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      {/* Results + Schema Explorer */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono text-[11px] text-red-600 dark:text-red-400">
            SQL Error: {error}
          </div>
        )}

        {/* Query Results */}
        {results.map((res, rIdx) => (
          <div key={rIdx} className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="tabular-nums">
                {res.statementType === 'select'
                  ? `${res.rows.length} row(s) returned in ${res.durationMs} ms`
                  : `Statement executed (${res.rowsAffected} rows modified) in ${res.durationMs} ms`}
              </span>
              {res.columns.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadSingleFile('query-results.csv', resultToCsv(res), false, 'text/csv')}
                  className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  Export CSV
                </button>
              )}
            </div>

            {res.columns.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-100 dark:bg-slate-950">
                    <tr>
                      {res.columns.map((col) => (
                        <th
                          key={col}
                          className="px-2.5 py-1.5 font-semibold border-b border-slate-200 dark:border-slate-800"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {res.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-2.5 py-1.5">
                            {cell === null ? (
                              <span className="text-slate-400 italic">NULL</span>
                            ) : (
                              String(cell)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}

        {/* Database Table Schema Explorer */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 mb-2">
            <Table2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            <span>Database Tables ({tables.length})</span>
          </div>
          {tables.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              No tables in memory yet. Execute a CREATE TABLE script or import a CSV/.sqlite file.
            </p>
          ) : (
            <div className="space-y-2">
              {tables.map((t) => (
                <div
                  key={t.name}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => runSqlQuery(`SELECT * FROM "${t.name}" LIMIT 100;`)}
                      className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      {t.name}
                    </button>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500">
                      {t.rowCount} rows
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {t.columns.map((c) => (
                      <span key={c.cid}>
                        {c.name}: <span className="text-slate-400">{c.type}</span>
                        {c.pk ? ' [PK]' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
