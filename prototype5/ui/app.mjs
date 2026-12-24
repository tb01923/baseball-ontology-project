import { describeFormula, downstream, upstream, validateGraph } from './graph.mjs';

const svg = document.querySelector('#graph');
const status = document.querySelector('#status');
const details = document.querySelector('#details');
const NS = 'http://www.w3.org/2000/svg';
const initialView = { x: 0, y: 0, width: 1450, height: 680 };
let view = { ...initialView };
let graph;
let selected;

function element(name, text, className) {
  const result = document.createElement(name);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}

function svgElement(name, attrs = {}) {
  const result = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) result.setAttribute(key, value);
  return result;
}

function updateView() {
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`);
}

function zoom(factor) {
  const width = Math.max(360, Math.min(2900, view.width * factor));
  const height = width * initialView.height / initialView.width;
  view.x += (view.width - width) / 2;
  view.y += (view.height - height) / 2;
  view.width = width;
  view.height = height;
  updateView();
}

function positions(nodes) {
  const result = new Map();
  const bronze = ['Game', 'PlateAppearance', 'PlateAppearanceEvent'];
  bronze.forEach((id, i) => result.set(id, { x: 40, y: 140 + i * 150 }));
  const counts = nodes.filter(node => node.layer === 'silver' && (!node.formula || node.formula.op === 'count'));
  const sums = nodes.filter(node => node.layer === 'silver' && node.formula && node.formula.op !== 'count');
  counts.forEach((node, i) => result.set(node.id, { x: 350, y: 75 + i * 58 }));
  sums.forEach((node, i) => result.set(node.id, { x: 650, y: 220 + i * 145 }));
  const gold = nodes.filter(node => node.layer === 'gold' && node.id !== 'OPS');
  gold.forEach((node, i) => result.set(node.id, { x: 950, y: 205 + i * 175 }));
  if (nodes.some(node => node.id === 'OPS')) result.set('OPS', { x: 1210, y: 295 });
  if (result.size !== nodes.length) throw new Error('The model contains nodes without a graph position.');
  return result;
}

function appendList(parent, title, values, render = value => element('li', value)) {
  if (!values.length) return;
  parent.append(element('h3', title));
  const list = element('ul');
  for (const value of values) list.append(render(value));
  parent.append(list);
}

function showDetails(node) {
  details.replaceChildren(
    element('h2', node.label),
    element('div', `${node.layer[0].toUpperCase()}${node.layer.slice(1)} layer`, 'kind')
  );
  if (node.description) details.append(element('p', node.description));
  if (node.formula) {
    details.append(element('h3', 'Formula'), element('p', describeFormula(node.formula), 'formula'));
    if (node.formula.op === 'divide' && node.formula.zeroDenominator === 'undefined') {
      details.append(element('p', 'A zero denominator is undefined.', 'muted'));
    }
  }
  appendList(details, 'Attributes', node.attributes, attribute => {
    const item = element('li', attribute.label);
    if (attribute.description) item.append(element('span', attribute.description, 'dimension-note'));
    if (attribute.allowedValues) {
      const values = element('details', undefined, 'attribute-values');
      values.append(element('summary', `Allowed values for ${attribute.label} (${attribute.allowedValues.length})`));
      const list = element('ul');
      for (const value of attribute.allowedValues) list.append(element('li', value.label));
      values.append(list);
      item.append(values);
    }
    return item;
  });
  appendList(details, 'Event variants', node.variants);
  appendList(details, 'Supported outcomes', node.outcomes || []);
  appendList(details, 'Dimensions and source paths', node.dimensions, dimension => {
    const item = element('li', dimension.label);
    for (const path of dimension.paths) item.append(element('span', `Plate Appearance → ${path.map(step => step.label).join(' → ')}`, 'dimension-note'));
    if (dimension.description) item.append(element('span', dimension.description, 'dimension-note'));
    return item;
  });
  const descendants = downstream(graph, node.id);
  details.append(element('h3', 'Downstream nodes'));
  if (!descendants.length) {
    details.append(element('p', 'None in this model.', 'muted'));
  } else {
    for (const id of descendants) {
      const target = graph.nodes.find(item => item.id === id);
      const button = element('button', target.label, 'link-node');
      button.type = 'button';
      button.addEventListener('click', () => selectNode(id));
      details.append(button);
    }
  }
}

function selectNode(id) {
  selected = id;
  const lineage = upstream(graph, id);
  const upstreamEdges = new Set(lineage.edges);
  for (const item of svg.querySelectorAll('.node')) {
    item.classList.toggle('selected', item.dataset.id === id);
    item.classList.toggle('upstream', lineage.nodes.has(item.dataset.id));
    item.setAttribute('aria-pressed', String(item.dataset.id === id));
  }
  for (const edge of svg.querySelectorAll('.edge')) {
    edge.classList.toggle('highlight', upstreamEdges.has(graph.edges[Number(edge.dataset.index)]) || edge.dataset.source === id);
  }
  showDetails(graph.nodes.find(node => node.id === id));
}

function render() {
  const locations = positions(graph.nodes);
  svg.replaceChildren();
  const marker = svgElement('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: '9', refY: '5',
    markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
  marker.append(svgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#8994a4' }));
  const defs = svgElement('defs'); defs.append(marker); svg.append(defs);
  for (const [x, text] of [[40, 'Bronze · facts'], [350, 'Silver · statistics'], [950, 'Gold · metrics']]) {
    const heading = svgElement('text', { x, y: 40, class: 'layer-heading' });
    heading.textContent = text; svg.append(heading);
  }
  for (const [index, edge] of graph.edges.entries()) {
    const from = locations.get(edge.source);
    const to = locations.get(edge.target);
    const startX = from.x + 168;
    const endX = to.x;
    const startY = from.y + 20;
    const endY = to.y + 20;
    const middle = (startX + endX) / 2;
    const path = svgElement('path', { d: `M ${startX} ${startY} C ${middle} ${startY}, ${middle} ${endY}, ${endX} ${endY}`,
      class: `edge ${edge.kind}`, 'marker-end': 'url(#arrow)' });
    path.dataset.source = edge.source; path.dataset.target = edge.target; path.dataset.index = index;
    svg.append(path);
  }
  for (const node of graph.nodes) {
    const { x, y } = locations.get(node.id);
    const group = svgElement('g', { class: `node ${node.layer}`, transform: `translate(${x} ${y})`,
      tabindex: '0', role: 'button', 'aria-label': `${node.label}, ${node.layer} layer`, 'aria-pressed': 'false' });
    group.dataset.id = node.id;
    group.append(svgElement('rect', { width: '168', height: '40', rx: '6' }));
    const title = svgElement('text', { x: '84', y: '21' }); title.textContent = node.label; group.append(title);
    group.addEventListener('click', () => selectNode(node.id));
    group.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectNode(node.id); }
    });
    svg.append(group);
  }
  updateView();
}

document.querySelector('#zoom-in').addEventListener('click', () => zoom(.8));
document.querySelector('#zoom-out').addEventListener('click', () => zoom(1.25));
document.querySelector('#reset').addEventListener('click', () => { view = { ...initialView }; updateView(); });
for (const button of document.querySelectorAll('[data-pan]')) {
  button.addEventListener('click', () => {
    const [x, y] = button.dataset.pan.split(',').map(Number);
    view.x += x * view.width * .15; view.y += y * view.height * .15; updateView();
  });
}
svg.addEventListener('wheel', event => { event.preventDefault(); zoom(event.deltaY < 0 ? .9 : 1.1); }, { passive: false });
let drag;
svg.addEventListener('pointerdown', event => {
  if (event.target.closest('.node')) return;
  drag = { x: event.clientX, y: event.clientY };
  svg.setPointerCapture(event.pointerId);
});
svg.addEventListener('pointermove', event => {
  if (!drag) return;
  const box = svg.getBoundingClientRect();
  view.x -= (event.clientX - drag.x) * view.width / box.width;
  view.y -= (event.clientY - drag.y) * view.height / box.height;
  drag = { x: event.clientX, y: event.clientY }; updateView();
});
svg.addEventListener('pointerup', () => { drag = null; });
svg.addEventListener('pointercancel', () => { drag = null; });

try {
  const response = await fetch('../generated/graph.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Graph data returned HTTP ${response.status}`);
  graph = validateGraph(await response.json());
  render();
  status.hidden = true;
  svg.hidden = false;
} catch (error) {
  status.classList.add('error');
  status.textContent = `Unable to load model: ${error.message}. Generate the model publications and reload.`;
}
