/**
 * metric_aggregate.js — bronze to silver: turn event records into count values, driven only by the graph.
 *
 *   const agg = MetricAggregate.create(graph);
 *   agg.aggregate(bronze, {scope: {'bb:Dim_Batter': 'p016'}, groupBy: 'bb:Dim_Season'})
 *     -> { groups: { "2022": { singles: 50, doubles: 13, ... }, ... }, scanned: { plate_appearance: 57383 } }
 *
 * bronze holds one array of records per entity or event node, keyed by node id: { player: [...], plate_appearance: [...] }.
 * Each record has an `id`, its attributes, and one field per relationship holding the id of the record it refers to
 * (a plate appearance's `batter` field holds a player id).
 *
 * For every count node the graph says which event it reads (`of`) and which records qualify (`where`). Scope and
 * grouping are given as dimension IRIs; each event's own dimension paths say how to reach that dimension from its
 * records, so the same dimension can follow a different path on different events (a pitch's batter is `batter_faced`).
 * groupFormat 'month' groups a date dimension by YYYY-MM. Every group gets every count, zero-filled.
 * Works in the browser (window.MetricAggregate) and in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetricAggregate = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function create(graph) {
    const byId = new Map(graph.nodes.map(n => [n.id, n]));
    const rel = new Map(graph.nodes.map(n => [n.id, new Map()]));
    graph.edges.forEach(e => { if ('relationship' in e) rel.get(e.from).set(e.relationship, e.to); });
    const counts = graph.nodes.filter(n => n.kind === 'count');
    const countsByEvent = new Map();
    counts.forEach(c => { if (!countsByEvent.has(c.of)) countsByEvent.set(c.of, []); countsByEvent.get(c.of).push(c); });

    function dimensionPath(eventId, dim) {
      const d = (byId.get(eventId).dimensions || []).find(x => x.iri === dim);
      if (!d) throw new Error(`${byId.get(eventId).label} has no dimension ${dim}, so its counts can't be scoped or grouped by it`);
      return d.path.split('.');
    }

    function aggregate(bronze, {scope = {}, groupBy = null, groupFormat = null, countIds = null} = {}) {
      const indexes = new Map();
      const index = nodeId => {
        if (!indexes.has(nodeId)) indexes.set(nodeId, new Map((bronze[nodeId] || []).map(r => [r.id, r])));
        return indexes.get(nodeId);
      };
      // follow a dimension path from a record: relationships hop to the referenced record; the last step is an
      // attribute, or a relationship whose referenced id is the value
      const resolve = (nodeId, record, segs) => {
        let cur = nodeId, rec = record;
        for (let k = 0; k < segs.length; k++) {
          const seg = segs[k], target = rel.get(cur).get(seg);
          if (target) {
            if (k === segs.length - 1) return rec[seg];
            rec = index(target).get(rec[seg]);
            if (!rec) return undefined;
            cur = target;
          } else return k === segs.length - 1 ? rec[seg] : undefined;
        }
        return undefined;
      };
      const wanted = countIds ? counts.filter(c => countIds.includes(c.id)) : counts;
      const groups = {}, scanned = {};
      const blank = () => Object.fromEntries(wanted.map(c => [c.id, 0]));
      const matches = (rec, where) => Object.entries(where).every(([k, v]) => Array.isArray(v) ? v.includes(rec[k]) : rec[k] === v);
      for (const [eventId, cs] of countsByEvent) {
        const mine = cs.filter(c => wanted.includes(c));
        if (!mine.length) continue;
        const scopePaths = Object.entries(scope).map(([dim, value]) => [dimensionPath(eventId, dim), value]);
        const groupPath = groupBy ? dimensionPath(eventId, groupBy) : null;
        const records = bronze[eventId] || [];
        scanned[eventId] = records.length;
        for (const rec of records) {
          if (!scopePaths.every(([p, v]) => String(resolve(eventId, rec, p)) === String(v))) continue;
          let key = groupPath ? resolve(eventId, rec, groupPath) : 'all';
          if (key === undefined || key === null) continue;
          key = groupFormat === 'month' ? String(key).slice(0, 7) : String(key);
          const g = groups[key] || (groups[key] = blank());
          for (const c of mine) if (matches(rec, c.where)) g[c.id] += 1;
        }
      }
      const sorted = Object.fromEntries(Object.keys(groups).sort().map(k => [k, groups[k]]));
      return {groups: sorted, scanned};
    }

    // Value of one dimension for every record of an event (for example, to list the batters that appear).
    function dimensionValues(bronze, eventId, dim) {
      const segs = dimensionPath(eventId, dim), out = new Set();
      const recs = bronze[eventId] || [];
      const indexes = new Map();
      const index = nodeId => indexes.get(nodeId) || indexes.set(nodeId, new Map((bronze[nodeId] || []).map(x => [x.id, x]))).get(nodeId);
      for (const rec of recs) {
        let cur = eventId, x = rec, v;
        for (let k = 0; k < segs.length; k++) {
          const t = rel.get(cur).get(segs[k]);
          if (t && k < segs.length - 1) { x = index(t).get(x[segs[k]]); cur = t; if (!x) break; }
          else { v = x[segs[k]]; break; }
        }
        if (v !== undefined && v !== null) out.add(v);
      }
      return [...out];
    }

    return {aggregate, dimensionValues, counts: counts.map(c => c.id)};
  }

  return {create};
});
