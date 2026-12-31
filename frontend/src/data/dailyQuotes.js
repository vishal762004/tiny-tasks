const QUOTE_SOURCE_URL = 'https://raw.githubusercontent.com/gmalmeida/philosopher-quotes/main/data/quotes-en.jsonl';
const QUOTE_CACHE_KEY = 'tiny-tasks:daily-quotes:v3';
export const QUOTE_COUNT = 500;
let dailyQuotesLoadPromise;
const INSPIRATIONAL_CATEGORIES = new Set([
  'inspiring', 'uplifting', 'positive', 'courage', 'success', 'strength',
  'opportunity', 'confidence', 'dream', 'journey', 'wisdom', 'experience',
]);

// Offline starter collection: quotations from the CC-BY 4.0 Sagius philosopher corpus.
export const dailyQuotes = [
  { id: '28044', text: 'The important thing is not to stop questioning. Curiosity has its own reason for existing.', author: 'Albert Einstein', category: 'Learning' },
  { id: '28138', text: 'Only a life lived for others is a life worthwhile.', author: 'Albert Einstein', category: 'Experience' },
  { id: '48009', text: 'We are all in the gutter, but some of us are looking at the stars.', author: 'Oscar Wilde', category: 'Uplifting' },
  { id: '48273', text: 'The question is not what you look at, but what you see.', author: 'Henry David Thoreau', category: 'Learning' },
  { id: '48482', text: 'Never let the future disturb you. You will meet it, if you have to, with the same weapons of reason which today arm you against the present.', author: 'Marcus Aurelius', category: 'Opportunity' },
  { id: '50002', text: 'Whenever you find yourself on the side of the majority, it is time to reform (or pause and reflect).', author: 'Mark Twain', category: 'Courage' },
  { id: '50033', text: 'Knowing others is intelligence; knowing yourself is true wisdom. Mastering others is strength; mastering yourself is true power.', author: 'Lao Tzu', category: 'Learning' },
  { id: '60011', text: 'Treat people as if they were what they ought to be, and you help them become what they are capable of being.', author: 'Johann Wolfgang von Goethe', category: 'Confidence' },
  { id: '62467', text: 'Courage is resistance to fear, mastery of fear, not absence of fear.', author: 'Mark Twain', category: 'Courage' },
  { id: '62735', text: 'You have to grow from the inside out. None can teach you, none can make you spiritual. There is no other teacher but your own soul.', author: 'Swami Vivekananda', category: 'Learning' },
  { id: '66093', text: 'If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.', author: 'Henry David Thoreau', category: 'Dream' },
  { id: '68095', text: 'Believe that life is worth living and your belief will help create the fact.', author: 'William James', category: 'Positive' },
  { id: '68106', text: 'Correction does much, but encouragement does more.', author: 'Johann Wolfgang von Goethe', category: 'Courage' },
  { id: '70003', text: 'Experience is simply the name we give our mistakes.', author: 'Oscar Wilde', category: 'Learning' },
  { id: '82030', text: 'Do the difficult things while they are easy and do the great things while they are small. A journey of a thousand miles must begin with a single step.', author: 'Lao Tzu', category: 'Journey' },
  { id: '114080', text: 'He who has a why to live can bear almost any how.', author: 'Friedrich Nietzsche', category: 'Inspiring' },
  { id: '114093', text: 'As long as you live, keep learning how to live.', author: 'Seneca', category: 'Learning' },
  { id: '114238', text: 'True happiness comes from the joy of deeds well done, the zest of creating things new.', author: 'Antoine de Saint-Exupéry', category: 'Success' },
  { id: '114368', text: 'The unexamined life is not worth living.', author: 'Socrates', category: 'Experience' },
  { id: '114494', text: 'Knowing is not enough; we must apply. Willing is not enough; we must do.', author: 'Johann Wolfgang von Goethe', category: 'Learning' },
];

