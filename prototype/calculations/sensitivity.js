/**
 * sensitivity.js — "What would move it, and by how much?"  (one snapshot)
 *
 *   sensitivity(prep, evaluated) -> results
 *     prep:      MetricCore.prepare(graph, rootId)
 *     evaluated: MetricCore.evaluate(prep, snapshot)   -> { id, values }
 *
 * Elasticity of the root to every node: the % change in the root for a 1% change in
 * that node, holding everything else fixed. Computed by the chain rule from the root down.
 * Local elasticities: SUM input = sign x weight x input / parent; RATIO numerator = +1, denominator = -1.
 * A node reached by several paths sums the elasticities along them.
 * These are local (small-move) effects; use comparison for a large change.
 *
 * results = {
 *   solver: 'sensitivity', root, period, root_value,
 *   nodes: { id: { value, elasticity, effect_of_1pct } },  // effect_of_1pct in root units
 *   edges: [ { index, from, to, role?, sign?, elasticity } ]
 * }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricSensitivity = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const closeTo = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  const requirePrep = prep => { if (!prep || !prep.prepared) throw new Error('pass the result of MetricCore.prepare(graph, rootId)'); };

  function sensitivity(prep, evaluated) {
    requirePrep(prep);
    const rootId = prep.rootId, V = evaluated.values;
    const S = {[rootId]: 1};
    const edges = prep.edges.map(e => ({...e, elasticity: 0}));

    prep.order.forEach(id => {
      const n = prep.byId.get(id);
      if (prep.leaves.includes(id)) return;          // counts are inputs, not computed here
      const su = S[id] || 0, vu = V[id];
      prep.inputs.get(id).forEach(e => {
        const local = n.operator === 'RATIO' ? (e.role === 'numerator' ? 1 : -1) : (vu ? prep.coef(e) * V[e.from] / vu : 0);
        const flow = su * local;
        edges[e.index].elasticity = flow;
        S[e.from] = (S[e.from] || 0) + flow;
      });
    });

    const rootValue = V[rootId];
    const nodes = {};
    prep.nodes.forEach(n => {
      const el = S[n.id] || 0;
      nodes[n.id] = {value: V[n.id], elasticity: el, effect_of_1pct: rootValue * el / 100};
    });
    return {solver: 'sensitivity', root: rootId, period: evaluated.id, root_value: rootValue, nodes, edges};
  }

  return {sensitivity};
});
