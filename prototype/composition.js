/**
 * composition.js — "What is the number made of?"  (one snapshot)
 *
 *   composition(prep, evaluated) -> results
 *     prep:      MetricCore.prepare(graph, rootId)
 *     evaluated: MetricCore.evaluate(prep, snapshot)   -> { id, values }
 *
 * The root's value is split down numerator paths. At a SUM node each input gets
 * parent share x (sign x weight x input / parent). At a RATIO node the numerator carries the whole
 * share; the denominator is the yardstick and carries none. Inputs under a yardstick
 * report only their share of their parent. Leaf contributions add up to the root value.
 *
 * results = {
 *   solver: 'composition', root, period,
 *   nodes: { id: { value, contribution } },              // contribution null = yardstick
 *   edges: [ { index, from, to, role?, sign?, contribution, share_of_parent } ],
 *   check: { leaf_sum, root_value, pass }
 * }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricComposition = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const closeTo = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  const requirePrep = prep => { if (!prep || !prep.prepared) throw new Error('pass the result of MetricCore.prepare(graph, rootId)'); };

  function composition(prep, evaluated) {
    requirePrep(prep);
    const rootId = prep.rootId, V = evaluated.values;
    const C = {[rootId]: V[rootId]};
    const edges = prep.edges.map(e => ({...e, contribution: null, share_of_parent: null}));

    prep.order.forEach(id => {
      const n = prep.byId.get(id);
      if (prep.leaves.includes(id)) return;          // counts are inputs, not computed here
      const vu = V[id];
      const cu = id in C ? C[id] : null;
      prep.inputs.get(id).forEach(e => {
        const out = edges[e.index];
        if (n.operator === 'SUM') out.share_of_parent = vu ? prep.coef(e) * V[e.from] / vu : null;
        if (cu === null) return;                          // this node is under a yardstick
        let flow;
        if (n.operator === 'RATIO') flow = e.role === 'numerator' ? cu : null;
        else flow = vu ? cu * prep.coef(e) * V[e.from] / vu : 0;
        if (flow === null) return;                        // denominator: the yardstick
        out.contribution = flow;
        C[e.from] = (C[e.from] || 0) + flow;
      });
    });

    const nodes = {};
    prep.nodes.forEach(n => { nodes[n.id] = {value: V[n.id], contribution: n.id in C ? C[n.id] : null}; });
    const leafSum = prep.leaves.reduce((s, id) => s + (nodes[id].contribution || 0), 0);
    return {
      solver: 'composition', root: rootId, period: evaluated.id, nodes, edges,
      check: {leaf_sum: leafSum, root_value: V[rootId], pass: closeTo(leafSum, V[rootId])},
    };
  }

  return {composition};
});
