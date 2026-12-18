/**
 * metric_validation.js — validates a metric graph before anything uses it. Shared by both pages.
 *
 *   const v = MetricValidation.create(AjvClass, schema);
 *   v.validate(doc) -> { stage: 'ok' | 'schema' | 'graph', errors: [string], warnings: [string] }
 *
 * 1. Schema check: ajv compiles whatever schema it is given. Nothing about the schema is assumed here.
 *    When a value fails a oneOf (for example a node that matches none of the node variants), ajv
 *    reports failures for every variant. To keep messages readable, the variants are found by walking
 *    the schema along the item's path, the item is re-checked against each, and only the closest
 *    variant's errors are shown. No variant or definition names are assumed.
 * 2. Graph rules: the cross-object rules JSON Schema can't express: dangling edges and duplicate ids; each
 *    edge kind joining the right node kinds; every count fed by exactly one event and filtering on that
 *    event's attributes and values; SUM and RATIO inputs; no cycles in the numbers; every dimension path
 *    resolving along relationships; and the dimension vocabulary.
 *
 * Works in the browser (window.MetricValidation, with ajv's browser bundle) and in Node:
 *   const Ajv = require('ajv'); const v = require('./metric_validation.js').create(Ajv, schema);
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricValidation = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ajv 8 reports paths as JSON pointers ("/nodes/3/unit"); ajv 6 used "dataPath" (".nodes[3].unit").
  const pathOf = e => e.instancePath !== undefined ? e.instancePath
    : (e.dataPath || '').replace(/\[(\d+)\]/g, '/$1').replace(/\['([^']+)'\]/g, '/$1').replace(/\./g, '/');
  const valueAt = (doc, pointer) => pointer.split('/').slice(1).reduce((o, k) => (o == null ? o : o[k]), doc);
  const schemaAt = (schema, pointer) => pointer.replace(/^#/, '').split('/').slice(1).reduce((o, k) => (o == null ? o : o[k]), schema);

  function message(e, prefix) {
    const p = (prefix || '') + pathOf(e);
    let m = e.message;
    if (e.keyword === 'additionalProperties') m = `field '${e.params.additionalProperty}' is not allowed`;
    else if (e.keyword === 'enum') m += ': ' + e.params.allowedValues.map(x => JSON.stringify(x)).join(', ');
    else if (e.keyword === 'const') m += ' ' + JSON.stringify(e.params.allowedValue);
    return `${p || '(root)'}: ${m}`;
  }

  function create(AjvClass, schemaIn) {
    if (typeof AjvClass !== 'function') throw new Error('pass the ajv class (window.ajv7 in the browser, require("ajv") in Node)');
    const schema = schemaIn.$id ? schemaIn : {...schemaIn, $id: 'urn:metric-graph-schema'};
    const ajv = new AjvClass({allErrors: true});
    // ajv 8 ships without format checkers (normally added with the ajv-formats package); register 'uri'.
    ajv.addFormat('uri', {type: 'string', validate: s => { try { new URL(s); return true; } catch (_) { return false; } }});
    const check = ajv.compile(schema);

    // Find the subschema that applies at an instance path by following properties, items and $ref.
    function resolveAt(pointer) {
      const deref = (node, ptr) => { let guard = 0;
        while (node && node.$ref && guard++ < 20) { ptr = node.$ref; node = schemaAt(schema, node.$ref); }
        return {node, ptr}; };
      let cur = deref(schema, '#');
      for (const seg of pointer.split('/').slice(1)) {
        if (!cur.node) return null;
        if (/^\d+$/.test(seg) && cur.node.items && !Array.isArray(cur.node.items)) cur = deref(cur.node.items, cur.ptr + '/items');
        else if (cur.node.properties && seg in cur.node.properties) cur = deref(cur.node.properties[seg], `${cur.ptr}/properties/${seg}`);
        else return null;
      }
      return cur;
    }

    function schemaErrors(doc) {
      if (check(doc)) return [];
      const errors = check.errors;
      const oneOfs = errors.filter(e => e.keyword === 'oneOf');
      const covered = p => oneOfs.some(o => { const op = pathOf(o); return p === op || p.startsWith(op + '/'); });
      const out = errors.filter(e => e.keyword !== 'oneOf' && !covered(pathOf(e))).map(e => message(e));
      const seen = new Set();
      oneOfs.forEach(o => {
        const at = pathOf(o);
        if (seen.has(at)) return; seen.add(at);
        const item = valueAt(doc, at);
        const found = resolveAt(at);
        if (!found || !Array.isArray(found.node.oneOf)) {        // can't locate the variants: show ajv's own errors
          errors.filter(e => { const p = pathOf(e); return p === at || p.startsWith(at + '/'); }).forEach(e => out.push(message(e)));
          return;
        }
        let best = null;
        found.node.oneOf.forEach((variant, k) => {
          const v = ajv.getSchema(`${schema.$id}${found.ptr}/oneOf/${k}`);
          const errs = v(item) ? [] : v.errors;
          const target = variant.$ref ? schemaAt(schema, variant.$ref) : variant;
          if (!best || errs.length < best.errs.length) best = {errs, title: target && target.title};
        });
        if (!best.errs.length) out.push(`${at || '(root)'}: matches more than one allowed variant`);
        else best.errs.forEach(e => out.push(message(e, at) + (best.title ? `  [checked as: ${best.title}]` : '')));
      });
      return out;
    }

    function graphErrors(doc) {
      const errors = [], warnings = [];
      const nodes = doc.nodes, edges = doc.edges;
      const byId = new Map(nodes.map(n => [n.id, n]));
      const NUMERIC = new Set(['count', 'scalar_field', 'base_measure', 'derived_ratio']);
      const RECORD = new Set(['entity', 'event']);
      const edgeKind = e => 'relationship' in e ? 'relationship' : 'aggregation' in e ? 'aggregation' : 'numeric';

      for (const f of ['id', 'iri']) {
        const count = {};
        nodes.forEach(n => { count[n[f]] = (count[n[f]] || 0) + 1; });
        Object.entries(count).forEach(([k, n]) => { if (n > 1) errors.push(`duplicate node ${f} '${k}' (${n} times)`); });
      }
      const seen = new Set();
      edges.forEach((e, i) => {
        ['from', 'to'].forEach(end => { if (!byId.has(e[end])) errors.push(`edge ${i}: '${end}' refers to unknown node '${e[end]}'`); });
        if (e.from === e.to) errors.push(`edge ${i}: self-loop on '${e.from}'`);
        const key = [e.from, e.to, e.relationship, e.aggregation, e.role, e.sign].join('|');
        if (seen.has(key)) errors.push(`edge ${i}: duplicate of an earlier edge ${e.from} -> ${e.to}`);
        seen.add(key);
      });
      if (errors.length) return {errors, warnings};

      // edge kinds connect the right kinds of node
      edges.forEach((e, i) => {
        const a = byId.get(e.from).kind, b = byId.get(e.to).kind, k = edgeKind(e);
        if (k === 'relationship' && !(RECORD.has(a) && RECORD.has(b)))
          errors.push(`edge ${i}: relationship '${e.relationship}' must join two bronze records (entity or event), not ${a} -> ${b}`);
        if (k === 'aggregation' && !(a === 'event' && b === 'count'))
          errors.push(`edge ${i}: an aggregation edge runs from an event to a count, not ${a} -> ${b}`);
        if (k === 'numeric' && !(NUMERIC.has(a) && (b === 'base_measure' || b === 'derived_ratio')))
          errors.push(`edge ${i}: a numeric input runs from a count or metric into a metric, not ${a} -> ${b}`);
      });
      if (errors.length) return {errors, warnings};

      const rel = new Map(nodes.map(n => [n.id, new Map()]));
      const numIn = new Map(nodes.map(n => [n.id, []])), numOut = new Map(nodes.map(n => [n.id, []]));
      const aggIn = new Map(nodes.map(n => [n.id, []])), aggOut = new Map(nodes.map(n => [n.id, []]));
      edges.forEach(e => {
        const k = edgeKind(e);
        if (k === 'relationship') {
          if (rel.get(e.from).has(e.relationship)) errors.push(`'${e.from}' has two relationships named '${e.relationship}'`);
          rel.get(e.from).set(e.relationship, e.to);
        } else if (k === 'aggregation') { aggIn.get(e.to).push(e); aggOut.get(e.from).push(e); }
        else { numIn.get(e.to).push(e); numOut.get(e.from).push(e); }
      });
      const attrs = n => new Map((n.attributes || []).map(x => [x.name, x]));
      nodes.forEach(n => {
        if (RECORD.has(n.kind)) {
          const names = new Set();
          (n.attributes || []).forEach(x => { if (names.has(x.name)) errors.push(`${n.kind} '${n.id}' lists attribute '${x.name}' twice`); names.add(x.name);
            if (rel.get(n.id).has(x.name)) errors.push(`${n.kind} '${n.id}' uses '${x.name}' as both an attribute and a relationship`);
            if (x.type === 'enum' && !x.values) errors.push(`attribute '${n.id}.${x.name}' is an enum without values`); });
        }
        if (n.kind === 'count') {
          const ins = aggIn.get(n.id);
          if (ins.length !== 1) { errors.push(`count '${n.id}' needs exactly one aggregation edge from an event (has ${ins.length})`); return; }
          if (ins[0].from !== n.of) errors.push(`count '${n.id}' says it counts '${n.of}' but its aggregation edge comes from '${ins[0].from}'`);
          const ev = byId.get(n.of);
          if (!ev || ev.kind !== 'event') { errors.push(`count '${n.id}' counts '${n.of}', which is not an event`); return; }
          const at = attrs(ev);
          Object.entries(n.where).forEach(([k, v]) => {
            const x = at.get(k);
            if (!x) { errors.push(`count '${n.id}' filters on '${k}', which is not an attribute of '${ev.id}'`); return; }
            (Array.isArray(v) ? v : [v]).forEach(val => {
              if (val === null && !x.nullable) errors.push(`count '${n.id}' filters '${k}' on null, but '${ev.id}.${k}' is not nullable`);
              else if (val !== null && x.values && !x.values.includes(val)) errors.push(`count '${n.id}' filters '${k}' on '${val}', which is not one of its values`);
            });
          });
        }
        if (n.kind === 'base_measure' || n.kind === 'derived_ratio') {
          const i = numIn.get(n.id);
          if (!i.length) { errors.push(`${n.kind} '${n.id}' has no inputs`); return; }
          if (n.operator === 'SUM') {
            const bad = i.filter(e => !('sign' in e)).map(e => e.from);
            if (bad.length) errors.push(`SUM node '${n.id}' has ratio-role inputs: ${bad.join(', ')}`);
          } else {
            const num = i.filter(e => e.role === 'numerator').length, den = i.filter(e => e.role === 'denominator').length;
            if (num !== 1 || den !== 1 || i.length !== 2) errors.push(`RATIO node '${n.id}' needs exactly one numerator and one denominator (has ${num} and ${den})`);
          }
        }
      });

      // no cycles in the numbers (relationships may legitimately point both ways)
      const state = new Map();
      const inputsOf = id => numIn.get(id).concat(aggIn.get(id));
      const visit = (u, path) => {
        state.set(u, 1);
        inputsOf(u).forEach(e => { const w = e.from;
          if (state.get(w) === 1) errors.push('cycle: ' + path.concat(w).join(' -> '));
          else if (!state.has(w)) visit(w, path.concat(w)); });
        state.set(u, 2);
      };
      nodes.forEach(n => { if (!state.has(n.id)) visit(n.id, [n.id]); });

      // every dimension path resolves along relationships to an attribute or a record
      const vocab = new Set(Object.keys(doc.dimension_labels || {}));
      const used = new Set();
      nodes.filter(n => n.kind === 'event').forEach(ev => {
        (ev.dimensions || []).forEach(d => {
          used.add(d.iri);
          if (!vocab.has(d.iri)) errors.push(`event '${ev.id}' uses dimension '${d.iri}' missing from dimension_labels`);
          let cur = ev, ok = true; const segs = d.path.split('.');
          segs.forEach((seg, k) => {
            if (!ok) return;
            const last = k === segs.length - 1;
            if (rel.get(cur.id).has(seg)) { cur = byId.get(rel.get(cur.id).get(seg)); return; }
            if (last && attrs(cur).has(seg)) return;
            ok = false; errors.push(`event '${ev.id}' dimension ${d.iri}: '${seg}' in path '${d.path}' is neither a relationship nor an attribute of '${cur.id}'`);
          });
        });
      });
      [...vocab].filter(d => !used.has(d)).forEach(d => warnings.push(`dimension '${d}' is defined but no event uses it`));
      nodes.forEach(n => {
        if (n.kind === 'base_measure' && !numOut.get(n.id).length) warnings.push(`base measure '${n.id}' feeds no metric (orphan)`);
        if (n.kind === 'event' && !aggOut.get(n.id).length) warnings.push(`event '${n.id}' isn't counted by anything yet`);
        if (n.kind === 'count' && !numOut.get(n.id).length) warnings.push(`count '${n.id}' feeds no metric`);
      });
      return {errors, warnings};
    }

    function validate(doc) {
      const s = schemaErrors(doc);
      if (s.length) return {stage: 'schema', errors: s, warnings: []};
      const g = graphErrors(doc);
      return {stage: g.errors.length ? 'graph' : 'ok', errors: g.errors, warnings: g.warnings};
    }

    return {validate, schemaErrors, graphErrors};
  }

  return {create};
});
