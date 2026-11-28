import React, {useMemo, useRef, useState} from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FilePlus,
  FolderInput,
  FolderPlus,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import {FileIcon} from '../components/FileIcon';
import {
  downloadSingleFile,
  exportFolderAsZip,
} from '../exporters/projectExporter';
import {buildVfsTree, getParentPath} from '../filesystem/vfs';
import {importFileListToVfs} from '../storage/fileSystemAccess';
import {useIdeStore} from '../stores/useIdeStore';
import type {VfsTreeItem} from '../types/ide';

interface ContextMenuState {
  x: number;
  y: number;
  path: string;
  type: 'file' | 'folder';
}

export const FileExplorer: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const openFileTab = useIdeStore((s) => s.openFileTab);
  const createFile = useIdeStore((s) => s.createFile);
  const createFolder = useIdeStore((s) => s.createFolder);
  const renameOrMoveNode = useIdeStore((s) => s.renameOrMoveNode);
  const duplicateFile = useIdeStore((s) => s.duplicateFile);
  const deleteNode = useIdeStore((s) => s.deleteNode);
  const mergeImportedFiles = useIdeStore((s) => s.mergeImportedFiles);
  const setSplitFilePath = useIdeStore((s) => s.setSplitFilePath);
  const addToast = useIdeStore((s) => s.addToast);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [creating, setCreating] = useState<{
    parentPath: string;
    type: 'file' | 'folder';
  } | null>(null);
  const [createInput, setCreateInput] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [draggedPath, setDraggedPath] = useState<string | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const fileUploadRef = useRef<HTMLInputElement>(null);
  const folderUploadRef = useRef<HTMLInputElement>(null);

  const tree = useMemo(() => {
    if (!activeProject) return [];
    return buildVfsTree(activeProject.files);
  }, [activeProject]);

  if (!activeProject) return null;

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({...prev, [path]: !(prev[path] ?? true)}));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creating || !createInput.trim()) {
      setCreating(null);
      return;
    }
    const cleanName = createInput.trim().replace(/^\/+/, '');
    const fullPath = creating.parentPath ? `${creating.parentPath}/${cleanName}` : cleanName;
    if (creating.type === 'file') {
      createFile(fullPath, '');
    } else {
      createFolder(fullPath);
      setExpandedFolders((prev) => ({...prev, [fullPath]: true}));
    }
    setCreating(null);
    setCreateInput('');
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingPath || !renameInput.trim()) {
      setRenamingPath(null);
      return;
    }
    const parent = getParentPath(renamingPath);
    const nextPath = parent ? `${parent}/${renameInput.trim()}` : renameInput.trim();
    renameOrMoveNode(renamingPath, nextPath);
    setRenamingPath(null);
    setRenameInput('');
  };

  const handleDropOnFolder = (targetFolder: string) => {
    if (!draggedPath) return;
    const baseName = draggedPath.split('/').pop() || draggedPath;
    const nextPath = targetFolder ? `${targetFolder}/${baseName}` : baseName;
    if (nextPath !== draggedPath) {
      renameOrMoveNode(draggedPath, nextPath);
    }
    setDraggedPath(null);
    setDragOverFolder(null);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>, stripRoot: boolean) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const {files, importedPaths} = await importFileListToVfs(
      activeProject.files,
      list,
      stripRoot
    );
    mergeImportedFiles(files);
    if (importedPaths[0]) openFileTab(importedPaths[0]);
    addToast({
      type: 'success',
      title: `Imported ${importedPaths.length} file(s)`,
    });
    e.target.value = '';
  };

  const renderTree = (items: VfsTreeItem[], depth = 0): React.ReactNode => {
    return items.map((item) => {
      const {node, children} = item;
      const isFolder = node.type === 'folder';
      const isOpen = expandedFolders[node.path] ?? true;
      const isActive = activeProject.activeTab === node.path;
      const isRenaming = renamingPath === node.path;

      return (
        <div key={node.path}>
          <div
            draggable={!isRenaming}
            onDragStart={(e) => {
              e.stopPropagation();
              setDraggedPath(node.path);
            }}
            onDragOver={(e) => {
              if (isFolder) {
                e.preventDefault();
                setDragOverFolder(node.path);
              }
            }}
            onDragLeave={() => {
              if (dragOverFolder === node.path) setDragOverFolder(null);
            }}
            onDrop={(e) => {
              if (isFolder) {
                e.preventDefault();
                e.stopPropagation();
                handleDropOnFolder(node.path);
              }
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setContextMenu({x: e.clientX, y: e.clientY, path: node.path, type: node.type});
            }}
            style={{paddingLeft: `${8 + depth * 14}px`}}
            className={`group flex items-center gap-1.5 pr-2 py-1 text-xs rounded-md mx-1 transition-colors ${
              dragOverFolder === node.path
                ? 'bg-violet-600/25 ring-1 ring-violet-500'
                : isActive
                  ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300 font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
            }`}
          >
            {isRenaming ? (
              <form onSubmit={handleRenameSubmit} className="flex-1 flex items-center gap-1">
                <FileIcon path={node.path} isFolder={isFolder} isOpen={isOpen} />
                <input
                  type="text"
                  autoFocus
                  value={renameInput}
                  onChange={(e) => setRenameInput(e.target.value)}
                  onBlur={() => setRenamingPath(null)}
                  className="w-full rounded border border-violet-500 bg-white dark:bg-slate-950 px-1.5 py-0.5 text-xs focus:outline-none"
                />
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (isFolder) toggleFolder(node.path);
                    else openFileTab(node.path);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
                >
                  {isFolder ? (
                    isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )
                  ) : (
                    <span className="w-3.5 shrink-0" />
                  )}
                  <FileIcon path={node.path} isFolder={isFolder} isOpen={isOpen} />
                  <span className="truncate">{node.name}</span>
                </button>

                <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                  {isFolder && (
                    <button
                      type="button"
                      title="New File inside folder"
                      aria-label={`New file inside ${node.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedFolders((p) => ({...p, [node.path]: true}));
                        setCreating({parentPath: node.path, type: 'file'});
                        setCreateInput('');
                      }}
                      className="p-0.5 rounded hover:bg-slate-300/60 dark:hover:bg-slate-700"
                    >
                      <FilePlus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    title={`Rename ${node.name}`}
                    aria-label={`Rename ${node.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setRenamingPath(node.path);
                      setRenameInput(node.name);
                    }}
                    className="p-0.5 rounded hover:bg-slate-300/60 dark:hover:bg-slate-700"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    title={`Delete ${node.name}`}
                    aria-label={`Delete ${node.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNode(node.path);
                    }}
                    className="p-0.5 rounded hover:bg-red-500/20 text-red-500"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </div>

          {isFolder && isOpen && (
            <div>
              {creating && creating.parentPath === node.path && (
                <form
                  onSubmit={handleCreateSubmit}
                  style={{paddingLeft: `${22 + (depth + 1) * 14}px`}}
                  className="pr-2 py-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={createInput}
                    onChange={(e) => setCreateInput(e.target.value)}
                    onBlur={() => setCreating(null)}
                    placeholder={creating.type === 'file' ? 'filename.py' : 'folder-name'}
                    className="w-full rounded border border-violet-500 bg-white dark:bg-slate-950 px-2 py-0.5 text-xs focus:outline-none"
                  />
                </form>
              )}
              {renderTree(children, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div
      className="flex flex-col h-full select-none"
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Explorer toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          Explorer
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="New File"
            aria-label="New File"
            onClick={() => {
              setCreating({parentPath: '', type: 'file'});
              setCreateInput('');
            }}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="New Folder"
            aria-label="New Folder"
            onClick={() => {
              setCreating({parentPath: '', type: 'folder'});
              setCreateInput('');
            }}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Upload Local Files"
            aria-label="Upload Local Files"
            onClick={() => fileUploadRef.current?.click()}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Import Local Folder"
            aria-label="Import Local Folder"
            onClick={() => folderUploadRef.current?.click()}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <FolderInput className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        ref={fileUploadRef}
        type="file"
        multiple
        onChange={(e) => void handleUploadFiles(e, false)}
        className="hidden"
      />
      <input
        ref={folderUploadRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={(e) => void handleUploadFiles(e, true)}
        className="hidden"
      />

      {/* File tree area (also drop target for root) */}
      <div
        className="flex-1 overflow-y-auto py-1.5"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleDropOnFolder('');
        }}
      >
        {creating && creating.parentPath === '' && (
          <form onSubmit={handleCreateSubmit} className="px-3 py-1">
            <input
              type="text"
              autoFocus
              value={createInput}
              onChange={(e) => setCreateInput(e.target.value)}
              onBlur={() => setCreating(null)}
              placeholder={creating.type === 'file' ? 'filename.py' : 'folder-name'}
              className="w-full rounded border border-violet-500 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            />
          </form>
        )}

        {tree.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-500">
            <p>Project has no files yet.</p>
            <button
              type="button"
              onClick={() => {
                setCreating({parentPath: '', type: 'file'});
                setCreateInput('main.py');
              }}
              className="mt-2 text-violet-500 hover:underline font-medium"
            >
              Create your first file
            </button>
          </div>
        ) : (
          renderTree(tree)
        )}
      </div>

      {/* Right-click context menu */}
      {contextMenu && (
        <div
          style={{top: contextMenu.y, left: contextMenu.x}}
          className="fixed z-50 w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-xl text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.type === 'folder' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setCreating({parentPath: contextMenu.path, type: 'file'});
                  setCreateInput('');
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FilePlus className="w-3.5 h-3.5" /> New File Here
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreating({parentPath: contextMenu.path, type: 'folder'});
                  setCreateInput('');
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FolderPlus className="w-3.5 h-3.5" /> New Subfolder
              </button>
              <button
                type="button"
                onClick={() => {
                  void exportFolderAsZip(activeProject, contextMenu.path);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Download Folder (.zip)
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setSplitFilePath(contextMenu.path);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FilePlus className="w-3.5 h-3.5" /> Open in Split Editor
              </button>
              <button
                type="button"
                onClick={() => {
                  duplicateFile(contextMenu.path);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate File
              </button>
              <button
                type="button"
                onClick={() => {
                  const node = activeProject.files[contextMenu.path];
                  if (node) {
                    downloadSingleFile(node.name, node.content, node.isBinary, node.mimeType);
                  }
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Download File
              </button>
            </>
          )}
          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              setRenamingPath(contextMenu.path);
              setRenameInput(contextMenu.path.split('/').pop() || '');
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Pencil className="w-3.5 h-3.5" /> Rename
          </button>
          <button
            type="button"
            onClick={() => {
              deleteNode(contextMenu.path);
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-red-500 hover:bg-red-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      )}
    </div>
  );
};
