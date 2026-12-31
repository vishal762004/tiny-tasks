import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDateOnly, getLocalDateString, isValidDateOnly } from '../src/utils/dateOnly.js';

test('local date string uses local calendar parts, not UTC conversion', () => {
  const sample = new Date(2026, 11, 11, 0, 15, 0);
  assert.equal(getLocalDateString(sample), '2026-12-11');
});

test('date-only validation accepts valid dates and leap days', () => {
  assert.equal(isValidDateOnly('2024-02-29'), true);
  assert.equal(isValidDateOnly('2026-12-11'), true);
});

test('date-only validation rejects impossible dates and malformed values', () => {
  assert.equal(isValidDateOnly('2025-02-29'), false);
  assert.equal(isValidDateOnly('2026-13-01'), false);
  assert.equal(isValidDateOnly('11-12-2026'), false);
});

test('date-only formatting returns a readable label for a valid date', () => {
  assert.ok(formatDateOnly('2026-12-11').length > 0);
  assert.equal(formatDateOnly('not-a-date'), 'not-a-date');
});


test('validates early years without JavaScript Date constructor year shifting', () => {
  assert.equal(isValidDateOnly('0001-01-01'), true);
  assert.equal(isValidDateOnly('0099-12-31'), true);
  assert.equal(isValidDateOnly('0000-01-01'), false);
});

test('rejects invalid Date instances when creating a local date string', () => {
  assert.throws(() => getLocalDateString(new Date(Number.NaN)), TypeError);
});

test('handles Gregorian century leap-year boundaries', () => {
  assert.equal(isValidDateOnly('1900-02-29'), false);
  assert.equal(isValidDateOnly('2000-02-29'), true);
  assert.equal(isValidDateOnly('2100-02-29'), false);
});
