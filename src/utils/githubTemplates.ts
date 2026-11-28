export function generateReadmeTemplate(projectName: string, description: string): string {
  return `# ${projectName}

${description || 'Built locally in Paradox Code by Paradox Orbit.'}

## Getting Started

1. Download or extract the project files.
2. Open the main entry file inside **Paradox Code** or your local toolchain.
3. Run and customize as needed.

## Project Structure

- Created with **Paradox Code** — *Write. Build. Innovate.*
`;
}

export function generateGitignoreTemplate(preset: 'node' | 'python' | 'cpp' | 'general'): string {
  switch (preset) {
    case 'python':
      return `__pycache__/
*.py[cod]
*.egg-info/
.venv/
venv/
.env
.DS_Store
`;
    case 'cpp':
      return `*.o
*.obj
*.exe
*.out
build/
cmake-build-*/
.DS_Store
`;
    case 'node':
      return `node_modules/
dist/
build/
.env
.env.local
npm-debug.log*
.DS_Store
`;
    default:
      return `.DS_Store
Thumbs.db
.env
*.log
dist/
`;
  }
}

export function generateGitCommands(repoUrl = 'https://github.com/yourusername/my-project.git'): string {
  return `git init
git add .
git commit -m "Initial commit from Paradox Code"
git branch -M main
git remote add origin ${repoUrl}
git push -u origin main`;
}
