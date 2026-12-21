'use strict';

const bsLabelPredicate = 'http://www.w3.org/2000/01/rdf-schema#label';
const bsCommentPredicate = 'http://www.w3.org/2000/01/rdf-schema#comment';
const bsRangePredicate = 'http://www.w3.org/2000/01/rdf-schema#range';
const bsClassType = 'http://www.w3.org/2002/07/owl#Class';

const bsShortName = (iri) => iri.split(/[/#]/).pop() || iri;

const bsLabel = (node) => {
  const label = node.literals.find(literal => literal.predicate === bsLabelPredicate && literal.value);
  return label ? label.value : bsShortName(node.id);
};

const bsValidReferences = (model) => {
  const ids = new Set(model.nodes.map(node => node.id));
  return ids.size === model.nodes.length
    && model.edges.every(edge => ids.has(edge.subject) && ids.has(edge.object));
};

const bsValidate = (model, schema) => {
  try {
    const Ajv = window.ajv7.default || window.ajv7;
    const validator = new Ajv({ allErrors: true });
    validator.addKeyword({ keyword: 'x-lineagePredicates', valid: true,
      metaSchema: { type: 'array', items: { type: 'string' } } });
    return validator.compile(schema)(model) && bsValidReferences(model);
  } catch (error) {
    console.error('Schema validation error:', error);
    return false;
  }
};

const bsColumn = (node) => node.id.endsWith('/AtBats') ? 2 : Math.min(node.stage, 2);

const bsNodeOrder = (a, b) => Number(a.id.endsWith('/AtBats')) - Number(b.id.endsWith('/AtBats'))
  || a.stage - b.stage || a.id.localeCompare(b.id);

const bsPosition = (graph) => {
  const groups = new Map();
  graph.nodes.forEach(node => {
    const column = bsColumn(node);
    if (!groups.has(column)) groups.set(column, []);
    groups.get(column).push(node);
  });
  groups.forEach((nodes, column) => nodes.sort(bsNodeOrder)
    .forEach((node, index) => {
    node.x = 45 + column * 260;
    node.y = 70 + index * 44;
  }));
  return { width: 270 * (Math.max(0, ...groups.keys()) + 1) + 45,
    height: Math.max(400, ...[...groups.values()].map(group => 110 + group.length * 44)) };
};

const bsDrawHeadings = (root, graph) => {
  const stages = [...new Set(graph.nodes.map(bsColumn))].sort((a, b) => a - b);
  const title = stage => stage === 0 ? 'Bronze context' : stage === 1 ? 'Silver counts' : 'Silver aggregates';
  root.append('g').selectAll('text').data(stages).join('text')
    .attr('class', 'stage-label').attr('x', stage => 45 + stage * 260).attr('y', 34).text(title);
};

const bsEdgePath = (edge, positions) => {
  const from = positions.get(edge.source);
  const to = positions.get(edge.target);
  const x1 = from.x + 202;
  const y1 = from.y + 16;
  const x2 = to.x - 3;
  const y2 = to.y + 16;
  if (from.x === to.x) {
    const side = x1 + 36;
    return `M${x1},${y1} C${side},${y1} ${side},${y2} ${x1},${y2}`;
  }
  const mid = (x1 + x2) / 2;
  return `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`;
};

const bsEdgeDescription = (edge) => {
  if (edge.kind === 'explanatory') {
    return `Explanatory: ${bsShortName(edge.source)} → ${bsShortName(edge.target)}; `
      + `hasOutcome and countsOutcome: ${edge.outcomes.map(bsShortName).join(', ')}`;
  }
  const original = `${bsShortName(edge.subject)} → ${bsShortName(edge.object)} (${bsShortName(edge.predicate)})`;
  if (edge.kind === 'domainRange') return `Display-only domain/range: ${original}`;
  return `Asserted: ${original}; reversed for display`;
};

const bsDrawEdges = (root, graph, positions) => {
  const edges = root.append('g').selectAll('path').data(graph.links).join('path')
    .attr('class', edge => `edge ${edge.kind}`).attr('marker-end', 'url(#bs-arrow)')
    .attr('d', edge => bsEdgePath(edge, positions));
  edges.append('title').text(bsEdgeDescription);
};

const bsAddTextSection = (container, heading, values) => {
  const title = document.createElement('h3');
  title.textContent = heading;
  container.append(title);
  const list = document.createElement('ul');
  values.forEach(value => {
    const item = document.createElement('li');
    item.textContent = value;
    list.append(item);
  });
  container.append(list);
};

const bsDimensions = (model, node) => {
  const names = new Map(model.nodes.map(item => [item.id, bsLabel(item)]));
  const dimensions = model.edges.filter(edge => edge.subject === node.id && edge.kind === 'asserted'
    && edge.predicate === model.ontology + 'hasDimension');
  return dimensions.length ? dimensions.map(edge => names.get(edge.object) || bsShortName(edge.object))
    : ['Dimension paths are not specified in the projection for this node.'];
};

const bsNames = (model, ids) => {
  const nodes = new Map(model.nodes.map(node => [node.id, node]));
  return ids.map(id => nodes.has(id) ? bsLabel(nodes.get(id)) : bsShortName(id));
};

const bsDeclaredProperties = (model, node) => {
  const domains = model.edges.filter(edge => edge.kind === 'asserted'
    && edge.predicate === bsRdfsDomain && edge.object === node.id);
  return domains.flatMap(domain => {
    const ranges = model.edges.filter(edge => edge.kind === 'asserted'
      && edge.subject === domain.subject && edge.predicate === bsRangePredicate).map(edge => edge.object);
    if (ranges.includes(model.ontology + 'Pitch')) return [];
    const name = bsShortName(domain.subject);
    return [`${name} : ${ranges.length ? ranges.map(bsShortName).join(', ') : 'range unspecified in projection'}`];
  });
};

const bsHasOutcome = (model) => model.edges.some(edge => edge.kind === 'domainRange'
    && edge.subject === model.ontology + 'PlateAppearance'
    && edge.predicate === model.ontology + 'hasOutcome'
    && edge.object === model.ontology + 'PlateAppearanceOutcome');

const bsOutcomeChoices = (model, node) => {
  if (node.id !== model.ontology + 'PlateAppearance' || !bsHasOutcome(model)) return [];
  return bsNames(model, model.nodes.filter(item => item.types.includes(model.ontology + 'PlateAppearanceOutcome'))
    .map(item => item.id)).sort();
};

const bsRelatedCounts = (model, node, graph, reverse) => {
  const visible = new Set(graph.nodes.map(item => item.id));
  const links = model.edges.filter(edge => edge.kind === 'asserted'
    && edge.predicate === model.ontology + 'hasCountInput'
    && (reverse ? edge.object === node.id && visible.has(edge.subject) : edge.subject === node.id));
  return bsNames(model, links.map(edge => reverse ? edge.subject : edge.object));
};

const bsCountDetails = (panel, model, node, graph) => {
  const outcomes = model.edges.filter(edge => edge.kind === 'asserted' && edge.subject === node.id
    && edge.predicate === model.ontology + 'countsOutcome').map(edge => edge.object);
  const inputs = bsRelatedCounts(model, node, graph, false);
  const dependents = bsRelatedCounts(model, node, graph, true);
  if (outcomes.length) bsAddTextSection(panel, 'Counted outcomes', bsNames(model, outcomes));
  else if (!inputs.length) bsAddTextSection(panel, 'Counted outcomes', ['No counted outcome links are specified in the projection.']);
  if (inputs.length) bsAddTextSection(panel, 'Count inputs', inputs);
  if (dependents.length) bsAddTextSection(panel, 'Contributes to (visible aggregates)', dependents);
};

const bsExpressionTargets = (model, node, property) => model.edges.filter(edge => edge.kind === 'asserted'
  && edge.subject === node.id && edge.predicate === model.ontology + property).map(edge => edge.object);

const bsCountExpression = (model, node) => {
  const outcomes = bsExpressionTargets(model, node, 'countsOutcome').map(bsShortName).sort();
  if (!bsHasOutcome(model) || !outcomes.length) return '';
  const filter = outcomes.length === 1 ? `= ${outcomes[0]}` : `IN (${outcomes.join(', ')})`;
  return `COUNT(PlateAppearance[hasOutcome ${filter}])`;
};

const bsExpressionOperand = (model, id, active = new Set()) => {
  const node = model.nodes.find(item => item.id === id);
  if (!node || active.has(id)) return '';
  const next = new Set(active).add(id);
  if (!node.types.includes(model.ontology + 'WeightedExpression')) {
    const types = ['PlateAppearanceCount', 'SumExpression', 'RatioExpression'];
    return types.some(type => node.types.includes(model.ontology + type)) ? bsShortName(id) : '';
  }
  const operands = bsExpressionTargets(model, node, 'operand');
  const weights = node.literals.filter(item => item.predicate === model.ontology + 'weight');
  if (operands.length !== 1 || weights.length !== 1 || !/^\d+$/.test(weights[0].value)) return '';
  const operand = bsExpressionOperand(model, operands[0], next);
  return operand ? `${weights[0].value} * ${operand}` : '';
};

const bsStructuredFormula = (model, node) => {
  if (node.types.includes(model.ontology + 'PlateAppearanceCount')) return bsCountExpression(model, node);
  if (!node.types.includes(model.ontology + 'SumExpression')) return '';
  const operands = bsExpressionTargets(model, node, 'operand')
    .map(id => bsExpressionOperand(model, id, new Set([node.id])));
  return operands.length && operands.every(Boolean) ? operands.join(' + ') : '';
};

const bsClassDetails = (panel, model, node) => {
  const properties = bsDeclaredProperties(model, node);
  bsAddTextSection(panel, 'Declared properties (projection)', properties.length ? properties
    : ['No declared property domains are specified in the projection.']);
  const choices = bsOutcomeChoices(model, node);
  if (node.id === model.ontology + 'PlateAppearance') {
    bsAddTextSection(panel, 'Possible outcome reference values (projection only)', choices.length ? choices
      : ['No outcome reference values are available through a projected hasOutcome relationship.']);
  }
};

const bsFormulaDetails = (panel, model, node) => {
  const formulas = node.literals.filter(item => item.predicate === model.ontology + 'formula').map(item => item.value);
  const structured = bsStructuredFormula(model, node);
  if (structured) bsAddTextSection(panel, 'Formula (structured ontology definition)', [structured]);
  else if (node.types.includes(model.ontology + 'CountDefinition')) {
    bsAddTextSection(panel, 'Formula (structured ontology definition)', ['Structured formula is unavailable in the projection.']);
  }
  bsAddTextSection(panel, 'Formula (descriptive)', formulas.length ? [formulas.join('; also: ')]
    : ['No formula is specified in the projection.']);
};

const bsShowDetails = (model, node, svg, graph) => {
  svg.selectAll('.node').attr('aria-pressed', item => item.id === node.id ? 'true' : 'false');
  document.getElementById('details-title').textContent = bsLabel(node);
  document.getElementById('details-intro').textContent = 'Source: existing ontology projection; no values are calculated.';
  const panel = document.getElementById('node-details');
  panel.replaceChildren();
  const comments = node.literals.filter(item => item.predicate === bsCommentPredicate).map(item => item.value);
  if (comments.length) bsAddTextSection(panel, 'Description', comments);
  if (node.types.includes(bsClassType)) bsClassDetails(panel, model, node);
  if (node.types.includes(model.ontology + 'CountDefinition')) bsCountDetails(panel, model, node, graph);
  bsFormulaDetails(panel, model, node);
  bsAddTextSection(panel, 'Dimensions', bsDimensions(model, node));
};

const bsDrawNodes = (root, graph, model, svg) => {
  const nodes = root.append('g').selectAll('g').data(graph.nodes).join('g')
    .attr('class', node => `node ${node.stage >= 1 ? 'count' : 'context'}`)
    .attr('data-id', node => node.id).attr('transform', node => `translate(${node.x},${node.y})`)
    .attr('role', 'button').attr('tabindex', 0).attr('aria-pressed', 'false')
    .attr('aria-label', node => bsLabel(node))
    .on('click', (event, node) => bsShowDetails(model, node, svg, graph))
    .on('keydown', (event, node) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); bsShowDetails(model, node, svg, graph); }
    });
  nodes.append('rect').attr('width', 202).attr('height', 32).attr('rx', 4);
  nodes.append('text').attr('x', 9).attr('y', 21).text(bsLabel);
  nodes.append('title').text(node => node.id);
};

