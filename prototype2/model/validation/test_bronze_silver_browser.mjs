import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const chrome = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const exec = promisify(execFile);
const paths = [
  'src/ui/graph-explore-silver-bronze.html', 'src/ui/bronze-silver.css',
  'src/ui/bronze-silver-data.js', 'src/ui/bronze-silver.js',
  'model/generated/baseball-model-json-companion.js', 'model/generated/baseball-schema-json-companion.js',
];

const render = async (overrides = {}, script = '') => {
  const profile = await mkdtemp(join(tmpdir(), 'baseball-silver-browser-'));
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1);
    if (!paths.includes(path) || overrides[path] === null) { res.writeHead(404).end(); return; }
    try {
      let data = overrides[path] ?? await readFile(join(root, path), 'utf8');
      if (path.endsWith('.html')) data = data.replace('</body>', `<script>${script}</script></body>`);
      res.setHeader('Content-Type', path.endsWith('.html') ? 'text/html' : path.endsWith('.css') ? 'text/css' : 'text/javascript');
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}/src/ui/graph-explore-silver-bronze.html`;
    const result = await exec(chrome, ['--headless=new', '--disable-gpu', '--no-first-run',
      '--no-default-browser-check', `--user-data-dir=${profile}`, '--virtual-time-budget=15000',
      '--window-size=1280,800', '--dump-dom', url], { timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    return result.stdout;
  } finally {
    await new Promise(resolve => server.close(resolve));
    await rm(profile, { recursive: true, force: true });
  }
};

test('renders the focused graph and selects a node by keyboard', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    const node = document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/TotalBases"]');
    if (node) node.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
  });`);
  assert.match(html, /Total bases/);
  assert.match(html, /Formula \(structured ontology definition\)/);
  assert.match(html, /not specified in the projection/i);
  assert.match(html, /inGame/);
  assert.match(html, /data-id="https:\/\/baseball-ontology-project\.com\/ontology\/v1\/SinglesCount"/);
  for (const name of ['OPS', 'Pitch', 'PlateAppearanceOutcome', 'single', 'TimesOnBase', 'OBPDenominator']) {
    assert.ok(!html.includes(`data-id="https://baseball-ontology-project.com/ontology/v1/${name}"`));
  }
  assert.match(html, /Explanatory/);
  assert.doesNotMatch(html, /id="status"[^>]*>validation failed/);
});

test('invalid model and missing companion are reported without a graph', async () => {
  const companion = 'model/generated/baseball-model-json-companion.js';
  const invalid = await render({ [companion]: 'window.EXPLORER_MODEL = null;' });
  assert.match(invalid, /id="status"[^>]*>validation failed/);
  assert.doesNotMatch(invalid, /<svg/);
  const missing = await render({ [companion]: null });
  assert.match(missing, /Unable to load graph files or required libraries/);
  assert.doesNotMatch(missing, /<svg/);
});

test('navigation controls zoom, pan, and restore the graph', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    const root = document.querySelector('#graph svg > g');
    const result = document.createElement('output');
    document.getElementById('zoom-in').click();
    result.dataset.zoom = root.getAttribute('transform');
    document.getElementById('pan-right').click();
    result.dataset.pan = root.getAttribute('transform');
    document.getElementById('reset').click();
    result.dataset.reset = root.getAttribute('transform');
    document.body.append(result);
  });`);
  const output = html.match(/<output [^>]+><\/output>/)?.[0];
  assert.ok(output, 'navigation result is present');
  const zoom = output.match(/data-zoom="([^"]+)"/)?.[1];
  const pan = output.match(/data-pan="([^"]+)"/)?.[1];
  const reset = output.match(/data-reset="([^"]+)"/)?.[1];
  assert.match(zoom, /scale\(1\.3\)/);
  assert.notEqual(pan, zoom);
  assert.match(reset, /translate\(0,0\) scale\(1\)/);
});

test('at-bats appears below total bases while preserving the hits lineage', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    const node = name => document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/' + name + '"]');
    const result = document.createElement('output');
    result.dataset.bases = node('TotalBases').getAttribute('transform');
    result.dataset.atbats = node('AtBats').getAttribute('transform');
    const edge = [...document.querySelectorAll('path.edge')].find(item =>
      item.querySelector('title')?.textContent.includes('Hits → SinglesCount (hasCountInput)'));
    result.dataset.path = edge?.getAttribute('d') || '';
    document.body.append(result);
  });`);
  const output = html.match(/<output [^>]+><\/output>/)?.[0];
  assert.ok(output);
  const position = name => output.match(new RegExp(`data-${name}="translate\\(([-.0-9]+),([-.0-9]+)\\)"`));
  const bases = position('bases');
  const atbats = position('atbats');
  assert.ok(bases && atbats);
  assert.equal(Number(atbats[1]), Number(bases[1]));
  assert.ok(Number(atbats[2]) > Number(bases[2]));
  assert.match(output, /data-path="M[^"]+C[^"]+"/);
});

