const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const frontend = path.join(root, 'frontend');
const values = {};

for (const filename of ['.env.local', '.env.production', '.env.production.local']) {
  const fullPath = path.join(frontend, filename);
  if (!fs.existsSync(fullPath)) continue;
  const source = fs.readFileSync(fullPath, 'utf8');
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!match || match[1].startsWith('#')) continue;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith('VITE_FIREBASE_')) values[key] = value;
}

const required = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];
const missing = required.filter((key) => {
  const value = String(values[key] || '').trim();
  return !value || /^(PASTE_|YOUR_|REPLACE_ME|undefined|null)/i.test(value);
});

if (missing.length) {
  process.stderr.write(
    `Production Firebase configuration is incomplete: ${missing.join(', ')}.\n` +
    'Copy frontend/.env.production.example to frontend/.env.production.local and fill the exact values from Firebase Console → Project settings → Your apps → Tiny Tasks Web → Config.\n',
  );
  process.exit(1);
}

if (values.VITE_FIREBASE_PROJECT_ID !== 'tiny-tasks-production') {
  process.stderr.write('Refusing production mode: VITE_FIREBASE_PROJECT_ID must be tiny-tasks-production.\n');
  process.exit(1);
}

if (String(values.VITE_USE_FIREBASE_EMULATORS).toLowerCase() !== 'false') {
  process.stderr.write('Refusing production mode: set VITE_USE_FIREBASE_EMULATORS=false.\n');
  process.exit(1);
}

process.stdout.write('Production Firebase configuration is present and targets tiny-tasks-production.\n');