const bsArrow = (svg) => {
  svg.append('defs').append('marker').attr('id', 'bs-arrow').attr('viewBox', '0 -5 10 10')
    .attr('refX', 9).attr('markerWidth', 7).attr('markerHeight', 7).attr('orient', 'auto')
    .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', '#667789');
};

const bsControls = (svg, zoom) => {
  const actions = {
    'zoom-in': () => svg.call(zoom.scaleBy, 1.3), 'zoom-out': () => svg.call(zoom.scaleBy, 1 / 1.3),
    'pan-left': () => svg.call(zoom.translateBy, 100, 0), 'pan-right': () => svg.call(zoom.translateBy, -100, 0),
    'pan-up': () => svg.call(zoom.translateBy, 0, 100), 'pan-down': () => svg.call(zoom.translateBy, 0, -100),
    reset: () => svg.call(zoom.transform, d3.zoomIdentity),
  };
  Object.entries(actions).forEach(([id, action]) => {
    const button = document.getElementById(id);
    button.disabled = false;
    button.addEventListener('click', action);
  });
};

const bsRender = (model, graph) => {
  const size = bsPosition(graph);
  const svg = d3.select('#graph').append('svg').attr('viewBox', `0 0 ${size.width} ${size.height}`)
    .attr('role', 'group').attr('aria-label', 'Bronze to silver ontology graph');
  bsArrow(svg);
  const root = svg.append('g');
  const positions = new Map(graph.nodes.map(node => [node.id, node]));
  bsDrawHeadings(root, graph);
  bsDrawEdges(root, graph, positions);
  bsDrawNodes(root, graph, model, svg);
  const zoom = d3.zoom().scaleExtent([0.3, 5]).on('zoom', event => root.attr('transform', event.transform));
  svg.call(zoom);
  bsControls(svg, zoom);
};

