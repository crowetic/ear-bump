import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('displayed version matches both lockfile entries and the newest dated changelog entry', () => {
  const { version } = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(lock.version, version);
  assert.equal(lock.packages[''].version, version);
  const headings = read('CHANGELOG.md').match(/^## .+$/gm) ?? [];
  assert.equal(headings[0], '## [Unreleased]');
  const latest = /^## \[([^\]]+)\] - \d{4}-\d{2}-\d{2}$/.exec(headings[1]);
  assert.equal(latest?.[1], version);
});
