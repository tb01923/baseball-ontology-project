/**
 * metric_core.js — shared, UI-free math used by the four solvers.
 *
 *   prepare(graph, rootId)   -> prep: the part of the graph upstream of rootId, with traversal helpers
 *   evaluate(prep, snapshot) -> evaluated snapshot: { id, values: { nodeId: value } } for every node in prep
 *
 * The caller (the UI, or any script) runs these first and hands the results to the solver modules,
 * which never touch the raw graph or raw snapshots.
 *
 * A snapshot is { id: "2025", values: { scalarFieldId: number, ... } }.
 * Only the counts that feed the root are required (metric_aggregate.js computes them from bronze records).
 * Works in the browser (window.MetricCore) and in Node (require('./metric_core.js')).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  class SolverError extends Error {
    constructor(message, details) { super(message); this.name = 'SolverError'; Object.assign(this, details || {}); }
  }

  function prepare(graph, rootId) {
    const byId = new Map(graph.nodes.map(n => [n.id, n]));
    if (!byId.has(rootId)) throw new SolverError(`'${rootId}' is not a node in the graph`, {node: rootId});
    const LEAF = new Set(['count', 'scalar_field']);
    if (!['base_measure', 'derived_ratio'].includes(byId.get(rootId).kind)) {
      throw new SolverError(`'${rootId}' is a ${byId.get(rootId).kind.replace('_', ' ')}; only measures and ratios can be solved`, {node: rootId});
    }

    // Only numeric inputs (sign or role) take part in the math. The sub-graph stops at counts: bronze records and
    // relationships sit below them and are turned into count values by metric_aggregate.js.
    const numeric = e => 'sign' in e || 'role' in e;
    const allInputs = new Map(graph.nodes.map(n => [n.id, []]));
    graph.edges.filter(numeric).forEach(e => allInputs.get(e.to).push(e));
    const keep = new Set([rootId]);
    const stack = [rootId];
    while (stack.length) {
      const u = stack.pop();
      allInputs.get(u).forEach(e => { if (!keep.has(e.from)) { keep.add(e.from); stack.push(e.from); } });
    }

    const nodes = graph.nodes.filter(n => keep.has(n.id));
    const edges = graph.edges.filter(e => numeric(e) && keep.has(e.to)).map((e, index) => ({...e, index}));
    const inputs = new Map(nodes.map(n => [n.id, []]));
    const outputs = new Map(nodes.map(n => [n.id, []]));
    edges.forEach(e => { inputs.get(e.to).push(e); outputs.get(e.from).push(e); });

    // rank = longest path from the root; sorting by rank puts every node after all the nodes it feeds
    const rank = {};
    const rk = id => {
      if (id in rank) return rank[id];
      rank[id] = id === rootId ? 0 : 1 + Math.max(...outputs.get(id).map(e => rk(e.to)));
      return rank[id];
    };
    nodes.forEach(n => rk(n.id));
    const order = nodes.map(n => n.id).sort((a, b) => rank[a] - rank[b]);
    const leaves = nodes.filter(n => LEAF.has(n.kind)).map(n => n.id);

    // A SUM input contributes sign x weight x value; weight defaults to 1.
    const coef = e => e.sign * (e.weight === undefined ? 1 : e.weight);

    const ratioInputs = id => ({
      numerator: inputs.get(id).find(e => e.role === 'numerator').from,
      denominator: inputs.get(id).find(e => e.role === 'denominator').from,
    });

    return {prepared: true, rootId, root: byId.get(rootId), byId, nodes, edges, inputs, outputs, leaves, rank, order, ratioInputs, coef};
  }

  function evaluate(prep, snapshot) {
    const vals = (snapshot && snapshot.values) || {};
    const missing = prep.leaves.filter(id => typeof vals[id] !== 'number' || !isFinite(vals[id]));
    if (missing.length) {
      throw new SolverError(`snapshot '${snapshot && snapshot.id}' is missing a number for ${missing.join(', ')}`, {period: snapshot && snapshot.id, missing});
    }
    const out = {};
    const ev = id => {
      if (id in out) return out[id];
      const n = prep.byId.get(id);
      let v;
      if (prep.leaves.includes(id)) v = vals[id];
      else if (n.operator === 'RATIO') {
        const {numerator, denominator} = prep.ratioInputs(id);
        const d = ev(denominator);
        if (d === 0) {
          throw new SolverError(`${n.label} can't be computed for '${snapshot.id}' because ${prep.byId.get(denominator).label} is zero`,
            {period: snapshot.id, node: id, denominator});
        }
        v = ev(numerator) / d;
      } else v = prep.inputs.get(id).reduce((s, e) => s + prep.coef(e) * ev(e.from), 0);
      out[id] = v;
      return v;
    };
    prep.nodes.forEach(n => ev(n.id));
    return {id: snapshot.id, values: out};
  }

  const closeTo = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

  return {prepare, evaluate, closeTo, SolverError};
});
