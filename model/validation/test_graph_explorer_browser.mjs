import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const chrome = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const model = JSON.parse(readFileSync(join(root, 'model/generated/baseball-model.json'), 'utf8'));

const renderFixture = (change = () => {}) => {
  assert.ok(existsSync(chrome), 'Set CHROME_BIN to a Chrome executable for browser tests');
  const dir = mkdtempSync(join(tmpdir(), 'baseball-graph-explorer-'));
  try {
    for (const relative of [
      'src/ui/graph-explorer.html', 'src/ui/graph-explorer.css', 'src/ui/graph-explorer.js',
      'model/generated/baseball-model-json-companion.js', 'model/generated/baseball-schema-json-companion.js',
    ]) {
      mkdirSync(dirname(join(dir, relative)), { recursive: true });
      copyFileSync(join(root, relative), join(dir, relative));
    }
    change(dir);
    const result = spawnSync(chrome, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${join(dir, 'chrome-profile')}`, '--virtual-time-budget=15000',
      '--window-size=1280,800', '--dump-dom', pathToFileURL(join(dir, 'src/ui/graph-explorer.html')).href,
    ], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result.stdout;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test('direct-open Chrome renders the entire validated graph', () => {
  const html = renderFixture();
  assert.match(html, new RegExp(`${model.nodes.length} nodes · ${model.edges.length} relationships`));
  assert.equal((html.match(/class="node"/g) || []).length, model.nodes.length);
  assert.equal((html.match(/class="edge(?: projected)?"/g) || []).length, model.edges.length);
  assert.equal((html.match(/class="edge projected"/g) || []).length,
    model.edges.filter(edge => edge.kind === 'domainRange').length);
  assert.equal((html.match(/class="edge-label"/g) || []).length, model.edges.length);
  assert.doesNotMatch(html, /id="zoom-in"[^>]*disabled/);
});

test('schema-invalid companion shows validation failure without a graph', () => {
  const html = renderFixture(dir => {
    writeFileSync(join(dir, 'model/generated/baseball-model-json-companion.js'), 'window.EXPLORER_MODEL = null;\n');
  });
  assert.match(html, /id="status"[^>]*>validation failed<\/p>/);
  assert.doesNotMatch(html, /<svg /);
});

test('a missing companion reports a loading error without a graph', () => {
  const html = renderFixture(dir => {
    rmSync(join(dir, 'model/generated/baseball-schema-json-companion.js'));
  });
  assert.match(html, /Unable to load graph files or required libraries/);
  assert.doesNotMatch(html, /<svg /);
});

test('a blocked viewer script reports a local-file access error', () => {
  const html = renderFixture(dir => {
    rmSync(join(dir, 'src/ui/graph-explorer.js'));
  });
  assert.match(html, /Unable to load the viewer.*local file access/);
  assert.doesNotMatch(html, /<svg /);
});

test('an unavailable browser library reports a loading error', () => {
  const html = renderFixture(dir => {
    const page = join(dir, 'src/ui/graph-explorer.html');
    const content = readFileSync(page, 'utf8');
    writeFileSync(page, content.replace(
      'https://cdnjs.cloudflare.com/ajax/libs/ajv/8.17.1/ajv7.bundle.min.js',
      'file:///missing-graph-explorer-validator.js',
    ));
  });
  assert.match(html, /Unable to load graph files or required libraries/);
  assert.doesNotMatch(html, /<svg /);
});

test('a schema-valid graph with a dangling edge fails before rendering', () => {
  const html = renderFixture(dir => {
    const broken = structuredClone(model);
    broken.nodes = broken.nodes.filter(node => node.id !== broken.edges[0].subject);
    writeFileSync(join(dir, 'model/generated/baseball-model-json-companion.js'),
      `window.EXPLORER_MODEL = ${JSON.stringify(broken)};\n`);
  });
  assert.match(html, /id="status"[^>]*>validation failed<\/p>/);
  assert.doesNotMatch(html, /<svg /);
});

test('labels are rendered as text rather than markup', () => {
  const html = renderFixture(dir => {
    const labeled = structuredClone(model);
    labeled.nodes[0].literals.unshift({
      predicate: 'http://www.w3.org/2000/01/rdf-schema#label',
      value: '<img src=x onerror=alert(1)>',
    });
    writeFileSync(join(dir, 'model/generated/baseball-model-json-companion.js'),
      `window.EXPLORER_MODEL = ${JSON.stringify(labeled)};\n`);
  });
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src="x"/);
});
