// Runs after `npm run build:web` (npm's postbuild:web hook).
//
// Gives every web deploy a unique build id and writes it in two places:
//   1. dist/index.html  -> <meta name="aarambh-build" content="<id>">
//      The id of the build the user's open tab is actually running.
//   2. dist/version.json -> {"build":"<id>"}
//      The id of the build that is live on the server right now
//      (served with Cache-Control: no-store, see public/_headers).
// The web app compares the two (src/components/UpdateBanner.web.js) and shows an
// "Update" button when a newer deploy is live than the one in the open tab.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const META = 'aarambh-build';

function makeBuildId() {
  let sha = '';
  try {
    sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    // not a git checkout (e.g. some CI images) — the timestamp alone is unique enough
  }
  return [Date.now().toString(36), sha].filter(Boolean).join('-');
}

// Insert (or replace) the build meta tag right after <head>.
function stampHtml(html, id) {
  const tag = `<meta name="${META}" content="${id}" />`;
  const existing = new RegExp(`<meta name="${META}"[^>]*>`);
  if (existing.test(html)) return html.replace(existing, tag);
  if (!/<head[^>]*>/i.test(html)) throw new Error('stamp-build: no <head> in index.html');
  return html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${tag}`);
}

function main() {
  const dist = path.join(__dirname, '..', 'dist');
  const indexPath = path.join(dist, 'index.html');
  if (!fs.existsSync(indexPath)) throw new Error(`stamp-build: ${indexPath} not found — run expo export first`);

  const id = makeBuildId();
  fs.writeFileSync(indexPath, stampHtml(fs.readFileSync(indexPath, 'utf8'), id));
  fs.writeFileSync(path.join(dist, 'version.json'), JSON.stringify({ build: id }) + '\n');
  console.log(`stamp-build: build id ${id}`);
}

module.exports = { stampHtml, META };

if (require.main === module) main();
