import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyQuotes, getDailyQuote, loadDailyQuotes, selectCollection, QUOTE_COUNT } from '../src/data/dailyQuotes.js';

test('quote pool is configured for 500 daily quotations and has attributed offline fallbacks', () => {
  assert.equal(QUOTE_COUNT, 500);
  assert.ok(dailyQuotes.length >= 20);
  assert.equal(new Set(dailyQuotes.map((quote) => quote.id)).size, dailyQuotes.length);
  for (const quote of dailyQuotes) {
    assert.ok(quote.text.trim().length > 20);
    assert.ok(quote.author.trim().length > 0);
    assert.ok(quote.category.trim().length > 0);
  }
});

test('the quote is stable throughout a local calendar day for the same user', () => {
  const morning = getDailyQuote(new Date(2026, 11, 12, 8, 0), 'user-a');
  const evening = getDailyQuote(new Date(2026, 11, 12, 22, 30), 'user-a');
  assert.equal(morning.id, evening.id);
});

test('the quote changes on the next day when a full 500-quote collection is loaded', () => {
  const collection = Array.from({ length: QUOTE_COUNT }, (_, index) => ({ id: String(index), text: `Verified quote number ${index} with enough words.`, author: `Author ${index}`, category: 'Wisdom' }));
  const today = getDailyQuote(new Date(2026, 11, 12, 12), 'user-a', collection);
  const tomorrow = getDailyQuote(new Date(2026, 11, 13, 12), 'user-a', collection);
  assert.notEqual(today.id, tomorrow.id);
});

test('different account identifiers shift the daily rotation', () => {
  const collection = Array.from({ length: QUOTE_COUNT }, (_, index) => ({ id: String(index), text: `Verified quote number ${index} with enough words.`, author: `Author ${index}`, category: 'Wisdom' }));
  assert.notEqual(
    getDailyQuote(new Date(2026, 11, 12), 'account-one', collection).id,
    getDailyQuote(new Date(2026, 11, 12), 'account-two', collection).id,
  );
});

test('source selection returns exactly 500 unique attributed quotations', () => {
  const rows = Array.from({ length: 600 }, (_, index) => ({
    id: index,
    text: `A sufficiently long quotation from a notable historical thinker, number ${index}.`,
    author: `Historical author ${index}`,
    category: index % 2 ? 'inspiring' : 'learning',
  }));
  const selected = selectCollection(rows);
  assert.equal(selected.length, QUOTE_COUNT);
  assert.equal(new Set(selected.map((quote) => quote.id)).size, QUOTE_COUNT);
});

test('an invalid Date does not break daily quote selection', () => {
  const quote = getDailyQuote(new Date(Number.NaN));
  assert.ok(dailyQuotes.some((item) => item.id === quote.id));
});

test('daily quote component displays one quote with a scroll-only text region', async () => {
  const { readFile } = await import('node:fs/promises');
  const component = await readFile(new URL('../src/components/DailyQuote.jsx', import.meta.url), 'utf8');
  assert.match(component, /Today's thought/);
  assert.match(component, /daily-quote-scroll/);
  assert.match(component, /daily-quote-author/);
  assert.doesNotMatch(component, /Keep this close|supporting|Save|favorite|Heart|Share2/);
  assert.match(component, /variant = 'mobile'/);
  assert.match(component, /isSidebar \? 'workspace-daily-quote-sidebar'/);
});


test('repairs the known truncated faith quotation before display', () => {
  const [quote] = selectCollection([{
    id: 'faith-quote',
    text: 'Faith is to believe what you do not see;&#x20;the reward of this faith is to see what you',
    author: 'Saint Augustine',
    category: 'Dream',
  }]);
  assert.equal(quote.text, 'Faith is to believe what you do not see; the reward of this faith is to see what you believe.');
  assert.equal(quote.category, 'Faith');
});


test('normalizes encoded spaces and repairs a stale quotation from local cache', async () => {
  const cached = Array.from({ length: QUOTE_COUNT - 1 }, (_, index) => ({
    id: `cached-${index}`,
    text: `A sufficiently long cached quotation number ${index} for this regression test.`,
    author: `Cached author ${index}`,
    category: 'Dream',
  }));
  cached.push({
    id: 'faith-quote-cached',
    text: 'Faith is to believe what you do not see;&#x20;the reward of this faith is to see what you',
    author: 'Saint Augustine',
    category: 'Dream',
  });

  const originalWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: () => JSON.stringify(cached),
      setItem: () => {},
    },
  };

  try {
    const quotes = await loadDailyQuotes();
    const faithQuote = quotes.find((quote) => quote.id === 'faith-quote-cached');
    assert.ok(faithQuote);
    assert.equal(
      faithQuote.text,
      'Faith is to believe what you do not see; the reward of this faith is to see what you believe.',
    );
    assert.equal(faithQuote.category, 'Faith');
    assert.equal(quotes.length, QUOTE_COUNT);
    assert.ok(quotes.every((quote) => !quote.text.includes('&#x20;')));
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});


test('daily quote layout scrolls only the quotation body and keeps heading and author fixed', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  const component = await readFile(new URL('../src/components/DailyQuote.jsx', import.meta.url), 'utf8');

  assert.doesNotMatch(css, /-webkit-line-clamp\s*:/);
  assert.doesNotMatch(css, /\.workspace-daily-quote blockquote\s*\{[^}]*overflow\s*:\s*hidden/s);
  assert.match(css, /\.workspace-daily-quote-scroll\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(component, /workspace-daily-quote-heading/);
  assert.match(component, /— \{quote\.author\}/);
});


test('bundled Marcus Aurelius opportunity quote contains its complete final clause', () => {
  const quote = dailyQuotes.find((item) => item.id === '48482');
  assert.ok(quote);
  assert.equal(
    quote.text,
    'Never let the future disturb you. You will meet it, if you have to, with the same weapons of reason which today arm you against the present.',
  );
});


test('sidebar daily quote uses a balanced editorial layout while keeping controls outside the scroll region', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  const component = await readFile(new URL('../src/components/DailyQuote.jsx', import.meta.url), 'utf8');

  assert.match(component, /workspace-daily-quote-heading/);
  assert.match(component, /workspace-daily-quote-scroll/);
  assert.match(component, /workspace-daily-quote-footer/);
  assert.match(css, /\.workspace-daily-quote-text\s*\{[^}]*margin-block:\s*auto/s);
  assert.match(css, /\.workspace-daily-quote-scroll\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(css, /\.workspace-daily-quote-footer\s*\{[^}]*border-top:/s);
  assert.match(css, /\.workspace-daily-quote-icon\s*\{/);
});
