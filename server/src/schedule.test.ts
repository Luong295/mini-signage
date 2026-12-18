import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isActive, pickPlaylist } from './schedule.ts';

const at = (hhmm: string) => new Date(`2026-01-05T${hhmm}:00`);
const lunch = { name: 'lunch', start: '11:00', end: '14:00' };
const night = { name: 'night', start: '22:00', end: '06:00' };
const always: { name: string; start?: string; end?: string } = { name: 'default' };

test('daytime window: start inclusive, end exclusive', () => {
  assert.equal(isActive(lunch, at('10:59')), false);
  assert.equal(isActive(lunch, at('11:00')), true);
  assert.equal(isActive(lunch, at('13:59')), true);
  assert.equal(isActive(lunch, at('14:00')), false);
});

test('overnight window wraps midnight', () => {
  assert.equal(isActive(night, at('23:30')), true);
  assert.equal(isActive(night, at('05:59')), true);
  assert.equal(isActive(night, at('12:00')), false);
});

test('scheduled playlist beats always-on, falls back outside window', () => {
  const list = [always, lunch, night];
  assert.equal(pickPlaylist(list, at('12:00'))?.name, 'lunch');
  assert.equal(pickPlaylist(list, at('09:00'))?.name, 'default');
  assert.equal(pickPlaylist([lunch], at('09:00')), undefined);
});
