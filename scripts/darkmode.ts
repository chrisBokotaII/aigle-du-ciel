import fs from 'fs';

const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

// bg-white -> bg-white dark:bg-slate-800
content = content.replace(/bg-white([^a-zA-Z0-9_-])/g, 'bg-white dark:bg-slate-800$1');

// text-slate-900 -> text-slate-900 dark:text-slate-100
content = content.replace(/text-slate-900([^a-zA-Z0-9_-])/g, 'text-slate-900 dark:text-slate-100$1');

// text-slate-800 -> text-slate-800 dark:text-slate-200
content = content.replace(/text-slate-800([^a-zA-Z0-9_-])/g, 'text-slate-800 dark:text-slate-200$1');

// text-slate-700 -> text-slate-700 dark:text-slate-300
content = content.replace(/text-slate-700([^a-zA-Z0-9_-])/g, 'text-slate-700 dark:text-slate-300$1');

// text-slate-600 -> text-slate-600 dark:text-slate-400
content = content.replace(/text-slate-600([^a-zA-Z0-9_-])/g, 'text-slate-600 dark:text-slate-400$1');

// bg-slate-50 -> bg-slate-50 dark:bg-slate-900\/50
content = content.replace(/bg-slate-50([^a-zA-Z0-9_-])/g, 'bg-slate-50 dark:bg-slate-900/50$1');

// bg-slate-100 -> bg-slate-100 dark:bg-slate-800\/50
content = content.replace(/bg-slate-100([^a-zA-Z0-9_-])/g, 'bg-slate-100 dark:bg-slate-800/50$1');

// border-slate-200 -> border-slate-200 dark:border-slate-700
content = content.replace(/border-slate-200([^a-zA-Z0-9_-])/g, 'border-slate-200 dark:border-slate-700$1');

// border-slate-100 -> border-slate-100 dark:border-slate-800
content = content.replace(/border-slate-100([^a-zA-Z0-9_-])/g, 'border-slate-100 dark:border-slate-800$1');

fs.writeFileSync(file, content, 'utf8');
console.log('Replacements done!');
