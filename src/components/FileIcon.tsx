import React from 'react';
import {
  Braces,
  Code2,
  Database,
  FileCode,
  FileImage,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  Terminal,
} from 'lucide-react';
import {detectLanguageFromPath} from '../utils/languageUtils';

interface FileIconProps {
  path: string;
  isFolder?: boolean;
  isOpen?: boolean;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({
  path,
  isFolder = false,
  isOpen = false,
  className = 'w-4 h-4 shrink-0',
}) => {
  if (isFolder) {
    return isOpen ? (
      <FolderOpen className={`${className} text-violet-400`} aria-hidden="true" />
    ) : (
      <Folder className={`${className} text-violet-400`} aria-hidden="true" />
    );
  }

  const lower = path.toLowerCase();
  if (/\.(png|jpg|jpeg|gif|webp|svg|ico)$/.test(lower)) {
    return <FileImage className={`${className} text-cyan-400`} aria-hidden="true" />;
  }

  const lang = detectLanguageFromPath(path);
  switch (lang) {
    case 'python':
      return <Code2 className={`${className} text-amber-400`} aria-hidden="true" />;
    case 'javascript':
      return <FileCode className={`${className} text-yellow-400`} aria-hidden="true" />;
    case 'typescript':
      return <FileCode className={`${className} text-sky-400`} aria-hidden="true" />;
    case 'html':
      return <Globe className={`${className} text-orange-400`} aria-hidden="true" />;
    case 'css':
      return <FileCode className={`${className} text-indigo-400`} aria-hidden="true" />;
    case 'sql':
      return <Database className={`${className} text-emerald-400`} aria-hidden="true" />;
    case 'json':
    case 'yaml':
      return <Braces className={`${className} text-teal-400`} aria-hidden="true" />;
    case 'c':
    case 'cpp':
      return <FileCode className={`${className} text-blue-400`} aria-hidden="true" />;
    case 'shell':
      return <Terminal className={`${className} text-lime-400`} aria-hidden="true" />;
    default:
      return <FileText className={`${className} text-slate-400`} aria-hidden="true" />;
  }
};
