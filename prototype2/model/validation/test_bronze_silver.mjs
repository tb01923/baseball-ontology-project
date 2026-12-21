import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../../src/ui/bronze-silver-data.js', import.meta.url), 'utf8');
const viewer = await readFile(new URL('../../src/ui/bronze-silver.js', import.meta.url), 'utf8');
const model = JSON.parse(await readFile(new URL('../generated/baseball-model.json', import.meta.url)));
const context = vm.createContext({});
vm.runInContext(`${source}\nglobalThis.selectBronzeSilver = selectBronzeSilver;`, context);
const select = context.selectBronzeSilver;
const bb = 'https://baseball-ontology-project.com/ontology/v1/';

test('selects bronze context and reusable counts without outcome or OBP nodes', () => {
  const graph = select(model);
  const ids = new Set(graph.nodes.map(node => node.id));
  for (const id of ['PlateAppearance', 'HalfInning', 'Game', 'Team', 'Player',
    'SinglesCount', 'WalksCount', 'Hits', 'TotalBases', 'AtBats']) {
    assert.ok(ids.has(bb + id), `missing ${id}`);
  }
  for (const id of ['PlateAppearanceOutcome', 'single', 'walk', 'TimesOnBase', 'OBPDenominator',
    'Pitch', 'OPS', 'OPSAgainst', 'OnBasePercentage', 'SluggingPercentage']) {
    assert.ok(!ids.has(bb + id), `unexpected ${id}`);
  }
  assert.equal(graph.nodes.filter(node => node.types.includes(bb + 'CountDefinition')).length,
    model.nodes.filter(node => node.types.includes(bb + 'CountDefinition')).length);
  assert.ok(graph.links.every(link => ids.has(link.source) && ids.has(link.target)));
});

test('preserves lineage semantics while presenting contributions left to right', () => {
  const graph = select(model);
  const link = graph.links.find(edge => edge.subject === bb + 'Hits'
    && edge.predicate === bb + 'hasCountInput' && edge.object === bb + 'SinglesCount');
  assert.ok(link);
  assert.equal(link.source, bb + 'SinglesCount');
  assert.equal(link.target, bb + 'Hits');
  assert.equal(link.kind, 'asserted');
  const outcome = graph.links.find(edge => edge.source === bb + 'PlateAppearance'
    && edge.target === bb + 'SinglesCount');
  assert.equal(outcome.kind, 'explanatory');
  assert.deepEqual(Array.from(outcome.outcomes), [bb + 'single']);
  const walks = graph.links.filter(edge => edge.source === bb + 'PlateAppearance'
    && edge.target === bb + 'WalksCount');
  assert.equal(walks.length, 1);
  assert.deepEqual(new Set(walks[0].outcomes), new Set([bb + 'walk', bb + 'intentionalWalk']));
});

test('explanatory links require both a projected outcome relationship and an asserted count link', () => {
  const copy = structuredClone(model);
  copy.edges = copy.edges.filter(edge => !(edge.kind === 'domainRange'
    && edge.subject === bb + 'PlateAppearance' && edge.predicate === bb + 'hasOutcome'));
  assert.ok(!select(copy).links.some(edge => edge.kind === 'explanatory'));
  const missingCount = structuredClone(model);
  missingCount.edges = missingCount.edges.filter(edge => !(edge.subject === bb + 'SinglesCount'
    && edge.predicate === bb + 'countsOutcome'));
  assert.ok(!select(missingCount).links.some(edge => edge.kind === 'explanatory'
    && edge.target === bb + 'SinglesCount'));
});

test('reports missing context without inventing relationships', () => {
  const graph = select(model);
  for (const property of ['inGame', 'battingTeam', 'fieldingTeam']) {
    assert.ok(graph.gaps.some(gap => gap.includes(property)), `missing gap for ${property}`);
    assert.ok(!graph.links.some(edge => edge.predicate === bb + property));
  }
  assert.ok(graph.links.some(edge => edge.predicate === bb + 'batter' && edge.kind === 'domainRange'));
  assert.ok(!graph.links.some(edge => edge.kind === 'type'));
});

test('does not mutate the source projection and rejects cyclic count lineage', () => {
  const copy = structuredClone(model);
  const before = JSON.stringify(copy);
  select(copy);
  assert.equal(JSON.stringify(copy), before);
  copy.edges.push({ subject: bb + 'SinglesCount', predicate: bb + 'hasCountInput',
    object: bb + 'Hits', kind: 'asserted' });
  assert.throws(() => select(copy), /cycle/i);
});

test('rejects cycles in structured expressions even without count-input edges', () => {
  const copy = structuredClone(model);
  copy.edges.push({ subject: bb + 'DoubleBasesTerm', predicate: bb + 'operand',
    object: bb + 'TotalBases', kind: 'asserted' });
  assert.throws(() => select(copy), /cycle/i);
});

test('preserves cycle validation when a cycle includes an additional hidden count', () => {
  const copy = structuredClone(model);
  copy.nodes.push({ id: bb + 'HiddenCount', types: [bb + 'CountDefinition'], literals: [] });
  copy.edges.push({ subject: bb + 'HiddenCount', predicate: bb + 'hasCountInput',
    object: bb + 'Hits', kind: 'asserted' });
  copy.edges.push({ subject: bb + 'Hits', predicate: bb + 'hasCountInput',
    object: bb + 'HiddenCount', kind: 'asserted' });
  assert.throws(() => select(copy), /cycle/i);
});

test('retains reusable count definitions outside the ontology namespace', () => {
  const copy = structuredClone(model);
  const id = 'https://example.test/AdditionalCount';
  copy.nodes.push({ id, types: [bb + 'CountDefinition'], literals: [] });
  assert.ok(select(copy).nodes.some(node => node.id === id));
});

test('new viewer functions use short const arrow declarations', () => {
  for (const code of [source, viewer]) {
    const functions = [...code.matchAll(/^const\s+(\w+)\s*=.*=>\s*\{[\s\S]*?^};/gm)];
    assert.ok(functions.length > 0);
    for (const match of functions) {
      assert.ok(match[0].split('\n').length <= 15, `${match[1]} exceeds 15 lines`);
    }
  }
});
