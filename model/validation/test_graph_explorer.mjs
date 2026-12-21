import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../../src/ui/graph-explorer.js', import.meta.url), 'utf8');
const context = vm.createContext({});
vm.runInContext(`${source}\nglobalThis.helpers = { shortName, nodeLabel, graphData, edgePath, validReferences };`, context);
const { shortName, nodeLabel, graphData, edgePath, validReferences } = context.helpers;

const label = 'http://www.w3.org/2000/01/rdf-schema#label';

test('viewer functions remain small and use arrow syntax', () => {
  const functions = [...source.matchAll(/^const\s+(\w+)\s*=.*=>\s*\{[\s\S]*?^};/gm)];
  assert.ok(functions.length > 0);
  for (const match of functions) {
    assert.ok(match[0].split('\n').length <= 15, `${match[1]} exceeds 15 lines`);
  }
  assert.doesNotMatch(source, /^\s*(?:async\s+)?function\s+\w+\s*\(/m);
});

test('labels come from JSON labels or existing IRI components', () => {
  assert.equal(shortName('https://example.test/Player'), 'Player');
  assert.equal(shortName('http://www.w3.org/2000/01/rdf-schema#label'), 'label');
  assert.equal(nodeLabel({ id: 'https://example.test/A', literals: [{ predicate: label, value: 'A name' }] }), 'A name');
  assert.equal(nodeLabel({ id: 'https://example.test/B', literals: [] }), 'B');
});

test('all nodes and directed edges are copied without changing source data', () => {
  const model = {
    nodes: [{ id: 'a', literals: [] }, { id: 'b', literals: [] }, { id: 'alone', literals: [] }],
    edges: [
      { subject: 'a', object: 'b', predicate: 'p', kind: 'asserted' },
      { subject: 'a', object: 'b', predicate: 'q', kind: 'asserted' },
      { subject: 'b', object: 'a', predicate: 'p', kind: 'domainRange' },
      { subject: 'a', object: 'a', predicate: 'p', kind: 'asserted' },
      { subject: 'a', object: 'a', predicate: 'q', kind: 'asserted' },
    ],
  };
  const original = JSON.stringify(model);
  const graph = graphData(model);
  assert.equal(graph.nodes.length, 3);
  assert.equal(graph.links.length, 5);
  assert.deepEqual(Array.from(graph.links, e => [e.source, e.target]), [['a', 'b'], ['a', 'b'], ['b', 'a'], ['a', 'a'], ['a', 'a']]);
  assert.equal(new Set(graph.links.slice(0, 3).map(e => e.lane)).size, 3);
  assert.equal(JSON.stringify(model), original);
});

test('edge paths distinguish parallel edges and include self-loops', () => {
  const a = { id: 'a', x: 0, y: 0 };
  const b = { id: 'b', x: 100, y: 0 };
  assert.notEqual(edgePath({ source: a, target: b, lane: -1 }), edgePath({ source: a, target: b, lane: 1 }));
  assert.match(edgePath({ source: a, target: a, lane: 0 }), /^M.*C/);
  assert.notEqual(edgePath({ source: a, target: a, loopIndex: 0 }), edgePath({ source: a, target: a, loopIndex: 1 }));
});

test('rejects duplicate node identities and dangling references', () => {
  assert.equal(validReferences({ nodes: [{ id: 'a' }, { id: 'b' }], edges: [{ subject: 'a', object: 'b' }] }), true);
  assert.equal(validReferences({ nodes: [{ id: 'a' }, { id: 'a' }], edges: [] }), false);
  assert.equal(validReferences({ nodes: [{ id: 'a' }], edges: [{ subject: 'a', object: 'b' }] }), false);
});
