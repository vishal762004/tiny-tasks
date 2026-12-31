import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const homePath = new URL('../src/routes/Home.jsx', import.meta.url);
const homeSource = await readFile(homePath, 'utf8');

test('workspace sidebar remains visible while the main page scrolls', () => {
  assert.match(homeSource, /sticky top-0 hidden h-\[100dvh\]/);
  assert.match(homeSource, /data-testid="workspace-sidebar"/);
});

test('workspace sidebar keeps the daily quote without repetitive focus copy', () => {
  assert.doesNotMatch(homeSource, /A gentler rhythm|Choose one useful next step/);
  assert.match(homeSource, /<DailyQuote userId=\{user\?\.id\} variant="sidebar" \/>/);
});


test('signed-in workspace header does not show public-page back or close controls', () => {
  assert.doesNotMatch(homeSource, /<BackButton/);
  assert.doesNotMatch(homeSource, /<CloseButton/);
  assert.match(homeSource, /data-testid="button-new-task"/);
  assert.match(homeSource, /data-testid="workspace-sidebar"/);
});

test('desktop sidebar has no internal scroll area so its brand stays pinned', async () => {
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(homeSource, /workspace-sidebar sticky top-0/);
  assert.match(homeSource, /workspace-sidebar sticky top-0[^>]*overflow-hidden[^>]*data-testid=\"workspace-sidebar\"/);
  assert.doesNotMatch(homeSource, /workspace-sidebar[^\n]*overflow-y-auto/);
  assert.match(css, /\.workspace-sidebar\s*\{\s*overflow:\s*hidden/s);
});

test('task view selection scrolls directly to the task list', () => {
  assert.match(homeSource, /function selectStatus\(nextStatus\)/);
  assert.match(homeSource, /taskListRef\.current\?\.scrollIntoView/);
  assert.match(homeSource, /data-testid="task-list-section"/);
});

test('completed history exposes a retry action after a failed read', () => {
  assert.match(homeSource, /onClick=\{loadActivity\}/);
  assert.match(homeSource, /Could not load completed tasks\./);
});

test('compact workspace header keeps primary actions usable on narrow screens', () => {
  assert.match(homeSource, /<span className="hidden sm:inline">New task<\/span>/);
  assert.match(homeSource, /workspace-header sticky top-0/);
});

test('daily quote remains visible on mobile layouts', () => {
  assert.match(homeSource, /className=\"mt-5 md:hidden\"[\s\S]*?<DailyQuote userId=\{user\?\.id\} variant="mobile" \/>/);
  assert.match(homeSource, /Your desk/);
});


test('workspace sidebar shows one personalized daily quote and no second quote card', async () => {
  const dailyQuote = await readFile(new URL('../src/components/DailyQuote.jsx', import.meta.url), 'utf8');
  assert.match(homeSource, /<DailyQuote userId=\{user\?\.id\} variant="sidebar" \/>/);
  assert.match(homeSource, /<DailyQuote userId=\{user\?\.id\} variant="mobile" \/>/);
  assert.doesNotMatch(homeSource, /MotivationBoard|Quick capture|button-sidebar-new-task|sidebar-quick-capture-heading/);
  assert.match(dailyQuote, /Today's thought/);
  assert.doesNotMatch(dailyQuote, /Keep this close|supporting/);
  assert.match(dailyQuote, /quote\.text/);
  assert.match(dailyQuote, /quote\.author/);
  assert.match(dailyQuote, /variant === 'sidebar'/);
});

test('Tiny Tasks brand stays pinned while only the main workspace scrolls', () => {
  assert.match(homeSource, /workspace-brand[^>]*data-testid="workspace-brand"/);
  assert.match(homeSource, /workspace-sidebar sticky top-0[^>]*overflow-hidden/);
  assert.match(homeSource, /flex h-full min-h-0 flex-col/);
  assert.doesNotMatch(homeSource, /workspace-sidebar[^\n]*overflow-y-auto/);
});
