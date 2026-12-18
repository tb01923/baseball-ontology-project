/**
 * trend.js — "Why is it trending?"  (three or more snapshots, treated as evenly spaced)
 *
 *   trend(prep, evaluatedSnapshots) -> results
 *     prep:               MetricCore.prepare(graph, rootId)
 *     evaluatedSnapshots: [ MetricCore.evaluate(prep, snapshot), ... ]   three or more, in time order
 *
 * Each snapshot is compared with the first (a fixed baseline) using comparison.js.
 * An ordinary-least-squares slope is then fitted to each node's and each edge's effects over time.
 * Because a slope is linear in its inputs, the leaf slopes add up exactly to the slope of the root.
 * With few periods this describes the pattern; it does not test whether the trend is real.
 *
 * results = {
 *   solver: 'trend', root, periods: [id...], root_values: [...], slope,
 *   nodes: { id: { values: [...], effects: [...], slope } },   // effects[0] is 0 (the baseline)
 *   edges: [ { index, from, to, role?, sign?, effects: [...], slope } ],
 *   check: { leaf_sum, slope, pass }
 * }
 * projectLeaves(...) supports a projection check: fit the earlier periods, project the latest, explain the gap.
 * Depends on comparison.js only.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./comparison.js'));
  else root.MetricTrend = factory(root.MetricComparison);
})(typeof self !== 'undefined' ? self : this, function (Comparison) {
  'use strict';
  const closeTo = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

  function olsSlope(ys) {
    const n = ys.length, tBar = (n - 1) / 2, yBar = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    ys.forEach((y, t) => { num += (t - tBar) * (y - yBar); den += (t - tBar) ** 2; });
    return num / den;
  }

  function trend(prep, snapshots) {
    if (!prep || !prep.prepared) throw new Error('pass the result of MetricCore.prepare(graph, rootId)');
    if (!Array.isArray(snapshots) || snapshots.length < 3) throw new Error('trend needs three or more snapshots');
    const rootId = prep.rootId;
    const values = snapshots.map(s => s.values);
    const steps = snapshots.slice(1).map(s => Comparison.comparison(prep, snapshots[0], s));

    const nodes = {};
    prep.nodes.forEach(n => {
      const effects = [0, ...steps.map(r => r.nodes[n.id].effect)];
      nodes[n.id] = {values: values.map(v => v[n.id]), effects, slope: olsSlope(effects)};
    });
    const edges = prep.edges.map(e => {
      const effects = [0, ...steps.map(r => r.edges[e.index].effect)];
      return {...e, effects, slope: olsSlope(effects)};
    });
    const rootValues = values.map(v => v[rootId]);
    const slope = olsSlope(rootValues);
    const leafSum = prep.leaves.reduce((s, id) => s + nodes[id].slope, 0);
    return {
      solver: 'trend', root: rootId, periods: snapshots.map(s => s.id), root_values: rootValues, slope, nodes, edges,
      check: {leaf_sum: leafSum, slope, pass: closeTo(leafSum, slope)},
    };
  }

  /**
   * projectLeaves(prep, prior, t) -> raw snapshot { id, values } of scalar-field values at time index t,
   * each taken from that field's own straight-line fit through the prior evaluated snapshots (t = 0, 1, ...).
   * Used to project the latest period from the earlier ones: evaluate the result with MetricCore.evaluate,
   * then comparison(prep, projectedEvaluated, actualEvaluated) explains the gap between projection and actual.
   * Projecting the inputs (rather than the root directly) keeps the projection consistent with the tree,
   * so the gap reconciles exactly.
   */
  function projectLeaves(prep, prior, t, id) {
    if (!prep || !prep.prepared) throw new Error('pass the result of MetricCore.prepare(graph, rootId)');
    if (!Array.isArray(prior) || prior.length < 2) throw new Error('a projection needs at least two earlier snapshots');
    const n = prior.length, tBar = (n - 1) / 2, values = {};
    prep.leaves.forEach(leaf => {
      const ys = prior.map(s => s.values[leaf]);
      const yBar = ys.reduce((a, b) => a + b, 0) / n;
      values[leaf] = yBar + olsSlope(ys) * (t - tBar);
    });
    return {id: id || `projected t=${t}`, values};
  }

  return {trend, olsSlope, projectLeaves};
});