test('explanatory links and domain-range projections have distinct line styles', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    const result = document.createElement('output');
    for (const kind of ['asserted', 'domainRange', 'explanatory']) {
      result.dataset[kind] = getComputedStyle(document.querySelector('path.edge.' + kind)).strokeDasharray;
    }
    document.body.append(result);
  });`);
  const output = html.match(/<output [^>]+><\/output>/)?.[0];
  assert.ok(output, 'line style result is present');
  assert.match(output, /data-asserted="none"/);
  const projection = output.match(/data-domain-range="([^"]+)"/)?.[1];
  const explanatory = output.match(/data-explanatory="([^"]+)"/)?.[1];
  assert.ok(projection && projection !== 'none');
  assert.ok(explanatory && explanatory !== 'none');
  assert.notEqual(projection, explanatory);
});

test('a missing viewer script reports a loading error', async () => {
  const html = await render({ 'src/ui/bronze-silver.js': null });
  assert.match(html, /id="status"[^>]*>Unable to load graph files or required libraries/);
  assert.doesNotMatch(html, /<svg/);
});

test('plate appearance details show declared properties and possible outcome values', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/PlateAppearance"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /Declared properties/);
  assert.match(details, /hasOutcome/);
  assert.match(details, /hasOutcome : PlateAppearanceOutcome/);
  assert.match(details, /batter/);
  assert.match(details, /Possible outcome/);
  assert.match(details, /homeRun/);
  assert.match(details, /single/);
  assert.doesNotMatch(details, /hasPitch/);
});

test('count and aggregate details show outcome links, formulas, and visible lineage', async () => {
  const homeRuns = await render({}, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/HomeRunsCount"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const homeDetails = homeRuns.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(homeDetails);
  assert.match(homeDetails, /COUNT appearances with outcome homeRun/);
  assert.match(homeDetails, /Formula \(structured ontology definition\)/);
  assert.match(homeDetails, /COUNT\(PlateAppearance\[hasOutcome = homeRun\]\)/);
  assert.match(homeDetails, /Counted outcomes/);
  assert.match(homeDetails, /homeRun/);
  assert.match(homeDetails, /Contributes to/);
  assert.match(homeDetails, /Hits/);
  assert.match(homeDetails, /Total bases/);
  assert.doesNotMatch(homeDetails, /OBP/);
  const bases = await render({}, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/TotalBases"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const baseDetails = bases.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(baseDetails);
  assert.match(baseDetails, /SinglesCount \+ 2 \* DoublesCount/);
  assert.match(baseDetails, /2 \* DoublesCount/);
  const formula = baseDetails.match(/<h3>Formula \(descriptive\)<\/h3><ul>([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(formula);
  assert.equal((formula.match(/<li>/g) || []).length, 1);
  assert.doesNotMatch(formula, /outcome\.totalBases/);
  assert.match(baseDetails, /Count inputs/);
  assert.match(baseDetails, /Home runs/);
});

test('aggregate expressions show their model-defined count inputs', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/Hits"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /Formula \(structured ontology definition\)/);
  assert.match(details, /SinglesCount/);
  assert.match(details, /Count inputs/);
  assert.match(details, /Singles/);
  assert.match(details, /Home runs/);
});

test('a missing structured operand does not produce an invented formula', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  model.edges = model.edges.filter(edge => !(edge.subject.endsWith('/Hits')
    && edge.predicate.endsWith('/operand')));
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/Hits"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /Structured formula is unavailable/);
  assert.match(details, /SinglesCount \+ DoublesCount/);
});

test('structured formulas do not depend on descriptive text', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  const node = model.nodes.find(item => item.id.endsWith('/HomeRunsCount'));
  node.literals.find(item => item.predicate.endsWith('/formula')).value = 'Some other calculation';
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/HomeRunsCount"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /Some other calculation/);
  assert.match(details, /COUNT\(PlateAppearance\[hasOutcome = homeRun\]\)/);
});

test('structured count formula includes every linked walk outcome', async () => {
  const html = await render({}, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/WalksCount"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /COUNT\(PlateAppearance\[hasOutcome IN \(intentionalWalk, walk\)\]\)/);
});

test('count details list multiple outcomes and report missing formulas without inventing values', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  const node = model.nodes.find(item => item.id.endsWith('/WalksCount'));
  node.literals = node.literals.filter(item => !item.predicate.endsWith('/formula'));
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/WalksCount"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /No formula is specified in the projection/);
  assert.match(details, /intentionalWalk/);
  assert.match(details, /walk/);
});

test('missing outcome information is shown as unspecified', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  model.edges = model.edges.filter(edge => !(edge.predicate.endsWith('/countsOutcome')
    && edge.subject.endsWith('/HomeRunsCount')));
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/HomeRunsCount"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /No counted outcome links are specified in the projection/);
});

test('plate appearance details report when outcome choices lack projection support', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  model.edges = model.edges.filter(edge => !(edge.kind === 'domainRange'
    && edge.subject.endsWith('/PlateAppearance') && edge.predicate.endsWith('/hasOutcome')));
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/PlateAppearance"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  const details = html.match(/<div id="node-details">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(details);
  assert.match(details, /No outcome reference values are available through a projected hasOutcome relationship/);
});

test('model text is displayed as text, not markup', async () => {
  const model = JSON.parse(await readFile(join(root, 'model/generated/baseball-model.json'), 'utf8'));
  const node = model.nodes.find(item => item.id.endsWith('/TotalBases'));
  node.literals.find(item => item.predicate.endsWith('/formula')).value = '<img src=x onerror=alert(1)>';
  const html = await render({
    'model/generated/baseball-model-json-companion.js': `window.EXPLORER_MODEL = ${JSON.stringify(model)};`,
  }, `window.addEventListener('load', () => {
    document.querySelector('[data-id="https://baseball-ontology-project.com/ontology/v1/TotalBases"]')
      .dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });`);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src="x"/);
});
