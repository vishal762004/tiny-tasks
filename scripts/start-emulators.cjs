const { existsSync } = require('node:fs');
const { spawn } = require('node:child_process');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const savedDataDirectory = '.emulator-data';
const exportMetadata = path.join(projectRoot, savedDataDirectory, 'firebase-export-metadata.json');

const args = [
  'firebase-tools',
  'emulators:start',
  '--project', 'demo-tiny-tasks',
  '--only', 'auth,firestore',
  `--export-on-exit=${savedDataDirectory}`,
];

if (existsSync(exportMetadata)) {
  args.push(`--import=${savedDataDirectory}`);
  process.stdout.write('Loading saved local Authentication and Firestore emulator data.\n');
} else {
  process.stdout.write('Starting a fresh local emulator. Its accounts and data will be saved when you stop this command with Ctrl+C.\n');
}

const executable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(executable, args, {
  cwd: projectRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

child.on('error', (error) => {
  process.stderr.write(`Unable to start Firebase emulators: ${error.message}\n`);
  process.exitCode = 1;
});

child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 0 : 1);
});
