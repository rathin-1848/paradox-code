import React, {useState} from 'react';
import {Download, FilePlus2, GitBranch, Globe} from 'lucide-react';
import {exportProjectAsZip} from '../exporters/projectExporter';
import {importPublicGitHubRepo, parseGitHubRepoUrl} from '../importers/githubImporter';
import {useIdeStore} from '../stores/useIdeStore';
import {
  generateGitCommands,
  generateGitignoreTemplate,
  generateReadmeTemplate,
} from '../utils/githubTemplates';

export const GitHubToolsPanel: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const createFile = useIdeStore((s) => s.createFile);
  const importLoadedProject = useIdeStore((s) => s.importLoadedProject);
  const addToast = useIdeStore((s) => s.addToast);

  const [repoUrl, setRepoUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [gitignorePreset, setGitignorePreset] = useState<'node' | 'python' | 'cpp' | 'general'>(
    'general'
  );

  const handleImportRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setImporting(true);
    setStatusMsg('Connecting to GitHub public API...');
    try {
      const proj = await importPublicGitHubRepo(repoUrl, setStatusMsg);
      await importLoadedProject(proj);
      window.location.hash = `#/ide/${encodeURIComponent(proj.id)}`;
      addToast({type: 'success', title: `Imported ${proj.name} from GitHub`});
      setRepoUrl('');
    } catch (err) {
      addToast({
        type: 'error',
        title: 'GitHub import failed',
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setImporting(false);
      setStatusMsg('');
    }
  };

  const parsedRepo = parseGitHubRepoUrl(repoUrl);

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3 space-y-4 text-xs">
      <div>
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <GitBranch className="w-4 h-4 text-violet-500" aria-hidden="true" />
          <span>GitHub Tools (Local / Token-Free)</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Import public repositories or generate Git-ready files. Paradox Code does not store tokens
          or simulate remote commits.
        </p>
      </div>

      {/* Import public repo */}
      <form onSubmit={handleImportRepo} className="space-y-2">
        <label className="block">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Import Public Repository
          </span>
          <input
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="owner/repo or https://github.com/..."
            className="mt-1 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </label>
        {statusMsg && <p className="text-[11px] text-cyan-500">{statusMsg}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={importing || !repoUrl.trim()}
            className="flex-1 rounded-md bg-violet-600 px-3 py-1.5 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import Repo'}
          </button>
          {parsedRepo && (
            <a
              href={`https://github.com/${parsedRepo.owner}/${parsedRepo.repo}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              View
            </a>
          )}
        </div>
      </form>

      {/* Generators */}
      {activeProject && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <p className="font-semibold text-slate-700 dark:text-slate-300">Project Generators</p>
          <button
            type="button"
            onClick={() => {
              createFile(
                'README.md',
                generateReadmeTemplate(activeProject.name, activeProject.description)
              );
              addToast({type: 'success', title: 'Generated README.md'});
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            Generate README.md
          </button>

          <div className="flex gap-1.5">
            <select
              value={gitignorePreset}
              onChange={(e) =>
                setGitignorePreset(e.target.value as 'node' | 'python' | 'cpp' | 'general')
              }
              aria-label=".gitignore preset"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-[11px]"
            >
              <option value="general">General</option>
              <option value="python">Python</option>
              <option value="node">Node / Web</option>
              <option value="cpp">C / C++</option>
            </select>
            <button
              type="button"
              onClick={() => {
                createFile('.gitignore', generateGitignoreTemplate(gitignorePreset));
                addToast({type: 'success', title: 'Generated .gitignore'});
              }}
              className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Generate .gitignore
            </button>
          </div>

          <button
            type="button"
            onClick={() => void exportProjectAsZip(activeProject)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-800 dark:bg-slate-700 py-1.5 font-medium text-white hover:bg-slate-700 dark:hover:bg-slate-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export GitHub-Ready ZIP
          </button>
        </div>
      )}

      {/* Upload Guide */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <p className="font-semibold text-slate-700 dark:text-slate-300">
          Upload to GitHub Instructions
        </p>
        <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
          <li>Export your project ZIP and extract it to a local folder.</li>
          <li>Create an empty repository on github.com.</li>
          <li>Run these commands inside your extracted folder:</li>
        </ol>
        <pre className="rounded bg-slate-900 text-slate-100 p-2 font-mono text-[10px] overflow-x-auto">
          {generateGitCommands()}
        </pre>
      </div>
    </div>
  );
};
