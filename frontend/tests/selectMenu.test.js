import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const selectMenu = await readFile(new URL('../src/components/SelectMenu.jsx', import.meta.url), 'utf8');
const taskModal = await readFile(new URL('../src/components/TaskModal.jsx', import.meta.url), 'utf8');

test('task form uses a branded custom listbox instead of native dropdown controls', () => {
  assert.match(taskModal, /<SelectMenu[\s\S]*label="Priority"/);
  assert.match(taskModal, /<SelectMenu[\s\S]*label="Time of day"/);
  assert.doesNotMatch(taskModal, /<select\b/);
  assert.match(selectMenu, /role="listbox"/);
  assert.match(selectMenu, /role="option"/);
});

test('custom dropdown supports selection, outside click, escape and keyboard navigation', () => {
  assert.match(selectMenu, /document\.addEventListener\('pointerdown'/);
  assert.match(selectMenu, /event\.key === 'Escape'/);
  assert.match(selectMenu, /event\.key === 'ArrowDown'/);
  assert.match(selectMenu, /event\.key === 'ArrowUp'/);
  assert.match(selectMenu, /event\.key === 'Home'/);
  assert.match(selectMenu, /event\.key === 'End'/);
  assert.match(selectMenu, /aria-expanded=\{open\}/);
  assert.match(selectMenu, /setOpenAbove\(spaceBelow < menuHeight && spaceAbove > spaceBelow\)/);
});
