const test = require('node:test');
const assert = require('node:assert');
const { stampHtml } = require('./stamp-build');

test('adds the build meta right after <head>', () => {
  const out = stampHtml('<html><head><title>x</title></head></html>', 'abc');
  assert.match(out, /<head>\n\s+<meta name="aarambh-build" content="abc" \/>\n?<title>/);
});

test('replaces an existing build meta instead of adding a second one', () => {
  const once = stampHtml('<html><head></head></html>', 'old');
  const twice = stampHtml(once, 'new');
  assert.equal((twice.match(/aarambh-build/g) || []).length, 1);
  assert.match(twice, /content="new"/);
});

test('fails loudly when there is no <head>', () => {
  assert.throws(() => stampHtml('<html></html>', 'x'));
});
