import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanItemText, cleanName, cleanText, isValidTimezone, sortItems, todayIn, truncateIp } from '../src/logic.js';

test('cleanText trims, collapses spaces and removes control characters', () => {
  assert.equal(cleanText('  a \n\t b  '), 'a b');
  assert.equal(cleanText('a\u0000b'), 'a b');
  assert.throws(() => cleanText('   '), /1-200/);
  assert.throws(() => cleanText(null), /required/);
  assert.throws(() => cleanText('x'.repeat(201)));
  assert.equal(cleanText('x'.repeat(200)).length, 200);
});

test('names are 1-32 characters', () => {
  assert.equal(cleanName(' Anna '), 'Anna');
  assert.throws(() => cleanName('x'.repeat(33)), (e) => e.status === 400);
});

test('todayIn uses the given time zone', () => {
  const lateUtc = new Date('2026-06-30T22:30:00Z'); // already 1 July in Helsinki (UTC+3)
  assert.equal(todayIn('Europe/Helsinki', lateUtc), '2026-07-01');
  assert.equal(todayIn('UTC', lateUtc), '2026-06-30');
  assert.ok(isValidTimezone('Europe/Helsinki'));
  assert.ok(!isValidTimezone('Nowhere/City'));
});

// EXAMPLE FEATURE
test('items: open first, newest first', () => {
  const sorted = sortItems([{ id: 1, done: 1 }, { id: 2, done: 0 }, { id: 3, done: 0 }]);
  assert.deepEqual(sorted.map((i) => i.id), [3, 2, 1]);
  assert.equal(cleanItemText(' Milk '), 'Milk');
  assert.throws(() => cleanItemText('x'.repeat(121)));
});

test('truncateIp keeps only the network part of an address', () => {
  assert.equal(truncateIp('203.0.113.77'), '203.0.113.0');
  assert.equal(truncateIp('::ffff:203.0.113.77'), '203.0.113.0');
  assert.equal(truncateIp('2001:db8:85a3:8d3:1319:8a2e:370:7348'), '2001:db8:85a3::');
  assert.equal(truncateIp('2001:db8::1'), '2001:db8:0::');
  assert.equal(truncateIp('::1'), '0:0:0::');
  for (const bad of ['unknown', '', 'fe80::1%eth0', '1.2.3', 'not:an:ip', '1::2::3', undefined]) assert.equal(truncateIp(bad), null, String(bad));
});
