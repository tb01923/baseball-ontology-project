'use strict';

const bsRdfsDomain = 'http://www.w3.org/2000/01/rdf-schema#domain';
const bsCore = ['PlateAppearance', 'HalfInning', 'Game', 'Team', 'Player'];
const bsContextProperties = ['inGame', 'battingTeam', 'fieldingTeam'];
const bsExcludedCounts = ['TimesOnBase', 'OBPDenominator'];

const bsCountDepth = (id, inputs, active = new Set()) => {
  if (active.has(id)) throw new Error('Count lineage contains a cycle');
  const next = new Set(active).add(id);
  const depths = (inputs.get(id) || []).map(input => bsCountDepth(input, inputs, next));
  return depths.length ? 1 + Math.max(...depths) : 0;
};

const bsSelectedNodes = (model, namespace) => {
  const excluded = bsExcludedCounts.map(name => namespace + name);
  return model.nodes.filter(node => bsCore.some(name => node.id === namespace + name)
    || node.types.includes(namespace + 'CountDefinition') && !excluded.includes(node.id));
};

const bsValidateCountLineage = (model, namespace) => {
  const counts = model.nodes.filter(node => node.types.includes(namespace + 'CountDefinition'));
  const inputs = new Map(counts.map(node => [node.id, []]));
  model.edges.filter(edge => edge.kind === 'asserted' && edge.predicate === namespace + 'hasCountInput'
    && inputs.has(edge.subject) && inputs.has(edge.object))
    .forEach(edge => inputs.get(edge.subject).push(edge.object));
  counts.forEach(node => bsCountDepth(node.id, inputs));
};

const bsValidateExpressionLineage = (model, namespace) => {
  const inputs = new Map(model.nodes.map(node => [node.id, []]));
  const predicates = ['operand', 'numerator', 'denominator'].map(name => namespace + name);
  model.edges.filter(edge => edge.kind === 'asserted' && predicates.includes(edge.predicate)
    && inputs.has(edge.subject) && inputs.has(edge.object))
    .forEach(edge => inputs.get(edge.subject).push(edge.object));
  model.nodes.forEach(node => bsCountDepth(node.id, inputs));
};

const bsSelectedEdges = (model, ids, namespace) => {
  return model.edges.filter(edge => ids.has(edge.subject) && ids.has(edge.object)
    && (edge.kind === 'domainRange' || edge.kind === 'asserted' && edge.predicate === namespace + 'hasCountInput'))
    .map(edge => {
      const reversed = edge.kind === 'asserted';
      return { ...edge, source: reversed ? edge.object : edge.subject,
        target: reversed ? edge.subject : edge.object };
    });
};

const bsExplanatoryLinks = (model, nodes, namespace) => {
  const source = namespace + 'PlateAppearance';
  const supported = model.edges.some(edge => edge.kind === 'domainRange' && edge.subject === source
    && edge.predicate === namespace + 'hasOutcome' && edge.object === namespace + 'PlateAppearanceOutcome');
  if (!supported || !nodes.some(node => node.id === source)) return [];
  return nodes.filter(node => node.types.includes(namespace + 'CountDefinition')).flatMap(node => {
    const outcomes = model.edges.filter(edge => edge.kind === 'asserted' && edge.subject === node.id
      && edge.predicate === namespace + 'countsOutcome').map(edge => edge.object);
    return outcomes.length ? [{ source, target: node.id, kind: 'explanatory', outcomes }] : [];
  });
};

const bsMissingContext = (model, namespace) => bsContextProperties
  .filter(property => !model.edges.some(edge => edge.subject === namespace + property
    && edge.predicate === bsRdfsDomain && edge.kind === 'asserted'))
  .map(property => `${property}: source class is not specified in the projection.`);

const bsAddStages = (nodes, links, namespace) => {
  const inputs = new Map(nodes.map(node => [node.id, []]));
  links.filter(edge => edge.predicate === namespace + 'hasCountInput')
    .forEach(edge => inputs.get(edge.subject).push(edge.object));
  return nodes.map(node => ({ ...node, stage: node.types.includes(namespace + 'CountDefinition')
    ? 1 + bsCountDepth(node.id, inputs) : 0 }));
};

const selectBronzeSilver = (model) => {
  const namespace = model.ontology;
  bsValidateCountLineage(model, namespace);
  bsValidateExpressionLineage(model, namespace);
  const nodes = bsSelectedNodes(model, namespace);
  const ids = new Set(nodes.map(node => node.id));
  const links = [...bsSelectedEdges(model, ids, namespace), ...bsExplanatoryLinks(model, nodes, namespace)];
  return { nodes: bsAddStages(nodes, links, namespace), links, gaps: bsMissingContext(model, namespace) };
};
