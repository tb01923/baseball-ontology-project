'use strict';

const LABEL = 'http://www.w3.org/2000/01/rdf-schema#label';

const shortName = (iri) => {
  const parts = iri.split(/[/#]/);
  return parts[parts.length - 1] || iri;
};

const nodeLabel = (node) => {
  const label = node.literals.find((item) => item.predicate === LABEL && item.value);
  return label ? label.value : shortName(node.id);
};

const validReferences = (model) => {
  const ids = new Set(model.nodes.map((node) => node.id));
  return ids.size === model.nodes.length
    && model.edges.every((edge) => ids.has(edge.subject) && ids.has(edge.object));
};

const linkKey = (link) => JSON.stringify([link.source, link.target].sort());

const assignLanes = (links) => {
  const groups = new Map();
  links.forEach((link) => {
    const key = linkKey(link);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(link);
  });
  groups.forEach((group) => group.forEach((link, index) => {
    link.lane = index - (group.length - 1) / 2;
    link.loopIndex = index;
  }));
};

const graphData = (model) => {
  const nodes = model.nodes.map((node) => ({ ...node }));
  const links = model.edges.map((edge) => ({ ...edge, source: edge.subject, target: edge.object }));
  assignLanes(links);
  return { nodes, links };
};

const edgeGeometry = (edge) => {
  const { source: a, target: b } = edge;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const direction = a.id < b.id ? 1 : -1;
  const bend = edge.lane * 35 * direction;
  return {
    sx: a.x + dx / length * 8, sy: a.y + dy / length * 8,
    ex: b.x - dx / length * 8, ey: b.y - dy / length * 8,
    cx: (a.x + b.x) / 2 - dy / length * bend,
    cy: (a.y + b.y) / 2 + dx / length * bend,
  };
};

const loopHeight = (edge) => 42 + (edge.loopIndex || 0) * 18;

const edgePath = (edge) => {
  const { source: a, target: b } = edge;
  if (a.id === b.id) {
    const height = loopHeight(edge);
    return `M${a.x - 5},${a.y - 5} C${a.x - height},${a.y - height * 2} ${a.x + height},${a.y - height * 2} ${a.x + 5},${a.y - 5}`;
  }
  const g = edgeGeometry(edge);
  return `M${g.sx},${g.sy} Q${g.cx},${g.cy} ${g.ex},${g.ey}`;
};

const edgeLabelPosition = (edge) => {
  if (edge.source.id === edge.target.id) {
    return { x: edge.source.x, y: edge.source.y - loopHeight(edge) * 1.5 };
  }
  const g = edgeGeometry(edge);
  return { x: (g.sx + 2 * g.cx + g.ex) / 4, y: (g.sy + 2 * g.cy + g.ey) / 4 };
};

const validateModel = (model, schema) => {
  try {
    const Ajv = window.ajv7.default || window.ajv7;
    const validator = new Ajv({ allErrors: true });
    validator.addKeyword({
      keyword: 'x-lineagePredicates', valid: true,
      metaSchema: { type: 'array', items: { type: 'string' } },
    });
    return validator.compile(schema)(model) && validReferences(model);
  } catch (error) {
    console.error('Schema validation error:', error);
    return false;
  }
};

const layoutGraph = (graph) => {
  const force = d3.forceLink(graph.links).id((node) => node.id).distance(140);
  const simulation = d3.forceSimulation(graph.nodes).force('link', force)
    .force('charge', d3.forceManyBody().strength(-250))
    .force('x', d3.forceX(0).strength(0.04)).force('y', d3.forceY(0).strength(0.04))
    .force('collision', d3.forceCollide(38)).force('center', d3.forceCenter(0, 0)).stop();
  simulation.tick(240);
};

const addArrow = (svg) => {
  svg.append('defs').append('marker').attr('id', 'arrow').attr('viewBox', '0 -5 10 10')
    .attr('refX', 9).attr('markerWidth', 7).attr('markerHeight', 7).attr('orient', 'auto')
    .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', '#667789');
};

const drawEdges = (root, graph, labels) => {
  const edges = root.append('g').selectAll('path').data(graph.links).join('path')
    .attr('class', (edge) => `edge${edge.kind === 'domainRange' ? ' projected' : ''}`)
    .attr('marker-end', 'url(#arrow)').attr('d', edgePath);
  edges.append('title').text((edge) => edge.predicate);
  root.append('g').selectAll('text').data(graph.links).join('text').attr('class', 'edge-label')
    .attr('x', (edge) => edgeLabelPosition(edge).x).attr('y', (edge) => edgeLabelPosition(edge).y)
    .text((edge) => labels.get(edge.predicate) || shortName(edge.predicate));
};

const drawNodes = (root, nodes) => {
  const group = root.append('g').selectAll('g').data(nodes).join('g')
    .attr('class', 'node').attr('transform', (node) => `translate(${node.x},${node.y})`);
  group.append('circle').attr('class', 'node-dot').attr('r', 6);
  group.append('text').attr('class', 'node-label').attr('x', 10).attr('y', 4).text(nodeLabel);
  group.append('title').text((node) => node.id);
};

const fitTransform = (graph, width, height) => {
  const xs = graph.nodes.map((node) => node.x);
  const ys = graph.nodes.map((node) => node.y);
  const minX = Math.min(...xs, 0) - 80;
  const maxX = Math.max(...xs, 0) + 180;
  const minY = Math.min(...ys, 0) - 100;
  const maxY = Math.max(...ys, 0) + 100;
  const scale = Math.max(0.03, Math.min(1, width / (maxX - minX), height / (maxY - minY)) * 0.9);
  return d3.zoomIdentity.translate(width / 2 - scale * (minX + maxX) / 2,
    height / 2 - scale * (minY + maxY) / 2).scale(scale);
};

const enableControl = ([id, action]) => {
  const button = document.getElementById(id);
  button.disabled = false;
  button.addEventListener('click', action);
};

const bindControls = (svg, zoom, fit) => {
  const actions = {
    'zoom-in': () => svg.call(zoom.scaleBy, 1.3),
    'zoom-out': () => svg.call(zoom.scaleBy, 1 / 1.3),
    'pan-left': () => svg.call(zoom.translateBy, 100, 0),
    'pan-right': () => svg.call(zoom.translateBy, -100, 0),
    'pan-up': () => svg.call(zoom.translateBy, 0, 100),
    'pan-down': () => svg.call(zoom.translateBy, 0, -100),
    reset: () => svg.call(zoom.transform, fit()),
  };
  Object.entries(actions).forEach(enableControl);
};

const renderGraph = (model) => {
  const graph = graphData(model);
  const labels = new Map(graph.nodes.map((node) => [node.id, nodeLabel(node)]));
  layoutGraph(graph);
  const svg = d3.select('#graph').append('svg').attr('role', 'img')
    .attr('aria-label', 'Ontology graph: directed relationships between model terms');
  addArrow(svg);
  const root = svg.append('g');
  drawEdges(root, graph, labels);
  drawNodes(root, graph.nodes);
  const zoom = d3.zoom().scaleExtent([0.03, 5]).on('zoom', (event) => root.attr('transform', event.transform));
  const fit = () => fitTransform(graph, svg.node().clientWidth, svg.node().clientHeight);
  svg.call(zoom).call(zoom.transform, fit());
  bindControls(svg, zoom, fit);
};

const showError = (message) => {
  const status = document.getElementById('status');
  status.textContent = message;
  status.classList.add('error');
};

const startExplorer = () => {
  if (!window.d3 || !window.ajv7 || typeof window.EXPLORER_MODEL === 'undefined'
      || typeof window.EXPLORER_SCHEMA === 'undefined') {
    showError('Unable to load graph files or required libraries. Check the files and internet connection.');
    return;
  }
  const model = window.EXPLORER_MODEL;
  if (!validateModel(model, window.EXPLORER_SCHEMA)) {
    showError('validation failed');
    return;
  }
  renderGraph(model);
  document.getElementById('status').textContent = `${model.nodes.length} nodes · ${model.edges.length} relationships`;
};

if (typeof document !== 'undefined') startExplorer();
