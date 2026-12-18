/**
 * comparison.js — "Why is it different from what we expected? Why did it change?"  (two snapshots)
 *
 *   comparison(prep, reference, subject) -> results
 *     prep:               MetricCore.prepare(graph, rootId)
 *     reference, subject: MetricCore.evaluate(prep, snapshot)   -> { id, values }
 *
 * Exact attribution of root(subject) - root(reference) to every node.
 * RATIO nodes split their change with the symmetric (two-factor Shapley) rule:
 *   numerator part   = (N1 - N0) x (1/D0 + 1/D1) / 2
 *   denominator part = (N0 + N1) / 2 x (1/D1 - 1/D0)
 * SUM nodes pass their effect down in proportion to each input's weighted, signed change.
 * Leaf effects add up exactly to the root's change.
 *
 * results = {
 *   solver: 'comparison', root, reference, subject, change,
 *   nodes: { id: { reference_value, subject_value, effect } },
 *   edges: [ { index, from, to, role?, sign?, effect } ],
 *   offsets: [ nodeId ],   // nodes whose inputs moved but cancelled out (their inputs get no effect)
 *   check: { leaf_sum, change, pass }
 * }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricComparison = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const closeTo = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  const requirePrep = prep => { if (!prep || !prep.prepared) throw new Error('pass the result of MetricCore.prepare(graph, rootId)'); };

  function comparison(prep, reference, subject) {
    requirePrep(prep);
    const rootId = prep.rootId, A = reference.values, B = subject.values;
    const change = B[rootId] - A[rootId];
    const E = {[rootId]: change};
    const edges = prep.edges.map(e => ({...e, effect: 0}));
    const offsets = [];

    prep.order.forEach(id => {
      const n = prep.byId.get(id);
      if (prep.leaves.includes(id)) return;          // counts are inputs, not computed here
      const eu = E[id] || 0;
      const du = B[id] - A[id];
      const ins = prep.inputs.get(id);
      let parts;
      if (n.operator === 'SUM') parts = ins.map(e => prep.coef(e) * (B[e.from] - A[e.from]));
      else {
        const {numerator, denominator} = prep.ratioInputs(id);
        const N0 = A[numerator], N1 = B[numerator], D0 = A[denominator], D1 = B[denominator];
        parts = ins.map(e => e.role === 'numerator' ? (N1 - N0) * 0.5 * (1 / D0 + 1 / D1) : 0.5 * (N0 + N1) * (1 / D1 - 1 / D0));
      }
      if (du === 0 && eu !== 0 && parts.some(p => p !== 0)) offsets.push(id);
      ins.forEach((e, k) => {
        const flow = du ? eu * parts[k] / du : 0;
        edges[e.index].effect = flow;
        E[e.from] = (E[e.from] || 0) + flow;
      });
    });

    const nodes = {};
    prep.nodes.forEach(n => { nodes[n.id] = {reference_value: A[n.id], subject_value: B[n.id], effect: E[n.id] || 0}; });
    const leafSum = prep.leaves.reduce((s, id) => s + nodes[id].effect, 0);
    return {
      solver: 'comparison', root: rootId, reference: reference.id, subject: subject.id, change, nodes, edges, offsets,
      check: {leaf_sum: leafSum, change, pass: closeTo(leafSum, change)},
    };
  }

  return {comparison};
});
