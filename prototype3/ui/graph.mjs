export function describeFormula(formula) {
  switch (formula.op) {
    case 'count':
      return `COUNT(Plate Appearance WHERE outcome ${formula.outcomes.length === 1 ? '=' : 'IN'} ${formula.outcomes.map(outcome => outcome.label).join(', ')})`;
    case 'ref':
      return `${formula.weight === 1 ? '' : `${formula.weight} × `}${formula.label}`;
    case 'sum':
      return formula.terms.map(describeFormula).join(' + ');
    case 'divide': {
      if (formula.zeroDenominator !== 'undefined') throw new Error('Invalid zero-denominator policy.');
      const part = value => value.op === 'sum' ? `(${describeFormula(value)})` : describeFormula(value);
      return `${part(formula.numerator)} / ${part(formula.denominator)}`;
    }
    default:
      throw new Error(`Unknown formula operation: ${formula.op}`);
  }
}

export function validateGraph(graph) {
  if (!graph || !Array.isArray(graph.nodes) || !graph.nodes.length || !Array.isArray(graph.edges)) {
    throw new Error('Invalid graph: nodes or edges are missing.');
  }
  const ids = new Set();
  for (const node of graph.nodes) {
    if (!node.id || !node.label || !['bronze', 'silver', 'gold'].includes(node.layer) || ids.has(node.id) ||
        !Array.isArray(node.attributes) || !Array.isArray(node.variants) || !Array.isArray(node.dimensions)) {
      throw new Error('Invalid graph node.');
    }
    if (node.layer !== 'bronze') {
      if (!node.formula || !node.dimensions.length) throw new Error(`Missing formula or dimensions: ${node.label}`);
      describeFormula(node.formula);
    }
    ids.add(node.id);
  }
  for (const edge of graph.edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target) || !['source', 'formula', 'context'].includes(edge.kind)) {
      throw new Error('Invalid graph edge.');
    }
  }
  return graph;
}

export function downstream(graph, id) {
  const found = new Set();
  const pending = [id];
  while (pending.length) {
    const source = pending.pop();
    for (const edge of graph.edges) {
      if (edge.source === source && edge.kind !== 'context' && edge.target !== id && !found.has(edge.target)) {
        found.add(edge.target);
        pending.push(edge.target);
      }
    }
  }
  return [...found];
}

export function upstream(graph, id) {
  const visited = new Set([id]);
  const nodes = new Set();
  const edges = [];
  const pending = [id];
  while (pending.length) {
    const target = pending.pop();
    for (const edge of graph.edges) {
      if (edge.target !== target) continue;
      edges.push(edge);
      if (!visited.has(edge.source)) {
        visited.add(edge.source);
        nodes.add(edge.source);
        pending.push(edge.source);
      }
    }
  }
  return { nodes, edges };
}
