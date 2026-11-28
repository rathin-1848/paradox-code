import {createVfsFile} from '../filesystem/vfs';
import type {ProjectRecord, VfsNode} from '../types/ide';
import {detectLanguageFromPath} from '../utils/languageUtils';

export function parseGitHubRepoUrl(input: string): {owner: string; repo: string} | null {
  const trimmed = input.trim().replace(/\.git$/, '');
  const urlMatch = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (urlMatch) {
    return {owner: urlMatch[1], repo: urlMatch[2]};
  }
  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return {owner: shortMatch[1], repo: shortMatch[2]};
  }
  return null;
}

export async function importPublicGitHubRepo(
  repoInput: string,
  onProgress?: (msg: string) => void
): Promise<ProjectRecord> {
  const parsed = parseGitHubRepoUrl(repoInput);
  if (!parsed) {
    throw new Error('Enter a valid public GitHub URL or "owner/repo" (e.g. "octocat/Hello-World").');
  }

  onProgress?.(`Fetching repository metadata for ${parsed.owner}/${parsed.repo}...`);
  const repoResp = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`);
  if (!repoResp.ok) {
    throw new Error(
      repoResp.status === 404
        ? `Public repository "${parsed.owner}/${parsed.repo}" not found.`
        : `GitHub API returned ${repoResp.status}. Public unauthenticated requests may be rate-limited.`
    );
  }

  const repoData = (await repoResp.json()) as {
    name: string;
    description: string | null;
    default_branch: string;
  };
  const branch = repoData.default_branch || 'main';

  onProgress?.(`Listing repository tree (${branch})...`);
  const treeResp = await fetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/trees/${branch}?recursive=1`
  );
  if (!treeResp.ok) {
    throw new Error(`Unable to fetch file tree (status ${treeResp.status}).`);
  }

  const treeData = (await treeResp.json()) as {
    tree: Array<{path: string; type: 'blob' | 'tree'; size?: number}>;
  };

  const blobs = (treeData.tree ?? [])
    .filter((item) => item.type === 'blob' && (item.size ?? 0) < 500_000)
    .filter((item) => !item.path.startsWith('.git/'))
    .slice(0, 60);

  if (blobs.length === 0) {
    throw new Error('No importable text/source files found in this repository.');
  }

  let files: Record<string, VfsNode> = {};
  let fetched = 0;

  for (const blob of blobs) {
    fetched++;
    onProgress?.(`Downloading ${blob.path} (${fetched}/${blobs.length})...`);
    const rawUrl = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${branch}/${blob.path}`;
    const res = await fetch(rawUrl);
    if (!res.ok) continue;
    const text = await res.text();
    files = createVfsFile(files, blob.path, text);
  }

  const firstFile = Object.values(files).find((n) => n.type === 'file');
  if (!firstFile) {
    throw new Error('Failed to fetch repository files from raw.githubusercontent.com.');
  }

  const readmePath = Object.keys(files).find((k) => k.toLowerCase() === 'readme.md');
  const entry = readmePath || firstFile.path;
  const primaryLanguage = detectLanguageFromPath(entry);
  const now = Date.now();

  return {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: repoData.name || parsed.repo,
    description: repoData.description || `Imported from github.com/${parsed.owner}/${parsed.repo}`,
    primaryLanguage,
    createdAt: now,
    updatedAt: now,
    files,
    openTabs: [entry],
    activeTab: entry,
    settings: {
      entryFile: entry,
      defaultLanguage: primaryLanguage,
      previewAutoRefresh: true,
      pythonPackages: [],
    },
  };
}
