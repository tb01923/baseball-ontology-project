const DRAFT = 'http://json-schema.org/draft-07/schema#';
const DOMAIN = 'http://www.w3.org/2000/01/rdf-schema#domain';
const RANGE = 'http://www.w3.org/2000/01/rdf-schema#range';
const OBJECT_PROPERTY = 'http://www.w3.org/2002/07/owl#ObjectProperty';
const KEYWORDS = new Set([
  '$schema', 'title', 'x-lineagePredicates', 'type', 'required', 'additionalProperties',
  'properties', 'items', 'uniqueItems', 'enum', 'const', 'pattern', 'minLength',
  'maxLength', 'minimum',
]);

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const pointer = (base, key) => `${base}/${String(key).replace(/~/g, '~0').replace(/\//g, '~1')}`;

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (isObject(value)) {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function schemaProblems(schema, path, errors) {
  if (!isObject(schema)) {
    errors.push(`${path}: schema must be an object`);
    return;
  }
  for (const key of Object.keys(schema)) {
    if (!KEYWORDS.has(key)) errors.push(`${path}: unsupported schema keyword '${key}'`);
  }
  if ('type' in schema && !['object', 'array', 'string', 'integer'].includes(schema.type)) {
    errors.push(`schema ${path}: unsupported type '${schema.type}'`);
  }
  if ('enum' in schema && (!Array.isArray(schema.enum) || !schema.enum.length)) {
    errors.push(`schema ${path}: enum must be a non-empty array`);
  }
  if ('required' in schema && (!Array.isArray(schema.required)
      || !schema.required.every(value => typeof value === 'string'))) {
    errors.push(`schema ${path}: required must be an array of strings`);
  }
  for (const key of ['additionalProperties', 'uniqueItems']) {
    if (key in schema && typeof schema[key] !== 'boolean') errors.push(`schema ${path}: ${key} must be boolean`);
  }
  for (const key of ['minimum', 'minLength', 'maxLength']) {
    if (key in schema && (!Number.isFinite(schema[key]) || schema[key] < 0)) {
      errors.push(`schema ${path}: ${key} must be a non-negative number`);
    }
  }
  if ('pattern' in schema) {
    if (typeof schema.pattern !== 'string') errors.push(`schema ${path}: pattern must be a string`);
    else try {
      new RegExp(schema.pattern);
    } catch (error) {
      errors.push(`${path}: invalid schema pattern: ${error.message}`);
    }
  }
  if ('properties' in schema) {
    if (!isObject(schema.properties)) errors.push(`${path}: schema properties must be an object`);
    else for (const [key, child] of Object.entries(schema.properties)) schemaProblems(child, pointer(path, key), errors);
  }
  if ('items' in schema) schemaProblems(schema.items, `${path}/items`, errors);
}

function validateValue(value, schema, path, errors) {
  const at = path || '/';
  const expected = schema.type;
  const correct = expected === undefined
    || (expected === 'object' && isObject(value))
    || (expected === 'array' && Array.isArray(value))
    || (expected === 'string' && typeof value === 'string')
    || (expected === 'integer' && Number.isInteger(value));
  if (!correct) {
    errors.push(`${at}: expected ${expected}`);
    return;
  }
  if ('const' in schema && canonical(value) !== canonical(schema.const)) errors.push(`${at}: does not match const`);
  if ('enum' in schema && !schema.enum.some(item => canonical(item) === canonical(value))) {
    errors.push(`${at}: not in enum`);
  }
  if (typeof value === 'string') {
    if ('minLength' in schema && [...value].length < schema.minLength) errors.push(`${at}: too short`);
    if ('maxLength' in schema && [...value].length > schema.maxLength) errors.push(`${at}: too long`);
    if ('pattern' in schema && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: invalid pattern`);
  }
  if (typeof value === 'number' && 'minimum' in schema && value < schema.minimum) errors.push(`${at}: below minimum`);
  if (Array.isArray(value)) {
    if (schema.uniqueItems && new Set(value.map(canonical)).size !== value.length) errors.push(`${at}: duplicate items`);
    if (schema.items) value.forEach((item, index) => validateValue(item, schema.items, pointer(path, index), errors));
  }
  if (isObject(value)) {
    for (const key of schema.required || []) {
      if (!Object.hasOwn(value, key)) errors.push(`${pointer(path, key)}: required property missing`);
    }
    for (const [key, item] of Object.entries(value)) {
      if (schema.properties && Object.hasOwn(schema.properties, key)) {
        validateValue(item, schema.properties[key], pointer(path, key), errors);
      } else if (schema.additionalProperties === false) {
        errors.push(`${pointer(path, key)}: additional property not allowed`);
      }
    }
  }
}

function expressionProblems(model, nodes, errors) {
  const bb = model.ontology;
  const types = ['PlateAppearanceCount', 'SumExpression', 'WeightedExpression', 'RatioExpression'];
  const hasType = (node, type) => node?.types.includes(bb + type);
  const targets = (node, property) => model.edges.filter(edge => edge.kind === 'asserted'
    && edge.subject === node.id && edge.predicate === bb + property).map(edge => edge.object);
  const expressions = targets_ => targets_.every(id => types.some(type => hasType(nodes.get(id), type)));
  for (const node of model.nodes) {
    if (hasType(node, 'PlateAppearanceCount')) {
      const outcomes = targets(node, 'countsOutcome');
      if (!outcomes.length || !outcomes.every(id => hasType(nodes.get(id), 'PlateAppearanceOutcome'))) {
        errors.push(`${node.id}: count requires valid outcome filters`);
      }
    }
    if (hasType(node, 'SumExpression')) {
      const operands = targets(node, 'operand');
      if (!operands.length || !expressions(operands)) errors.push(`${node.id}: sum requires valid operands`);
      if (hasType(node, 'CountDefinition')) {
        const refs = new Set(operands.flatMap(id => hasType(nodes.get(id), 'WeightedExpression')
          ? targets(nodes.get(id), 'operand') : [id]));
        const lineage = new Set(targets(node, 'hasCountInput'));
        if (refs.size !== lineage.size || [...refs].some(id => !lineage.has(id))) {
          errors.push(`${node.id}: count lineage does not match expression operands`);
        }
      }
    }
    if (hasType(node, 'WeightedExpression')) {
      const operands = targets(node, 'operand');
      const weights = node.literals.filter(literal => literal.predicate === bb + 'weight');
      if (operands.length !== 1 || !expressions(operands)) errors.push(`${node.id}: weighted expression requires one operand`);
      if (weights.length !== 1 || !/^\d+$/.test(weights[0].value)) errors.push(`${node.id}: invalid weight`);
    }
    if (hasType(node, 'RatioExpression')) {
      for (const property of ['numerator', 'denominator']) {
        const operands = targets(node, property);
        if (operands.length !== 1 || !expressions(operands)) errors.push(`${node.id}: ratio requires one ${property}`);
      }
    }
  }
}

function graphProblems(model, lineagePredicates, errors) {
  const nodes = new Map();
  for (const node of model.nodes) {
    if (nodes.has(node.id)) errors.push(`duplicate node '${node.id}'`);
    nodes.set(node.id, node);
  }
  const assertions = new Set(model.edges.filter(edge => edge.kind === 'asserted')
    .map(edge => canonical([edge.subject, edge.predicate, edge.object])));
  const lineage = new Map([...nodes.keys()].map(id => [id, []]));
  for (const [index, edge] of model.edges.entries()) {
    if (!nodes.has(edge.subject)) errors.push(`edge ${index}: unknown node '${edge.subject}'`);
    if (!nodes.has(edge.object)) errors.push(`edge ${index}: unknown node '${edge.object}'`);
    if (edge.kind === 'domainRange') {
      const property = nodes.get(edge.predicate);
      if (!property?.types.includes(OBJECT_PROPERTY)
          || !assertions.has(canonical([edge.predicate, DOMAIN, edge.subject]))
          || !assertions.has(canonical([edge.predicate, RANGE, edge.object]))) {
        errors.push(`edge ${index}: domainRange lacks supporting property, domain, and range declarations`);
      }
    }
    if (edge.kind === 'asserted' && lineagePredicates.has(edge.predicate) && lineage.has(edge.subject)) {
      lineage.get(edge.subject).push(edge.object);
    }
  }
  if (errors.length) return;
  expressionProblems(model, nodes, errors);
  const state = new Map();
  function visit(id, path) {
    state.set(id, 1);
    for (const next of lineage.get(id)) {
      if (state.get(next) === 1) errors.push(`lineage cycle: ${[...path, next].join(' -> ')}`);
      else if (!state.has(next)) visit(next, [...path, next]);
    }
    state.set(id, 2);
  }
  for (const id of nodes.keys()) if (!state.has(id)) visit(id, [id]);
}

// Supports the explicit Draft-07 subset emitted by baseball_projection.py, not arbitrary schemas.
export function validateProjection(model, schema) {
  const errors = [];
  schemaProblems(schema, '#', errors);
  if (!isObject(schema) || schema.$schema !== DRAFT) errors.push('schema: expected Draft-07');
  const required = ['format', 'ontology', 'omittedBlankNodeStatements', 'nodes', 'edges'];
  if (!isObject(schema?.properties) || !Array.isArray(schema.required)
      || !required.every(key => schema.required.includes(key) && isObject(schema.properties[key]))
      || schema.properties.nodes?.type !== 'array' || schema.properties.edges?.type !== 'array') {
    errors.push('schema: missing projection structure');
  }
  if (!Array.isArray(schema?.['x-lineagePredicates'])
      || !schema['x-lineagePredicates'].every(item => typeof item === 'string')) {
    errors.push('schema: x-lineagePredicates must be an array of IRIs');
  }
  if (errors.length) return { valid: false, errors };
  validateValue(model, schema, '', errors);
  if (!errors.length && (!isObject(model) || !Array.isArray(model.nodes) || !Array.isArray(model.edges)
      || !model.nodes.every(node => isObject(node) && typeof node.id === 'string'
        && Array.isArray(node.types) && node.types.every(type => typeof type === 'string'))
      || !model.edges.every(edge => isObject(edge) && typeof edge.subject === 'string'
        && typeof edge.predicate === 'string' && typeof edge.object === 'string'
        && ['asserted', 'domainRange'].includes(edge.kind)))) {
    errors.push('model: missing required graph structure');
  }
  if (!errors.length) graphProblems(model, new Set(schema['x-lineagePredicates']), errors);
  return { valid: errors.length === 0, errors };
}
