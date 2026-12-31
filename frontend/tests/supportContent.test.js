import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const publicHomeUrl = new URL('../src/routes/PublicHome.jsx', import.meta.url);
const supportComponentUrl = new URL('../src/components/HelpContactSection.jsx', import.meta.url);
const homeUrl = new URL('../src/routes/Home.jsx', import.meta.url);

 test('public homepage keeps existing navigation and adds About and Help & Contact sections', async () => {
  const source = await readFile(publicHomeUrl, 'utf8');
  assert.match(source, /href="#how-it-works"[\s\S]*?How it works/);
  assert.match(source, /href="#about"[\s\S]*?About/);
  assert.match(source, /href="#help-contact"[\s\S]*?Help & Contact/);
  assert.match(source, /id="about"/);
  assert.match(source, /<HelpContactSection user=\{user\} \/>/);
  assert.match(source, /href="#help-contact"/);
  assert.match(source, /sticky top-0 z-50/);
  assert.doesNotMatch(source, /<details className="relative lg:hidden">/);
});

test('About copy describes existing Tiny Tasks features without promising unfinished native-app features', async () => {
  const source = await readFile(publicHomeUrl, 'utf8');
  assert.match(source, /organise everyday responsibilities/);
  assert.match(source, /due dates and priorities/);
  assert.match(source, /completed work add up/);
  assert.doesNotMatch(source, /Android app is ready|Windows app is ready|unlimited offline sync/i);
});

test('Help & Contact displays the approved public contact details and safe support topics', async () => {
  const source = await readFile(supportComponentUrl, 'utf8');
  assert.match(source, /tinytasks\.notifications@gmail\.com/);
  assert.match(source, /\+91 76578 81959/);
  for (const topic of ['General question', 'Report a problem', 'Account or sign-in help', 'Suggest a feature', 'Privacy concern']) {
    assert.ok(source.includes(topic), `Missing support topic: ${topic}`);
  }
  assert.match(source, /passwords, one-time codes, verification links/);
});

test('support form makes the name optional and does not claim a mailto draft has been sent or stored', async () => {
  const source = await readFile(supportComponentUrl, 'utf8');
  assert.match(source, /Your name[\s\S]*?optional/);
  assert.match(source, /Your email app has not received or stored this message yet|Tiny Tasks has not received or stored this message yet/);
  assert.match(source, /does not save your message or send it automatically/);
  assert.match(source, /role="alert"/);
  assert.match(source, /role="status"/);
});

test('signed-in workspace exposes an icon-only Help & Contact action with an accessible name', async () => {
  const source = await readFile(homeUrl, 'utf8');
  assert.match(source, /aria-label="Help and contact"/);
  assert.match(source, /title="Help & Contact"/);
  assert.match(source, /data-testid="button-help-contact"/);
  assert.match(source, /CircleHelp/);
  assert.match(source, /navigate\('\/#help-contact'\)/);
  assert.doesNotMatch(source, /window\.location\.assign/);
});

test('public navigation stays visible while scrolling and does not use a navigation dropdown', async () => {
  const source = await readFile(publicHomeUrl, 'utf8');
  assert.match(source, /sticky top-0 z-50/);
  assert.match(source, /How it works[\s\S]*?About[\s\S]*?Help &amp; Contact/);
  assert.doesNotMatch(source, /<details className="relative lg:hidden">/);
});

test('daily quote card omits collection-count clutter while retaining attribution in the public footer', async () => {
  const quoteSource = await readFile(new URL('../src/components/DailyQuote.jsx', import.meta.url), 'utf8');
  const homeSource = await readFile(publicHomeUrl, 'utf8');
  assert.doesNotMatch(quoteSource, /500-quote collection|Offline starter set|Sagius/);
  assert.match(homeSource, /Quote source: Sagius · CC BY 4\.0/);
});