function decodeQuoteEntities(value) {
  return value
    .replace(/&#(?:x([0-9a-f]+)|(\d+));?/gi, (entity, hexadecimal, decimal) => {
      const codePoint = Number.parseInt(hexadecimal || decimal, hexadecimal ? 16 : 10);
      if (
        !Number.isInteger(codePoint)
        || codePoint <= 0
        || codePoint > 0x10FFFF
        || (codePoint >= 0xD800 && codePoint <= 0xDFFF)
      ) return entity;
      return String.fromCodePoint(codePoint);
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '\"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function normalizeQuote(row) {
  if (!row || typeof row.text !== 'string' || typeof row.author !== 'string') return null;
  let text = decodeQuoteEntities(row.text).trim().replace(/\s+/g, ' ');
  // Repair this known truncated source entry so the UI never shows a cut-off quotation.
  if (text === 'Faith is to believe what you do not see; the reward of this faith is to see what you') {
    text = 'Faith is to believe what you do not see; the reward of this faith is to see what you believe.';
  }
  const author = row.author.trim();
  if (text.length < 20 || text.length > 360 || !author) return null;
  const isKnownFaithQuote = text === 'Faith is to believe what you do not see; the reward of this faith is to see what you believe.';
  const sourceCategory = String(row.category || 'wisdom').replace(/([a-z])([A-Z])/g, '$1 $2');
  const category = isKnownFaithQuote ? 'Faith' : sourceCategory;
  return { id: String(row.id), text, author, category: category.charAt(0).toUpperCase() + category.slice(1) };
}

export function selectCollection(rows) {
  const normalized = rows.map(normalizeQuote).filter(Boolean);
  const unique = [...new Map(normalized.map((quote) => [quote.text.toLowerCase(), quote])).values()];
  const selected = unique.filter((quote) => INSPIRATIONAL_CATEGORIES.has(quote.category.toLowerCase().replace(/\s+/g, '')));
  const combined = [...selected, ...unique.filter((quote) => !selected.includes(quote))];
  return combined.slice(0, QUOTE_COUNT);
}

export function loadDailyQuotes() {
  if (dailyQuotesLoadPromise) return dailyQuotesLoadPromise;

  dailyQuotesLoadPromise = (async () => {
    try {
      const cached = JSON.parse(window.localStorage.getItem(QUOTE_CACHE_KEY) || 'null');
      if (Array.isArray(cached) && cached.length === QUOTE_COUNT) {
        // Always normalize cached entries too: earlier cache versions could contain
        // encoded spaces or the known truncated faith quotation.
        const normalizedCache = selectCollection(cached);
        if (normalizedCache.length === QUOTE_COUNT) return normalizedCache;
      }
    } catch {
      // Continue to the bundled offline collection or source download.
    }

    try {
      const response = await fetch(QUOTE_SOURCE_URL, { cache: 'force-cache', credentials: 'omit' });
      if (!response.ok) throw new Error(`Quote source returned ${response.status}.`);
      const lines = (await response.text()).split(/\r?\n/);
      const rows = lines.filter(Boolean).map((line) => JSON.parse(line));
      const collection = selectCollection(rows);
      if (collection.length < QUOTE_COUNT) {
        throw new Error(`The source did not provide ${QUOTE_COUNT} usable quotations.`);
      }
      try {
        window.localStorage.setItem(QUOTE_CACHE_KEY, JSON.stringify(collection));
      } catch {
        // Keep the downloaded collection available for the current session.
      }
      return collection;
    } catch {
      return dailyQuotes;
    }
  })();

  return dailyQuotesLoadPromise;
}

export function getDailyQuote(date = new Date(), userId = 'guest', collection = dailyQuotes) {
  const selectedDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const dayNumber = Math.floor(Date.UTC(
    selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(),
  ) / 86_400_000);
  const quotes = Array.isArray(collection) && collection.length ? collection : dailyQuotes;
  // A stable UID-based offset personalizes the daily rotation. Advancing by one
  // index per local calendar day gives each account a different quote sequence.
  // The finite 500-item pool means absolute global uniqueness across all users
  // would require a shared server-side reservation service.
  const identity = String(userId || 'guest');
  let userHash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    userHash ^= identity.charCodeAt(index);
    userHash = Math.imul(userHash, 16777619);
  }
  const userOffset = (userHash >>> 0) % quotes.length;
  const index = ((dayNumber + userOffset) % quotes.length + quotes.length) % quotes.length;
  return quotes[index];
}
