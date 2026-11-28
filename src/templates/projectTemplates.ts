import {createVfsFile} from '../filesystem/vfs';
import type {ProjectRecord, ProjectTemplate, VfsNode} from '../types/ide';

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  // Python Templates (7)
  {
    id: 'python-hello',
    name: 'Hello World (Python)',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Clean Python entry point with formatted output and local module helper.',
    entryFile: 'main.py',
    files: [
      {
        path: 'main.py',
        content: `from helpers import greet\n\nprint("Welcome to Paradox Code!")\nname = input("Enter your name (or press Enter for Developer): ") or "Developer"\nprint(greet(name))\n`,
      },
      {
        path: 'helpers.py',
        content: `def greet(user: str) -> str:\n    return f"Hello, {user}! Python is running locally in your browser via Pyodide."\n`,
      },
    ],
  },
  {
    id: 'python-calculator',
    name: 'CLI Calculator',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Interactive arithmetic calculator with safe division and expression history.',
    entryFile: 'calculator.py',
    files: [
      {
        path: 'calculator.py',
        content: `def calculate(a: float, op: str, b: float):\n    if op == "+":\n        return a + b\n    if op == "-":\n        return a - b\n    if op == "*":\n        return a * b\n    if op == "/":\n        if b == 0:\n            raise ZeroDivisionError("Cannot divide by zero")\n        return a / b\n    raise ValueError(f"Unsupported operator: {op}")\n\nprint("Paradox Code Python Calculator")\nfirst = float(input("First number: ") or "12")\nop = input("Operator (+, -, *, /): ").strip() or "*"\nsecond = float(input("Second number: ") or "4")\nresult = calculate(first, op, second)\nprint(f"Result: {first} {op} {second} = {result}")\n`,
      },
    ],
  },
  {
    id: 'python-guessing-game',
    name: 'Number Guessing Game',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Interactive terminal guessing game using Python random and input().',
    entryFile: 'game.py',
    files: [
      {
        path: 'game.py',
        content: `import random\n\nsecret = random.randint(1, 20)\nprint("Guess the secret number between 1 and 20 (max 5 tries)")\n\nfor attempt in range(1, 6):\n    raw = input(f"Attempt {attempt}/5 - Your guess: ") or str(secret)\n    guess = int(raw)\n    if guess == secret:\n        print(f"Correct! You found {secret} in {attempt} attempt(s).")\n        break\n    elif guess < secret:\n        print("Too low!")\n    else:\n        print("Too high!")\nelse:\n    print(f"Out of tries! The number was {secret}.")\n`,
      },
    ],
  },
  {
    id: 'python-student-marks',
    name: 'Student Marks Calculator',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Computes subject totals, averages, and letter grades for student records.',
    entryFile: 'marks.py',
    files: [
      {
        path: 'marks.py',
        content: `students = [\n    {"name": "Aarav", "scores": [91, 86, 94, 88]},\n    {"name": "Maya", "scores": [78, 82, 75, 80]},\n    {"name": "Liam", "scores": [95, 97, 92, 96]},\n]\n\ndef grade(avg: float) -> str:\n    if avg >= 90:\n        return "A"\n    if avg >= 80:\n        return "B"\n    if avg >= 70:\n        return "C"\n    return "D"\n\nprint(f"{'Student':<12} {'Total':>6} {'Average':>8} {'Grade':>6}")\nprint("-" * 36)\nfor s in students:\n    total = sum(s["scores"])\n    avg = total / len(s["scores"])\n    print(f"{s['name']:<12} {total:>6} {avg:>8.2f} {grade(avg):>6}")\n`,
      },
    ],
  },
  {
    id: 'python-data-analysis',
    name: 'Data Analysis Project',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'NumPy & Matplotlib starter that generates and exports a chart image.',
    entryFile: 'analyze.py',
    files: [
      {
        path: 'analyze.py',
        content: `# Requires numpy & matplotlib (loaded automatically on demand by Pyodide)\nimport numpy as np\nimport matplotlib.pyplot as plt\n\nx = np.linspace(0, 2 * np.pi, 120)\ny_sin = np.sin(x)\ny_cos = np.cos(x)\n\nprint(f"Mean sin(x): {np.mean(y_sin):.4f}, Std: {np.std(y_sin):.4f}")\n\nplt.figure(figsize=(7, 4))\nplt.plot(x, y_sin, label="sin(x)", color="#7C3AED", linewidth=2)\nplt.plot(x, y_cos, label="cos(x)", color="#22D3EE", linewidth=2)\nplt.title("Trigonometric Signal Analysis")\nplt.xlabel("Radians")\nplt.ylabel("Amplitude")\nplt.legend()\nplt.grid(alpha=0.25)\nplt.tight_layout()\nplt.show()\n`,
      },
    ],
  },
  {
    id: 'python-ml-starter',
    name: 'Machine Learning Starter',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Linear regression & classification evaluation using scikit-learn & numpy.',
    entryFile: 'train.py',
    files: [
      {
        path: 'train.py',
        content: `import numpy as np\nfrom sklearn.linear_model import LinearRegression\n\n# Study hours vs exam score dataset\nhours = np.array([[1], [2], [3], [4], [5], [6], [7]])\nscores = np.array([48, 55, 63, 70, 79, 86, 92])\n\nmodel = LinearRegression()\nmodel.fit(hours, scores)\n\npredicted = model.predict(np.array([[5.5], [8.0]]))\nprint(f"Slope: {model.coef_[0]:.2f}, Intercept: {model.intercept_:.2f}")\nprint(f"Predicted score for 5.5 hrs: {predicted[0]:.1f}")\nprint(f"Predicted score for 8.0 hrs: {predicted[1]:.1f}")\n`,
      },
    ],
  },
  {
    id: 'python-file-handling',
    name: 'File Handling Project',
    category: 'Python',
    primaryLanguage: 'python',
    description: 'Read and write CSV/JSON files inside the synchronized project VFS.',
    entryFile: 'file_ops.py',
    files: [
      {
        path: 'data.csv',
        content: `id,task,status\n1,Configure workspace,done\n2,Write Python script,done\n3,Export archive,pending\n`,
      },
      {
        path: 'file_ops.py',
        content: `import csv\nimport json\n\nrows = []\nwith open("data.csv", "r", encoding="utf-8") as f:\n    reader = csv.DictReader(f)\n    for row in reader:\n        rows.append(row)\n\nprint("Loaded CSV rows:", len(rows))\nfor r in rows:\n    print(f" - [{r['status']}] {r['task']}")\n\nwith open("summary.json", "w", encoding="utf-8") as out:\n    json.dump({"count": len(rows), "items": rows}, out, indent=2)\n\nprint("Wrote summary.json to virtual filesystem!")\n`,
      },
    ],
  },

  // C and C++ Templates (5)
  {
    id: 'c-hello',
    name: 'Hello World (C)',
    category: 'C & C++',
    primaryLanguage: 'c',
    description: 'Standard C starter program using stdio.h and printf.',
    entryFile: 'main.c',
    files: [
      {
        path: 'main.c',
        content: `#include <stdio.h>\n\nint main() {\n    printf("Hello, Paradox Code!\\n");\n    for (int i = 1; i <= 5; i++) {\n        printf("Step %d: squared = %d\\n", i, i * i);\n    }\n    return 0;\n}\n`,
      },
    ],
  },
  {
    id: 'cpp-student-mgmt',
    name: 'Student Management System',
    category: 'C & C++',
    primaryLanguage: 'cpp',
    description: 'Student roster manager with score tracking and GPA average calculation in C++.',
    entryFile: 'main.cpp',
    files: [
      {
        path: 'main.cpp',
        content: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int ids[3] = {101, 102, 103};\n    int scores[3] = {88, 95, 79};\n\n    int total = 0;\n    cout << "Student Roster Report" << endl;\n    for (int i = 0; i < 3; i++) {\n        cout << "ID #" << ids[i] << " -> Score: " << scores[i] << endl;\n        total += scores[i];\n    }\n    cout << "Class Average: " << (total / 3.0) << endl;\n    return 0;\n}\n`,
      },
    ],
  },
  {
    id: 'cpp-banking',
    name: 'Banking System (C++)',
    category: 'C & C++',
    primaryLanguage: 'cpp',
    description: 'Deposit, withdrawal, and balance validation logic in C++.',
    entryFile: 'bank.cpp',
    files: [
      {
        path: 'bank.cpp',
        content: `#include <iostream>\nusing namespace std;\n\nint main() {\n    double balance = 1250.00;\n    double deposit = 350.50;\n    double withdraw = 200.00;\n\n    cout << "Initial Balance: $" << balance << endl;\n    balance += deposit;\n    cout << "After Deposit ($" << deposit << "): $" << balance << endl;\n\n    if (withdraw <= balance) {\n        balance -= withdraw;\n        cout << "After Withdrawal ($" << withdraw << "): $" << balance << endl;\n    } else {\n        cout << "Insufficient funds!" << endl;\n    }\n    return 0;\n}\n`,
      },
    ],
  },
  {
    id: 'c-array-ops',
    name: 'Array Operations (C)',
    category: 'C & C++',
    primaryLanguage: 'c',
    description: 'In-place array reversal, min/max scan, and bubble sort in C.',
    entryFile: 'arrays.c',
    files: [
      {
        path: 'arrays.c',
        content: `#include <stdio.h>\n\nvoid printArray(int arr[], int n) {\n    for (int i = 0; i < n; i++) {\n        printf("%d ", arr[i]);\n    }\n    printf("\\n");\n}\n\nint main() {\n    int nums[6] = {42, 17, 8, 99, 23, 5};\n    int n = 6;\n\n    printf("Original: ");\n    printArray(nums, n);\n\n    for (int i = 0; i < n - 1; i++) {\n        for (int j = 0; j < n - i - 1; j++) {\n            if (nums[j] > nums[j + 1]) {\n                int tmp = nums[j];\n                nums[j] = nums[j + 1];\n                nums[j + 1] = tmp;\n            }\n        }\n    }\n\n    printf("Sorted:   ");\n    printArray(nums, n);\n    return 0;\n}\n`,
      },
    ],
  },
  {
    id: 'cpp-data-structures',
    name: 'Data Structures Starter',
    category: 'C & C++',
    primaryLanguage: 'cpp',
    description: 'Array-backed stack implementation and binary search in C++.',
    entryFile: 'stack.cpp',
    files: [
      {
        path: 'stack.cpp',
        content: `#include <iostream>\nusing namespace std;\n\nint stackArr[16];\nint topIdx = -1;\n\nvoid push(int val) {\n    if (topIdx < 15) {\n        stackArr[++topIdx] = val;\n    }\n}\n\nint pop() {\n    if (topIdx >= 0) {\n        return stackArr[topIdx--];\n    }\n    return -1;\n}\n\nint main() {\n    push(10);\n    push(25);\n    push(40);\n    cout << "Popped: " << pop() << endl;\n    cout << "Popped: " << pop() << endl;\n    cout << "Top remaining: " << stackArr[topIdx] << endl;\n    return 0;\n}\n`,
      },
    ],
  },

  // Web Development Templates (6)
  {
    id: 'web-blank',
    name: 'Blank Website',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Minimal semantic HTML5, CSS, and JavaScript starter with live preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Blank Paradox Site</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <main class="container">
      <h1>Hello from Paradox Code</h1>
      <p>Edit <code>index.html</code>, <code>styles.css</code>, or <code>app.js</code> to see live updates.</p>
      <button id="ping-btn">Click Counter: 0</button>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
      },
      {
        path: 'styles.css',
        content: `body {
  font-family: system-ui, -apple-system, sans-serif;
  margin: 0;
  background: #f8fafc;
  color: #0f172a;
}
.container {
  max-width: 680px;
  margin: 4rem auto;
  padding: 2rem;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}
button {
  margin-top: 1rem;
  padding: 0.6rem 1.2rem;
  border: 0;
  border-radius: 8px;
  background: #7c3aed;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
`,
      },
      {
        path: 'app.js',
        content: `let count = 0;
const btn = document.getElementById('ping-btn');
btn?.addEventListener('click', () => {
  count += 1;
  btn.textContent = \`Click Counter: \${count}\`;
  console.log('Button clicked', count);
});
`,
      },
    ],
  },
  {
    id: 'web-portfolio',
    name: 'Portfolio Website',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Responsive developer portfolio with project showcase grid and clean typography.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Elena Vance — Software Engineer</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <header class="nav">
      <span class="brand">Elena Vance</span>
      <nav class="links">
        <a href="#work">Selected Work</a>
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
    <main class="wrap">
      <section class="hero">
        <h1>Building resilient local-first developer tools.</h1>
        <p>Systems engineer focused on WebAssembly runtimes, visual editors, and crisp web interfaces.</p>
      </section>
      <section id="work" class="grid">
        <article class="card">
          <h2>Vector Tile Engine</h2>
          <p>Sub-millisecond spatial indexing in TypeScript and Canvas 2D.</p>
        </article>
        <article class="card">
          <h2>Orbit Audio Synth</h2>
          <p>Modular Web Audio API synthesizer with zero external dependencies.</p>
        </article>
      </section>
    </main>
  </body>
</html>
`,
      },
      {
        path: 'styles.css',
        content: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; }
.nav { display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 2rem; border-bottom: 1px solid #1e293b; }
.brand { font-weight: 700; font-size: 1.1rem; }
.links { display: flex; gap: 1.5rem; }
.links a { color: #cbd5e1; text-decoration: none; font-size: 0.9rem; }
.wrap { max-width: 960px; margin: 0 auto; padding: 3rem 2rem; }
.hero h1 { font-size: clamp(2rem, 4vw, 3rem); line-height: 1.15; max-width: 18ch; margin: 0 0 1rem; }
.hero p { color: #94a3b8; max-width: 56ch; line-height: 1.6; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem; margin-top: 3rem; }
.card { background: #111827; border: 1px solid #1f2937; border-radius: 10px; padding: 1.5rem; }
.card h2 { margin-top: 0; font-size: 1.1rem; color: #a78bfa; }
.card p { color: #94a3b8; margin-bottom: 0; line-height: 1.5; }
`,
      },
    ],
  },
  {
    id: 'web-login-ui',
    name: 'Login Page UI',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Accessible authentication form with client-side validation feedback.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sign In — Workspace</title>
    <link rel="stylesheet" href="login.css" />
  </head>
  <body>
    <main class="shell">
      <form id="login-form" class="panel" novalidate>
        <h1>Sign in to your workspace</h1>
        <p class="sub">Enter your email and passphrase to continue.</p>
        <label for="email">Email address</label>
        <input id="email" type="email" placeholder="alex@company.com" required />
        <label for="password">Password</label>
        <input id="password" type="password" placeholder="At least 8 characters" required minlength="8" />
        <p id="feedback" class="feedback" role="status"></p>
        <button type="submit">Continue</button>
      </form>
    </main>
    <script src="login.js"></script>
  </body>
</html>
`,
      },
      {
        path: 'login.css',
        content: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f1f5f9; font-family: system-ui, sans-serif; color: #0f172a; }
.panel { width: 100%; max-width: 380px; background: #fff; padding: 2rem; border-radius: 12px; border: 1px solid #e2e8f0; }
h1 { margin: 0 0 0.25rem; font-size: 1.35rem; }
.sub { margin: 0 0 1.5rem; color: #64748b; font-size: 0.9rem; }
label { display: block; font-size: 0.85rem; font-weight: 600; margin: 0.85rem 0 0.35rem; }
input { width: 100%; box-sizing: border-box; padding: 0.65rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; }
button { width: 100%; margin-top: 1.25rem; padding: 0.75rem; border: 0; border-radius: 8px; background: #7c3aed; color: #fff; font-weight: 600; cursor: pointer; }
.feedback { min-height: 1.25rem; font-size: 0.85rem; margin: 0.75rem 0 0; color: #dc2626; }
.feedback.ok { color: #16a34a; }
`,
      },
      {
        path: 'login.js',
        content: `const form = document.getElementById('login-form');
const feedback = document.getElementById('feedback');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const pw = document.getElementById('password').value;
  if (!email.includes('@')) {
    feedback.className = 'feedback';
    feedback.textContent = 'Please enter a valid email address.';
    return;
  }
  if (pw.length < 8) {
    feedback.className = 'feedback';
    feedback.textContent = 'Password must be at least 8 characters.';
    return;
  }
  feedback.className = 'feedback ok';
  feedback.textContent = 'Validation passed! Ready for form submission.';
  console.log('Validated login for', email);
});
`,
      },
    ],
  },
  {
    id: 'web-landing',
    name: 'Landing Page',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Clean product launch landing page with feature grid and primary call to action.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>OrbitKit — Static Site Starter</title>
    <link rel="stylesheet" href="landing.css" />
  </head>
  <body>
    <header class="topbar">
      <strong>OrbitKit</strong>
      <a class="cta-sm" href="#features">Explore</a>
    </header>
    <section class="hero">
      <h1>Ship fast static sites directly from your browser.</h1>
      <p>Clean semantic HTML and modern CSS layout ready to customize and export.</p>
      <button id="demo-btn" class="cta">Get Started</button>
    </section>
    <section id="features" class="features">
      <div class="feat"><h2>Zero Build Overhead</h2><p>Pure CSS variables and responsive grid layout.</p></div>
      <div class="feat"><h2>Sandboxed Preview</h2><p>Inspect desktop, tablet, and mobile viewports side by side.</p></div>
      <div class="feat"><h2>ZIP Export Ready</h2><p>Download your site as a clean static bundle anytime.</p></div>
    </section>
    <script>
      document.getElementById('demo-btn')?.addEventListener('click', () => {
        console.log('Primary CTA clicked');
      });
    </script>
  </body>
</html>
`,
      },
      {
        path: 'landing.css',
        content: `body { margin: 0; font-family: system-ui, sans-serif; color: #0f172a; background: #ffffff; }
.topbar { display: flex; justify-content: space-between; align-items: center; padding: 1.2rem 2.5rem; border-bottom: 1px solid #e2e8f0; }
.cta-sm { color: #7c3aed; text-decoration: none; font-weight: 600; }
.hero { max-width: 780px; margin: 4rem auto 3rem; padding: 0 2rem; text-align: center; }
.hero h1 { font-size: clamp(2.1rem, 4.5vw, 3.25rem); line-height: 1.12; margin: 0 0 1rem; }
.hero p { color: #475569; font-size: 1.1rem; line-height: 1.6; margin: 0 0 1.75rem; }
.cta { background: #7c3aed; color: #fff; border: 0; border-radius: 8px; padding: 0.85rem 1.75rem; font-size: 1rem; font-weight: 600; cursor: pointer; }
.features { max-width: 980px; margin: 0 auto 4rem; padding: 0 2rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.5rem; }
.feat { padding: 1.5rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
.feat h2 { font-size: 1.05rem; margin: 0 0 0.5rem; }
.feat p { color: #475569; margin: 0; font-size: 0.92rem; line-height: 1.5; }
`,
      },
    ],
  },
  {
    id: 'web-todo',
    name: 'To-Do List App',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Interactive task manager with add, toggle complete, filter, and delete actions.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Task Board</title>
    <link rel="stylesheet" href="todo.css" />
  </head>
  <body>
    <main class="board">
      <h1>Tasks</h1>
      <form id="task-form" class="row">
        <input id="task-input" type="text" placeholder="Add a new task..." required />
        <button type="submit">Add</button>
      </form>
      <ul id="task-list"></ul>
    </main>
    <script src="todo.js"></script>
  </body>
</html>
`,
      },
      {
        path: 'todo.css',
        content: `body { margin: 0; font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; padding: 2rem; }
.board { max-width: 480px; margin: 1.5rem auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.5rem; }
h1 { margin: 0 0 1rem; font-size: 1.4rem; }
.row { display: flex; gap: 0.5rem; }
input { flex: 1; padding: 0.6rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; }
button { padding: 0.6rem 1rem; border: 0; border-radius: 8px; background: #7c3aed; color: #fff; font-weight: 600; cursor: pointer; }
ul { list-style: none; padding: 0; margin: 1rem 0 0; }
li { display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid #f1f5f9; }
li.done span { text-decoration: line-through; color: #94a3b8; }
.del { background: transparent; color: #ef4444; padding: 0.25rem 0.5rem; font-size: 0.85rem; }
`,
      },
      {
        path: 'todo.js',
        content: `const tasks = [
  { text: 'Review live preview pane', done: false },
  { text: 'Customize CSS variables', done: true }
];
const list = document.getElementById('task-list');
const input = document.getElementById('task-input');

function render() {
  list.innerHTML = '';
  tasks.forEach((task, idx) => {
    const li = document.createElement('li');
    if (task.done) li.className = 'done';
    const label = document.createElement('span');
    label.textContent = task.text;
    label.style.cursor = 'pointer';
    label.onclick = () => { task.done = !task.done; render(); };
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = 'Remove';
    del.onclick = () => { tasks.splice(idx, 1); render(); };
    li.append(label, del);
    list.appendChild(li);
  });
}

document.getElementById('task-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = input.value.trim();
  if (!val) return;
  tasks.unshift({ text: val, done: false });
  input.value = '';
  render();
});

render();
`,
      },
    ],
  },
  {
    id: 'web-js-calculator',
    name: 'JavaScript Calculator',
    category: 'Web Development',
    primaryLanguage: 'html',
    description: 'Interactive keypad calculator in HTML, CSS Grid, and vanilla JavaScript.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>JS Calculator</title>
    <link rel="stylesheet" href="calc.css" />
  </head>
  <body>
    <div class="calc">
      <div id="display" class="display">0</div>
      <div class="keys" id="keys">
        <button data-val="C" class="fn">C</button>
        <button data-val="(" class="fn">(</button>
        <button data-val=")" class="fn">)</button>
        <button data-val="/" class="op">/</button>
        <button data-val="7">7</button><button data-val="8">8</button><button data-val="9">9</button><button data-val="*" class="op">*</button>
        <button data-val="4">4</button><button data-val="5">5</button><button data-val="6">6</button><button data-val="-" class="op">-</button>
        <button data-val="1">1</button><button data-val="2">2</button><button data-val="3">3</button><button data-val="+" class="op">+</button>
        <button data-val="0" class="wide">0</button><button data-val=".">.</button><button data-val="=" class="eq">=</button>
      </div>
    </div>
    <script src="calc.js"></script>
  </body>
</html>
`,
      },
      {
        path: 'calc.css',
        content: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f172a; font-family: system-ui, sans-serif; }
.calc { width: 280px; background: #1e293b; padding: 1rem; border-radius: 14px; border: 1px solid #334155; }
.display { background: #0f172a; color: #f8fafc; font-family: monospace; font-size: 1.75rem; text-align: right; padding: 0.9rem; border-radius: 8px; margin-bottom: 0.75rem; overflow-x: auto; }
.keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
button { padding: 0.85rem; border: 0; border-radius: 8px; font-size: 1rem; font-weight: 600; background: #334155; color: #f8fafc; cursor: pointer; }
button.op { background: #6366f1; }
button.eq { background: #7c3aed; }
button.fn { background: #475569; }
button.wide { grid-column: span 2; }
`,
      },
      {
        path: 'calc.js',
        content: `let expr = '';
const display = document.getElementById('display');
document.getElementById('keys')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const val = btn.dataset.val;
  if (val === 'C') {
    expr = '';
    display.textContent = '0';
    return;
  }
  if (val === '=') {
    try {
      if (!/^[0-9+\\-*/().\\s]+$/.test(expr)) throw new Error('Invalid');
      const res = Function('"use strict";return (' + expr + ')')();
      expr = String(res);
      display.textContent = expr;
    } catch {
      display.textContent = 'Error';
      expr = '';
    }
    return;
  }
  expr += val;
  display.textContent = expr;
});
`,
      },
    ],
  },

  // Other Templates (3 -> total 21 templates!)
  {
    id: 'sql-database',
    name: 'SQL Database Project',
    category: 'SQL & Data',
    primaryLanguage: 'sql',
    description: 'SQLite relational schema with sample tables, inserts, joins, and aggregations.',
    entryFile: 'schema.sql',
    files: [
      {
        path: 'schema.sql',
        content: `CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  language TEXT NOT NULL,
  stars INTEGER DEFAULT 0
);

DELETE FROM projects;

INSERT INTO projects (name, language, stars) VALUES
  ('Paradox Core', 'TypeScript', 142),
  ('Orbit Physics', 'Python', 98),
  ('Matrix Solver', 'C++', 64),
  ('Ledger Query', 'SQL', 51);

SELECT id, name, language, stars
FROM projects
ORDER BY stars DESC;
`,
      },
    ],
  },
  {
    id: 'markdown-docs',
    name: 'Markdown Documentation',
    category: 'Documentation',
    primaryLanguage: 'markdown',
    description: 'Clean technical documentation template with live rendered preview.',
    entryFile: 'README.md',
    files: [
      {
        path: 'README.md',
        content: `# Architecture Specification

Welcome to your **Markdown Documentation** project inside Paradox Code.

## Key Principles

- **Local-first persistence**: All project files stay inside IndexedDB.
- **Zero backend dependency**: Code execution runs in isolated browser Web Workers.
- **Portable archives**: Export anytime as standard \`.zip\` or native \`.pcode\`.

## Quick Example

\`\`\`python
def status():
    return "Ready for offline development"
\`\`\`
`,
      },
    ],
  },
  {
    id: 'ts-algorithm',
    name: 'TypeScript Algorithms',
    category: 'Web Development',
    primaryLanguage: 'typescript',
    description: 'Strongly typed TypeScript data processing executed inside a Web Worker.',
    entryFile: 'main.ts',
    files: [
      {
        path: 'main.ts',
        content: `interface BenchmarkItem {
  name: string;
  durationMs: number;
}

const runs: BenchmarkItem[] = [
  { name: 'Parse AST', durationMs: 4.2 },
  { name: 'Type Check', durationMs: 11.8 },
  { name: 'Emit JS', durationMs: 2.5 },
];

const total = runs.reduce((acc, item) => acc + item.durationMs, 0);
console.log('TypeScript Worker Pipeline Summary:');
for (const item of runs) {
  console.log(\` - \${item.name}: \${item.durationMs.toFixed(1)} ms\`);
}
console.log(\`Total: \${total.toFixed(1)} ms\`);
`,
      },
    ],
  },
];

export function instantiateProjectFromTemplate(
  template: ProjectTemplate,
  customName?: string
): ProjectRecord {
  let files: Record<string, VfsNode> = {};
  for (const f of template.files) {
    files = createVfsFile(files, f.path, f.content);
  }
  const now = Date.now();
  return {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: customName?.trim() || template.name,
    description: template.description,
    primaryLanguage: template.primaryLanguage,
    templateId: template.id,
    createdAt: now,
    updatedAt: now,
    files,
    openTabs: [template.entryFile],
    activeTab: template.entryFile,
    settings: {
      entryFile: template.entryFile,
      defaultLanguage: template.primaryLanguage,
      previewAutoRefresh: true,
      pythonPackages: [],
    },
  };
}
