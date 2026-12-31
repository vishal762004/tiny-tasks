const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function readJson(relativePath) {
  const absolutePath = path.join(root, relativePath);
  return JSON.parse(fs.readFileSync(absolutePath, 'utf8'));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function main() {
  const rootPackage = readJson('package.json');
  const frontendPackage = readJson('frontend/package.json');
  const lockfile = readJson('package-lock.json');
  const firebaseConfig = readJson('firebase.json');
  const firebaseRc = readJson('.firebaserc');
  const indexes = readJson('firestore.indexes.json');

  assert(rootPackage.version === frontendPackage.version, 'Root and frontend package versions must match.');
  assert(rootPackage.version === lockfile.version, 'package-lock.json must match the root package version.');
  assert(rootPackage.version === lockfile.packages[''].version, 'Lockfile root package metadata is out of date.');
  assert(rootPackage.version === lockfile.packages.frontend.version, 'Lockfile frontend metadata is out of date.');

  const hostingSites = Array.isArray(firebaseConfig.hosting)
    ? firebaseConfig.hosting
    : [firebaseConfig.hosting];
  const existingSite = hostingSites.find((site) => site.site === 'tiny-tasks-production');
  const preferredSite = hostingSites.find((site) => site.target === 'tinytasks');

  assert(existingSite, 'The existing tiny-tasks-production Hosting site must remain configured.');
  assert(preferredSite, 'The tinytasks Hosting target must be configured.');
  assert(existingSite.public === 'frontend/dist', 'The existing Hosting site must serve frontend/dist.');
  assert(preferredSite.public === 'frontend/dist', 'The preferred Hosting target must serve frontend/dist.');
  assert(
    firebaseRc.targets?.['tiny-tasks-production']?.hosting?.tinytasks?.includes('tinytasks'),
    'The tinytasks Hosting target must map to the tinytasks site in .firebaserc.',
  );
  assert(fs.existsSync(path.join(root, firebaseConfig.firestore.rules)), 'The configured Firestore rules file is missing.');
  assert(fs.existsSync(path.join(root, firebaseConfig.firestore.indexes)), 'The configured Firestore indexes file is missing.');
  assert(Array.isArray(indexes.indexes), 'Firestore indexes must contain an indexes array.');

  const reminderSource = fs.readFileSync(path.join(root, 'email-reminders/Code.gs'), 'utf8');
  assert(reminderSource.includes("APP_URL: 'https://tinytasks.web.app/'"), 'Email reminder links must use the preferred website address.');

  console.log(`Project configuration checks passed for Tiny Tasks ${rootPackage.version}.`);
}

try {
  main();
} catch (error) {
  console.error(`Project configuration check failed: ${error.message}`);
  process.exitCode = 1;
}
