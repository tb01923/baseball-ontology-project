import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const chrome = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.json': 'application/json' };

function connect(url) {
  const socket = new WebSocket(url);
  let nextId = 0;
  const pending = new Map();
  const events = [];
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    } else {
      events.push(message);
    }
  });
  return new Promise((resolveConnection, reject) => {
    socket.addEventListener('error', reject, { once: true });
    socket.addEventListener('open', () => resolveConnection({
      events,
      close: () => socket.close(),
      send(method, params = {}) {
        const id = ++nextId;
        return new Promise((resolveRequest, rejectRequest) => {
          pending.set(id, { resolve: resolveRequest, reject: rejectRequest });
          socket.send(JSON.stringify({ id, method, params }));
        });
      },
    }), { once: true });
  });
}

test('real browser renders, navigates, zooms and reports missing graph data', async () => {
  let graphResponse = 'normal';
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const files = ['/ui/index.html', '/ui/style.css', '/ui/app.mjs', '/ui/graph.mjs', '/generated/graph.json'];
    if (!files.includes(path) || (graphResponse === 'missing' && path === '/generated/graph.json')) {
      res.writeHead(404).end('Not found'); return;
    }
    if (graphResponse === 'invalid' && path === '/generated/graph.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}'); return;
    }
    if (graphResponse === 'optional' && path === '/generated/graph.json') {
      const graph = JSON.parse(await readFile(join(root, path)));
      const singles = graph.nodes.find(node => node.id === 'Singles');
      delete singles.formula;
      singles.dimensions = [];
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(graph)); return;
    }
    try {
      const ext = path.slice(path.lastIndexOf('.'));
      res.writeHead(200, { 'Content-Type': mime[ext] }).end(await readFile(join(root, path)));
    } catch {
      res.writeHead(500).end('Unable to read test asset');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = `http://127.0.0.1:${server.address().port}`;
  const profile = await mkdtemp(join(tmpdir(), 'prototype5-browser-'));
  const browser = spawn(chrome, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let connection;
  try {
    let output = '';
    const endpoint = await new Promise((resolveEndpoint, reject) => {
      const timeout = setTimeout(() => reject(new Error('Chrome did not start')), 20000);
      browser.once('error', reject);
      browser.once('exit', code => reject(new Error(`Chrome exited: ${code}`)));
      browser.stderr.on('data', data => {
        output += data.toString();
        const match = output.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
        if (match) { clearTimeout(timeout); resolveEndpoint(match[1]); }
      });
    });
    const pages = await (await fetch(`http://127.0.0.1:${endpoint}/json/list`)).json();
    connection = await connect(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
    const send = connection.send;
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const read = async expression => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    };
    const waitFor = async expression => {
      for (let i = 0; i < 80; i++) {
        if (await read(expression)) return;
        await new Promise(resolveWait => setTimeout(resolveWait, 50));
      }
      throw new Error(`Timed out waiting for ${expression}`);
    };
    await send('Page.navigate', { url: `${address}/ui/index.html` });
    await waitFor("document.querySelectorAll('.node').length === 17");
    const document = await send('DOM.getDocument');
    const target = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '[data-id=\"SacrificeHits\"]' });
    await send('DOM.focus', { nodeId: target.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Sacrifice Hits'");
    const detail = await read("document.querySelector('#details').innerText");
    assert.match(detail, /COUNT\(Plate Appearance WHERE outcome = Sacrifice hit\)/);
    assert.match(detail, /None in this model/);
    assert.match(detail, /Pitching hand/);
    const eventNode = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '[data-id="PlateAppearanceEvent"]' });
    await send('DOM.focus', { nodeId: eventNode.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Plate Appearance Event'");
    const eventSummaries = await read("[...document.querySelectorAll('#details summary')].map(item => item.textContent)");
    assert.ok(eventSummaries.includes('Allowed values for Pitch outcome (6)'));
    assert.ok(eventSummaries.includes('Allowed values for Pitch type (14)'));
    assert.ok(eventSummaries.includes('Allowed values for Pitching hand (2)'));
    const summary = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '#details details summary' });
    await send('DOM.focus', { nodeId: summary.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("!!document.querySelector('#details details[open]')");
    assert.match(await read("document.querySelector('#details details[open]').innerText"), /Called strike/);
    const appearance = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '[data-id="PlateAppearance"]' });
    await send('DOM.focus', { nodeId: appearance.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Plate Appearance'");
    const appearanceSummaries = await read("[...document.querySelectorAll('#details summary')].map(item => item.textContent)");
    assert.ok(appearanceSummaries.includes('Allowed values for Batting side (2)'));
    assert.ok(appearanceSummaries.includes('Allowed values for Final outcome (16)'));
    await send('DOM.focus', { nodeId: target.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Sacrifice Hits'");
    if (process.env.P4_SCREENSHOT) {
      const screenshot = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(process.env.P4_SCREENSHOT, Buffer.from(screenshot.data, 'base64'));
    }
    const accessibility = await send('Accessibility.getFullAXTree');
    assert.ok(accessibility.nodes.some(node => node.name?.value === 'Sacrifice Hits, silver layer'));
    assert.ok(accessibility.nodes.some(node => node.name?.value === 'Zoom in'));
    const before = await read("document.querySelector('#graph').getAttribute('viewBox')");
    const zoom = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '#zoom-in' });
    await send('DOM.focus', { nodeId: zoom.nodeId });
    assert.equal(await read('document.activeElement.id'), 'zoom-in');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    assert.notEqual(await read("document.querySelector('#graph').getAttribute('viewBox')"), before);
    const zoomed = await read("document.querySelector('#graph').getAttribute('viewBox')");
    const pan = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '[aria-label="Pan right"]' });
    await send('DOM.focus', { nodeId: pan.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    assert.notEqual(await read("document.querySelector('#graph').getAttribute('viewBox')"), zoomed);
    const reset = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '#reset' });
    await send('DOM.focus', { nodeId: reset.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    const ops = await send('DOM.querySelector', { nodeId: document.root.nodeId, selector: '[data-id="OPS"]' });
    await send('DOM.focus', { nodeId: ops.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    assert.match(await read("document.querySelector('#details').innerText"), /OBP \+ SLG/);
    if (process.env.P4_OPS_SCREENSHOT) {
      const screenshot = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(process.env.P4_OPS_SCREENSHOT, Buffer.from(screenshot.data, 'base64'));
    }
    for (const [source, target] of [
      ['Game', 'PlateAppearance'], ['PlateAppearance', 'Singles'], ['Singles', 'Hits'],
      ['Hits', 'OBP'], ['OBP', 'OPS'],
    ]) {
      assert.equal(await read(`!!document.querySelector('.edge.highlight[data-source="${source}"][data-target="${target}"]')`),
        true, `${source} → ${target} should be highlighted`);
    }
    assert.equal(await read("!!document.querySelector('.edge.highlight[data-source=\"PlateAppearance\"][data-target=\"SacrificeHits\"]')"), false);
    assert.equal(await read("!!document.querySelector('.edge.highlight[data-source=\"PlateAppearanceEvent\"][data-target=\"Singles\"]')"), false);
    for (const id of ['Game', 'PlateAppearance', 'Singles']) {
      assert.equal(await read(`!!document.querySelector('.node.upstream[data-id="${id}"]')`), true, id);
    }
    const box = await send('DOM.getBoxModel', { nodeId: target.nodeId });
    const [left, top, right, , , bottom] = box.model.content;
    const point = { x: (left + right) / 2, y: (top + bottom) / 2 };
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Sacrifice Hits'");
    assert.equal(await read("!!document.querySelector('.edge.highlight[data-source=\"Game\"][data-target=\"PlateAppearance\"]')"), true);
    assert.equal(await read("!!document.querySelector('.edge.highlight[data-source=\"OBP\"][data-target=\"OPS\"]')"), false);
    for (const width of [320, 768, 1024, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      assert.equal(await read('document.documentElement.scrollWidth <= window.innerWidth'), true);
    }
    assert.equal(connection.events.filter(event => event.method === 'Runtime.exceptionThrown').length, 0);
    assert.equal(connection.events.filter(event => event.method === 'Log.entryAdded' && event.params.entry.level === 'error').length, 0);
    graphResponse = 'optional';
    await send('Page.navigate', { url: `${address}/ui/index.html` });
    await waitFor("document.querySelectorAll('.node').length === 17");
    const optionalNode = await send('DOM.querySelector', { nodeId: (await send('DOM.getDocument')).root.nodeId,
      selector: '[data-id="Singles"]' });
    await send('DOM.focus', { nodeId: optionalNode.nodeId });
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await waitFor("document.querySelector('#details h2')?.textContent === 'Singles'");
    graphResponse = 'missing';
    await send('Page.navigate', { url: `${address}/ui/index.html` });
    await waitFor("document.querySelector('#status').textContent.includes('Unable to load model')");
    assert.match(await read("document.querySelector('#status').textContent"), /HTTP 404/);
    graphResponse = 'invalid';
    await send('Page.navigate', { url: `${address}/ui/index.html` });
    await waitFor("document.querySelector('#status').textContent.includes('Unable to load model')");
    assert.match(await read("document.querySelector('#status').textContent"), /Invalid graph/);
  } finally {
    connection?.close();
    browser.kill('SIGTERM');
    if (browser.exitCode === null) await once(browser, 'exit');
    await new Promise(resolveClose => server.close(resolveClose));
    await rm(profile, { recursive: true, force: true });
  }
});
