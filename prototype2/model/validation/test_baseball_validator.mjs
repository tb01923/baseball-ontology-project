import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateProjection } from './baseball_validator.mjs';

const model = JSON.parse(await readFile(new URL('../generated/baseball-model.json', import.meta.url)));
const schema = JSON.parse(await readFile(new URL('../generated/baseball-schema.json', import.meta.url)));
const bb = 'https://baseball-ontology-project.com/ontology/v1/';

function checkFailure(document, expected) {
  const result = validateProjection(document, schema);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), expected);
}

test('the generated projection passes its generated schema and graph rules', () => {
  assert.deepEqual(validateProjection(model, schema), { valid: true, errors: [] });
});

test('invalid structure and unknown ontology terms fail with useful paths', () => {
  const missing = structuredClone(model);
  delete missing.nodes;
  checkFailure(missing, /nodes.*required/);
  const unknown = structuredClone(model);
  unknown.nodes[0].id = `${bb}notDefined`;
  checkFailure(unknown, /nodes\/0\/id.*enum/);
});

test('dangling edges and duplicate node identities fail', () => {
  const missing = structuredClone(model);
  missing.nodes = missing.nodes.filter(n => n.id !== `${bb}single`);
  checkFailure(missing, /edge.*unknown node/);
  const duplicate = structuredClone(model);
  duplicate.nodes.push({ ...duplicate.nodes.find(node => node.literals.length), literals: [] });
  checkFailure(duplicate, /duplicate node/);
});

test('metric-input cycles fail but inverse ontology relationships may cycle', () => {
  const cyclic = structuredClone(model);
  cyclic.edges.push({
    subject: `${bb}SinglesCount`, predicate: `${bb}hasCountInput`,
    object: `${bb}Hits`, kind: 'asserted',
  });
  checkFailure(cyclic, /lineage cycle/);
  const inverse = structuredClone(model);
  inverse.edges.push({
    subject: `${bb}batterIn`, predicate: 'http://www.w3.org/2002/07/owl#inverseOf',
    object: `${bb}batter`, kind: 'asserted',
  });
  assert.deepEqual(validateProjection(inverse, schema), { valid: true, errors: [] });
});

test('malformed structured calculations fail rather than losing meaning', () => {
  for (const [subject, predicate, expected] of [
    ['SinglesCount', 'countsOutcome', /count.*outcome/i],
    ['Hits', 'operand', /sum.*operand/i],
    ['SluggingPercentage', 'denominator', /ratio.*denominator/i],
  ]) {
    const invalid = structuredClone(model);
    invalid.edges = invalid.edges.filter(edge => !(edge.subject === bb + subject
      && edge.predicate === bb + predicate && edge.kind === 'asserted'));
    checkFailure(invalid, expected);
  }
  const missingWeight = structuredClone(model);
  missingWeight.nodes.find(node => node.id === bb + 'DoubleBasesTerm').literals =
    missingWeight.nodes.find(node => node.id === bb + 'DoubleBasesTerm').literals
      .filter(literal => literal.predicate !== bb + 'weight');
  checkFailure(missingWeight, /weight/i);
});

test('structured expression cycles are rejected', () => {
  const cyclic = structuredClone(model);
  cyclic.edges.push({ subject: bb + 'DoubleBasesTerm', predicate: bb + 'operand',
    object: bb + 'TotalBases', kind: 'asserted' });
  checkFailure(cyclic, /cycle|weighted.*operand/i);
});

test('aggregate lineage cannot contradict structured operands', () => {
  const invalid = structuredClone(model);
  invalid.edges = invalid.edges.filter(edge => !(edge.subject === bb + 'TotalBases'
    && edge.predicate === bb + 'hasCountInput' && edge.object === bb + 'DoublesCount'));
  checkFailure(invalid, /lineage.*operand/i);
});

test('display projections require supporting domain and range declarations', () => {
  const bogus = structuredClone(model);
  const display = bogus.edges.find(e => e.kind === 'domainRange' && e.object !== `${bb}Player`);
  display.object = `${bb}Player`;
  checkFailure(bogus, /domainRange.*declarations/);
});

test('unsupported schema keywords fail instead of being silently ignored', () => {
  const unsupported = structuredClone(schema);
  unsupported.properties.nodes.contains = { const: 'not-supported' };
  const result = validateProjection(model, unsupported);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /unsupported schema keyword.*contains/);
});

test('malformed schemas are reported instead of throwing', () => {
  const invalid = structuredClone(schema);
  invalid.properties.nodes.items.properties.id.enum = 'not-an-array';
  const result = validateProjection(model, invalid);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /schema.*enum.*array/);
  const incomplete = { $schema: 'http://json-schema.org/draft-07/schema#', 'x-lineagePredicates': [] };
  assert.equal(validateProjection({}, incomplete).valid, false);
});

test('literal datatypes, unexpected properties, and negative counts are rejected', () => {
  const invalid = structuredClone(model);
  invalid.extra = true;
  invalid.omittedBlankNodeStatements = -1;
  const literal = invalid.nodes.flatMap(node => node.literals).find(item => item.datatype);
  literal.datatype = 'not-an-iri';
  const result = validateProjection(invalid, schema);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /additional property/);
  assert.match(result.errors.join('\n'), /below minimum/);
  assert.match(result.errors.join('\n'), /invalid pattern/);
});

test('the validator module can be imported without local or Node module dependencies', async () => {
  const source = await readFile(new URL('./baseball_validator.mjs', import.meta.url));
  const module = await import(`data:text/javascript;base64,${source.toString('base64')}`);
  assert.deepEqual(module.validateProjection(model, schema), { valid: true, errors: [] });
});

test('the browser module runs with no Node globals in an isolated module context', () => {
  const script = `
    import { readFile } from 'node:fs/promises';
    import vm from 'node:vm';
    const [modulePath, modelPath, schemaPath] = process.argv.slice(1);
    const source = await readFile(modulePath, 'utf8');
    const model = JSON.parse(await readFile(modelPath, 'utf8'));
    const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
    const context = vm.createContext({});
    const module = new vm.SourceTextModule(source, { context });
    await module.link(() => { throw new Error('Unexpected dependency'); });
    await module.evaluate();
    if (!module.namespace.validateProjection(model, schema).valid) throw new Error('Invalid projection');
    if (vm.runInContext('typeof process + ":" + typeof require', context) !== 'undefined:undefined') {
      throw new Error('Node globals leaked into module context');
    }
  `;
  const result = spawnSync(process.execPath, [
    '--experimental-vm-modules', '--input-type=module', '-e', script,
    fileURLToPath(new URL('./baseball_validator.mjs', import.meta.url)),
    fileURLToPath(new URL('../generated/baseball-model.json', import.meta.url)),
    fileURLToPath(new URL('../generated/baseball-schema.json', import.meta.url)),
  ], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('the Node command validates generated files and reports invalid JSON', () => {
  const command = fileURLToPath(new URL('./validate_baseball.mjs', import.meta.url));
  const valid = spawnSync(process.execPath, [command], { encoding: 'utf8' });
  assert.equal(valid.status, 0, valid.stderr);
  const invalid = spawnSync(process.execPath, [
    command, fileURLToPath(import.meta.url),
    fileURLToPath(new URL('../generated/baseball-schema.json', import.meta.url)),
  ], { encoding: 'utf8' });
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Unable to load/);
});
