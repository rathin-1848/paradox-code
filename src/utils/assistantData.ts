export interface AssistantTopic {
  id: string;
  category: 'Syntax' | 'Errors' | 'Snippets' | 'Algorithms' | 'Tips';
  language: string;
  title: string;
  summary: string;
  code?: string;
}

export const ASSISTANT_TOPICS: AssistantTopic[] = [
  {
    id: 'py-syntax',
    category: 'Syntax',
    language: 'Python',
    title: 'Python Essentials Cheat Sheet',
    summary: 'Variables, list comprehensions, functions, and formatted f-strings.',
    code: `# List comprehension & f-string
squares = [n * n for n in range(1, 6)]
print(f"Squares: {squares}")

def average(nums: list[float]) -> float:
    return sum(nums) / len(nums) if nums else 0.0`,
  },
  {
    id: 'js-async',
    category: 'Syntax',
    language: 'JavaScript / TS',
    title: 'Array Methods & Async/Await',
    summary: 'Modern map/filter/reduce and Promise handling inside Web Workers.',
    code: `const items = [10, 20, 30, 40];
const filtered = items.filter((n) => n >= 20).map((n) => n * 2);
console.log(filtered);`,
  },
  {
    id: 'cpp-basics',
    category: 'Syntax',
    language: 'C / C++',
    title: 'C & C++ Standard I/O',
    summary: 'Supported headers in Paradox Code: <stdio.h>, <iostream>, <cmath>, <cstring>.',
    code: `#include <iostream>
using namespace std;

int main() {
    int n = 5;
    cout << "Sum 1..n = " << (n * (n + 1)) / 2 << endl;
    return 0;
}`,
  },
  {
    id: 'sql-crud',
    category: 'Syntax',
    language: 'SQL',
    title: 'SQLite CRUD & Aggregation',
    summary: 'Create tables, insert rows, filter with WHERE, and aggregate with COUNT/AVG.',
    code: `CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, role TEXT);
INSERT INTO users (name, role) VALUES ('Aria', 'Engineer'), ('Devon', 'Designer');
SELECT role, COUNT(*) AS total FROM users GROUP BY role;`,
  },
  {
    id: 'err-indentation',
    category: 'Errors',
    language: 'Python',
    title: 'IndentationError & TabError',
    summary:
      'Occurs when a block after ":" is not indented or when spaces and tabs are mixed. Use 4 spaces consistently.',
  },
  {
    id: 'err-syntax-js',
    category: 'Errors',
    language: 'JavaScript / TS',
    title: 'Unexpected Token / Unterminated String',
    summary:
      'Check for missing closing quotes, unclosed braces "{ }", or a missing comma inside object literals.',
  },
  {
    id: 'err-zero-div',
    category: 'Errors',
    language: 'All',
    title: 'ZeroDivisionError / NaN',
    summary:
      'Always validate that the denominator is non-zero before performing "/" or "%" operations.',
  },
  {
    id: 'algo-binary-search',
    category: 'Algorithms',
    language: 'Python',
    title: 'Binary Search (O(log n))',
    summary: 'Fast lookup in a sorted list.',
    code: `def binary_search(arr: list[int], target: int) -> int:
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
  },
  {
    id: 'algo-quicksort',
    category: 'Algorithms',
    language: 'JavaScript',
    title: 'Quicksort Implementation',
    summary: 'Recursive divide-and-conquer sorting algorithm.',
    code: `function quickSort(arr) {
  if (arr.length <= 1) return arr;
  const pivot = arr[Math.floor(arr.length / 2)];
  const left = arr.filter((x) => x < pivot);
  const mid = arr.filter((x) => x === pivot);
  const right = arr.filter((x) => x > pivot);
  return [...quickSort(left), ...mid, ...quickSort(right)];
}
console.log(quickSort([9, 3, 7, 1, 5]));`,
  },
  {
    id: 'tip-shortcuts',
    category: 'Tips',
    language: 'IDE',
    title: 'Essential Paradox Code Shortcuts',
    summary:
      'Ctrl+Enter runs the active file, Ctrl+P quick-opens files, Ctrl+Shift+P opens the Command Palette, and Shift+Alt+F formats supported code.',
  },
];
