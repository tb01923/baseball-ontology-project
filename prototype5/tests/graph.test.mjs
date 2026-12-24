import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeFormula, downstream, upstream, validateGraph } from '../ui/graph.mjs';

const graph = JSON.parse(readFileSync(new URL('../generated/graph.json', import.meta.url)));

test('formats model expressions without inventing their operands', () => {
  const obp = graph.nodes.find(node => node.id === 'OBP');
  assert.equal(describeFormula(obp.formula),
    '(Hits + Walks + Hit by Pitch) / (At Bats + Walks + Hit by Pitch + Sacrifice Flies)');
  const total = graph.nodes.find(node => node.id === 'TotalBases');
  assert.equal(describeFormula(total.formula), 'Singles + 2 × Doubles + 3 × Triples + 4 × Home Runs');
  const singles = graph.nodes.find(node => node.id === 'Singles');
  assert.throws(() => describeFormula({ ...singles.formula, outcomeProperty: undefined }), /outcome property/i);
});

test('finds downstream nodes without inventing an OPS link for sacrifice hits', () => {
  assert.deepEqual(downstream(graph, 'SacrificeHits'), []);
  assert.ok(downstream(graph, 'Singles').includes('OPS'));
});

test('traces modeled upstream edges without unmodeled context or unrelated branches', () => {
  const { nodes, edges } = upstream(graph, 'OPS');
  for (const id of ['Game', 'PlateAppearance', 'Singles', 'Hits', 'OBP', 'SLG']) {
    assert.ok(nodes.has(id), id);
  }
  assert.ok(!edges.some(edge => edge.source === 'PlateAppearanceEvent' && edge.target === 'Singles'));
  assert.ok(edges.some(edge => edge.source === 'Game' && edge.target === 'PlateAppearance'));
  assert.ok(!nodes.has('SacrificeHits'));
  assert.ok(!edges.some(edge => edge.target === 'SacrificeHits'));
});

test('upstream traversal terminates for a cycle and includes all reachable edges', () => {
  const cyclic = { edges: [
    { source: 'a', target: 'b' }, { source: 'b', target: 'a' },
    { source: 'c', target: 'a' },
  ] };
  const { nodes, edges } = upstream(cyclic, 'b');
  assert.deepEqual([...nodes].sort(), ['a', 'c']);
  assert.equal(edges.length, 3);
});

test('rejects invalid graph data and edges to missing nodes', () => {
  assert.throws(() => validateGraph({ nodes: [], edges: [] }), /nodes/i);
  assert.throws(() => validateGraph({ nodes: graph.nodes, edges: [
    { source: 'not-a-node', target: 'OPS', kind: 'formula' },
  ] }), /edge/i);
  const invalid = structuredClone(graph);
  delete invalid.nodes.find(node => node.id === 'OBP').formula.zeroDenominator;
  assert.throws(() => validateGraph(invalid), /denominator/i);
});

test('accepts nodes without optional formulas or dimensions', () => {
  const optional = structuredClone(graph);
  const singles = optional.nodes.find(node => node.id === 'Singles');
  delete singles.formula;
  singles.dimensions = [];
  assert.equal(validateGraph(optional), optional);
});

test('rejects malformed attribute enumeration data', () => {
  const invalid = structuredClone(graph);
  const event = invalid.nodes.find(node => node.id === 'PlateAppearanceEvent');
  event.attributes.find(attribute => attribute.label === 'Pitch type').allowedValues = [{ id: 'Slider' }];
  assert.throws(() => validateGraph(invalid), /allowed values/i);
});
