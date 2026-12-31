import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), '../src');

async function collectJsxFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectJsxFiles(path));
    else if (entry.isFile() && path.endsWith('.jsx')) files.push(path);
  }
  return files;
}

function importedNames(source) {
  const names = new Set();
  const declarations = source.matchAll(/^import\s+([^;]*?)\s+from\s+['"][^'"]+['"];?/gm);
  for (const [, clause] of declarations) {
    const trimmed = clause.trim();
    const namespace = trimmed.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
    if (namespace) names.add(namespace[1]);
    const named = trimmed.match(/\{([^}]+)\}/);
    if (named) {
      for (const item of named[1].split(',')) {
        const binding = item.trim().split(/\s+as\s+/).at(-1);
        if (binding) names.add(binding.trim());
      }
    }
    const defaultName = trimmed.match(/^([A-Za-z_$][\w$]*)/);
    if (defaultName && defaultName[1] !== 'type') names.add(defaultName[1]);
  }
  return names;
}

test('all capitalized JSX component and icon names are imported or locally declared', async () => {
  const files = await collectJsxFiles(sourceRoot);
  const problems = [];

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const knownNames = importedNames(source);
    for (const [, name] of source.matchAll(/\b(?:function|class|const|let)\s+([A-Z][A-Za-z0-9_$]*)/g)) {
      knownNames.add(name);
    }
    for (const [, name] of source.matchAll(/<([A-Z][A-Za-z0-9_$]*)\b/g)) {
      if (!knownNames.has(name)) problems.push(`${file}: ${name} is used in JSX but is not imported or declared`);
    }
  }

  assert.deepEqual(problems, [], problems.join('\n'));
});