const bsShowError = (message) => {
  const status = document.getElementById('status');
  status.textContent = message;
  status.classList.add('error');
};

const bsMount = (model) => {
  const graph = selectBronzeSilver(model);
  if (!graph.nodes.length) { bsShowError('No bronze or silver terms found in the projection.'); return; }
  graph.gaps.forEach(gap => {
    const item = document.createElement('li');
    item.textContent = gap;
    document.getElementById('gaps').append(item);
  });
  bsRender(model, graph);
  document.getElementById('status').textContent = `${graph.nodes.length} nodes · ${graph.links.length} relationships`;
};

const bsStart = () => {
  if (!window.d3 || !window.ajv7 || typeof window.EXPLORER_MODEL === 'undefined'
      || typeof window.EXPLORER_SCHEMA === 'undefined' || typeof selectBronzeSilver === 'undefined') {
    bsShowError('Unable to load graph files or required libraries. Check the files and internet connection.');
    return;
  }
  if (!bsValidate(window.EXPLORER_MODEL, window.EXPLORER_SCHEMA)) { bsShowError('validation failed'); return; }
  try {
    bsMount(window.EXPLORER_MODEL);
  } catch (error) {
    console.error('Unable to build focused graph:', error);
    bsShowError('validation failed');
  }
};

bsStart();
