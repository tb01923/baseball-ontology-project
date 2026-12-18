/**
 * baseball_generator.js — random bronze records for the baseball ontology. No back end.
 *
 *   const bronze = BaseballGenerator.generate({seed: 42, seasons: [2022, 2023, 2024, 2025], teams: 6, gamesPerTeam: 60});
 *   bronze.player, bronze.team, bronze.ballpark, bronze.game, bronze.half_inning, bronze.plate_appearance, bronze.pitch
 *
 * Arrays are keyed by the graph's entity and event ids, and each record's fields are the graph's attributes and
 * relationships (a plate appearance's `batter` holds a player id). Counts are not computed here: metric_aggregate.js
 * turns these records into counts using the graph's definitions. Same seed, same data. Works in the browser
 * (window.BaseballGenerator) and in Node; from the command line it rewrites baseball.examples.json:
 *   node calculations/baseball_generator.js [seed]
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BaseballGenerator = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // League-average chance of each outcome per plate appearance (roughly a recent major-league season).
  const BASE_RATES = {
    STRIKEOUT: 0.227, WALK: 0.081, INTENTIONAL_WALK: 0.005, HIT_BY_PITCH: 0.011, SAC_FLY: 0.007, SAC_BUNT: 0.002,
    CATCHER_INTERFERENCE: 0.0005, SINGLE: 0.140, DOUBLE: 0.045, TRIPLE: 0.004, HOME_RUN: 0.031,
    REACHED_ON_ERROR: 0.008, FIELDERS_CHOICE: 0.005, BATTED_OUT: 0.4335,
  };
  const OUTS = {STRIKEOUT: 1, BATTED_OUT: 1, FIELDERS_CHOICE: 1, SAC_FLY: 1, SAC_BUNT: 1};
  const FIRST = ['Alex', 'Ben', 'Carlos', 'Dmitri', 'Eli', 'Felix', 'Gabe', 'Hiro', 'Ivan', 'Jalen', 'Kenji', 'Luis', 'Marco', 'Nate',
    'Oscar', 'Pedro', 'Quinn', 'Rafael', 'Sam', 'Theo', 'Uriel', 'Victor', 'Wes', 'Xavier', 'Yuki', 'Zane'];
  const LAST = ['Abreu', 'Baker', 'Castro', 'Diaz', 'Evans', 'Flores', 'Garcia', 'Hayes', 'Ito', 'Jones', 'Kim', 'Lopez', 'Moreno',
    'Nakamura', 'Ortiz', 'Perez', 'Quintana', 'Reyes', 'Santos', 'Torres', 'Ueda', 'Vargas', 'Walker', 'Xu', 'Young', 'Zimmer'];
  const CITIES = ['Harbor City', 'Pine Valley', 'Red Rock', 'Lakeside', 'Granite Falls', 'Bay Ridge', 'Cedar Point', 'Iron Hills'];
  const NICK = ['Mariners', 'Pioneers', 'Foxes', 'Comets', 'Miners', 'Herons', 'Owls', 'Bison'];

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function generate(opts = {}) {
    const seed = opts.seed ?? 42, seasons = opts.seasons || [2022, 2023, 2024, 2025];
    const nTeams = Math.max(2, Math.min(8, opts.teams || 6)), gamesPerTeam = opts.gamesPerTeam || 60;
    const R = rng(seed);
    const normal = () => Math.sqrt(-2 * Math.log(R() || 1e-12)) * Math.cos(2 * Math.PI * R());
    const mult = sd => Math.exp(sd * normal());               // lognormal talent multiplier around 1
    const pick = arr => arr[Math.floor(R() * arr.length)];
    const names = new Set();
    const name = () => { let n; do { n = `${pick(FIRST)} ${pick(LAST)}`; } while (names.has(n)); names.add(n); return n; };

    // ---------------------------------------------------------------- teams, parks, players
    const ballparks = [], teams = [], players = [];
    for (let t = 0; t < nTeams; t++) {
      ballparks.push({id: `park${t + 1}`, name: `${CITIES[t]} Park`, city: CITIES[t], hr_factor: 0.85 + 0.3 * R(), triple_factor: 0.7 + 0.8 * R()});
      teams.push({id: `team${t + 1}`, name: `${CITIES[t]} ${NICK[t]}`, hitters: [], pitchers: []});
    }
    let pid = 0;
    const newPlayer = (bats, throws) => ({id: `p${String(++pid).padStart(3, '0')}`, full_name: name(), bats, throws});
    teams.forEach((team, t) => {
      for (let i = 0; i < 9; i++) {
        const p = newPlayer(R() < 0.12 ? 'S' : R() < 0.4 ? 'L' : 'R', R() < 0.25 ? 'L' : 'R');
        p.hit = {contact: mult(0.10), power: mult(0.25), eye: mult(0.22), whiff: mult(0.18), speed: mult(0.3)};
        players.push(p); team.hitters.push(p);
      }
      for (let i = 0; i < 6; i++) {
        const p = newPlayer(R() < 0.3 ? 'L' : 'R', R() < 0.3 ? 'L' : 'R');
        p.pitch = {stuff: mult(0.18), control: mult(0.2), hr: mult(0.18), starter: i < 4};
        players.push(p); team.pitchers.push(p);
      }
    });
    // one two-way player: bats in the first team's lineup and also starts every fifth game
    const twoWay = teams[0].hitters[2];
    twoWay.pitch = {stuff: mult(0.15), control: mult(0.15), hr: mult(0.15), starter: true};
    teams[0].pitchers.unshift(twoWay);

    // ---------------------------------------------------------------- outcome model
    const outcomeProbs = (h, p, park, hand) => {
      const platoon = hand === 'same' ? 1.06 : 0.96;            // same-handed matchups favour the pitcher
      const w = {...BASE_RATES};
      w.STRIKEOUT *= h.whiff * p.stuff * platoon;
      w.WALK *= h.eye / p.control; w.INTENTIONAL_WALK *= h.power * h.power;
      w.SINGLE *= h.contact / platoon; w.DOUBLE *= h.contact * Math.sqrt(h.power) / platoon;
      w.TRIPLE *= h.speed * park.triple_factor; w.HOME_RUN *= h.power * p.hr * park.hr_factor / platoon;
      w.REACHED_ON_ERROR *= Math.sqrt(h.speed);
      const total = Object.values(w).reduce((a, b) => a + b, 0);
      return Object.entries(w).map(([k, v]) => [k, v / total]);
    };
    const draw = probs => { let u = R(); for (const [k, v] of probs) { if ((u -= v) <= 0) return k; } return probs[probs.length - 1][0]; };

    // pitch sequence consistent with the outcome; results are bb:PitchResult codes
    function pitchesFor(outcome) {
      if (outcome === 'INTENTIONAL_WALK') return [];          // signalled from the dugout: no pitches thrown
      const seq = []; let b = 0, s = 0;
      const add = r => { seq.push({balls_before: b, strikes_before: s, result: r}); };
      const ball = () => { add(R() < 0.015 ? 'AUTOMATIC_BALL' : 'BALL'); b++; };
      const strike = () => { const r = R(); add(r < 0.45 ? 'CALLED_STRIKE' : r < 0.75 ? 'SWINGING_STRIKE' : 'FOUL'); s++; };
      const foulWithTwo = () => add('FOUL');
      if (outcome === 'WALK') {
        while (b < 4) { if (s < 2 && R() < 0.4) strike(); else if (s === 2 && R() < 0.25) foulWithTwo(); else ball(); }
        return seq;
      }
      if (outcome === 'STRIKEOUT') {
        while (s < 2) { if (b < 3 && R() < 0.35) ball(); else strike(); }
        while (R() < 0.3) { if (b < 3 && R() < 0.5) ball(); else foulWithTwo(); }
        add(R() < 0.25 ? 'CALLED_STRIKE' : R() < 0.9 ? 'SWINGING_STRIKE' : 'FOUL_TIP'); return seq;
      }
      const len = Math.floor(R() * 5);                         // balls and strikes before the final pitch
      for (let i = 0; i < len; i++) { if (b < 3 && R() < 0.45) ball(); else if (s < 2) strike(); else foulWithTwo(); }
      add(outcome === 'HIT_BY_PITCH' ? 'HIT_BY_PITCH' : outcome === 'CATCHER_INTERFERENCE' ? 'SWINGING_STRIKE' : 'IN_PLAY');
      return seq;
    }

    // ---------------------------------------------------------------- schedule and games
    const games = [], halfInnings = [], plateAppearances = [], pitches = [];
    let gid = 0, hid = 0, paid = 0, pchid = 0;
    seasons.forEach((season, si) => {
      if (si > 0) players.forEach(p => {                       // talent drifts between seasons (aging)
        if (p.hit) { p.hit.power *= mult(0.08) * 1.03; p.hit.whiff *= mult(0.06) * 1.02; p.hit.contact *= mult(0.04) * 0.99; p.hit.eye *= mult(0.06) * 1.01; }
        if (p.pitch) { p.pitch.stuff *= mult(0.06); p.pitch.control *= mult(0.06); }
      });
      const rotation = teams.map(() => 0), totalGames = (nTeams * gamesPerTeam) / 2;
      const start = Date.UTC(season, 3, 1), span = 180 * 864e5;
      for (let g = 0; g < totalGames; g++) {
        const home = g % nTeams, away = (home + 1 + Math.floor(g / nTeams) % (nTeams - 1)) % nTeams;
        const game = {id: `g${++gid}`, game_date: new Date(start + Math.floor(span * g / totalGames)).toISOString().slice(0, 10), season,
          game_type: 'REGULAR_SEASON', played_at: ballparks[home].id, home_team: teams[home].id, away_team: teams[away].id};
        games.push(game);
        const park = ballparks[home]; let paInGame = 0;
        const sides = [away, home].map(t => {
          const starters = teams[t].pitchers.filter(p => p.pitch.starter);
          const sp = starters[rotation[t]++ % starters.length];
          return {team: teams[t], order: 0, pitcher: sp, pitchesThrown: 0, bullpen: teams[t].pitchers.filter(p => !p.pitch.starter)};
        });
        for (let inning = 1; inning <= 9; inning++) {
          for (const isTop of [true, false]) {
            const bat = sides[isTop ? 0 : 1], fld = sides[isTop ? 1 : 0];
            const hi = {id: `h${++hid}`, in_game: game.id, inning, is_top: isTop, batting_team: bat.team.id, fielding_team: fld.team.id};
            halfInnings.push(hi);
            let outs = 0, onBase = 0;
            while (outs < 3) {
              if (fld.pitchesThrown > 90 + 20 * R() && fld.bullpen.length) {   // pitching change between batters
                fld.pitcher = pick(fld.bullpen.filter(p => p !== fld.pitcher)) || fld.pitcher; fld.pitchesThrown = 0;
              }
              const h = bat.team.hitters[bat.order % 9], p = fld.pitcher;
              const batSide = h.bats === 'S' ? (p.throws === 'L' ? 'R' : 'L') : h.bats;
              const pa = {id: `pa${++paid}`, in_half_inning: hi.id, batter: h.id, pitcher_of_record: p.id,
                bat_side: batSide, pitch_hand: p.throws, outs_before: outs, pa_number_in_game: ++paInGame, outcome: null};
              // rare: the third out is made on the bases mid-plate-appearance; no outcome, same batter leads off next inning
              if (outs === 2 && onBase > 0 && R() < 0.01) {
                const partial = pitchesFor('BATTED_OUT').slice(0, -1).slice(0, 2);
                partial.forEach((x, k) => pitches.push({id: `pt${++pchid}`, in_plate_appearance: pa.id, pitch_number: k + 1,
                  thrown_by: p.id, batter_faced: h.id, ...x}));
                fld.pitchesThrown += partial.length; plateAppearances.push(pa); outs = 3; break;
              }
              const outcome = draw(outcomeProbs(h.hit, p.pitch, park, batSide === p.throws ? 'same' : 'opposite'));
              pa.outcome = outcome;
              const seq = pitchesFor(outcome);
              seq.forEach((x, k) => pitches.push({id: `pt${++pchid}`, in_plate_appearance: pa.id, pitch_number: k + 1,
                thrown_by: p.id, batter_faced: h.id, ...x}));
              fld.pitchesThrown += seq.length;
              plateAppearances.push(pa);
              outs += OUTS[outcome] || 0;
              if (outcome === 'HOME_RUN') onBase = 0; else if (!OUTS[outcome] || outcome === 'FIELDERS_CHOICE') onBase = Math.min(3, onBase + 1);
              bat.order++;
            }
          }
        }
      }
    });
    const player = players.map(({hit, pitch, ...rest}) => rest);
    const team = teams.map(({hitters, pitchers, ...t}) => t);
    const ballpark = ballparks.map(({hr_factor, triple_factor, ...b}) => b);
    return {seed, seasons, player, team, ballpark, game: games, half_inning: halfInnings, plate_appearance: plateAppearances, pitch: pitches};
  }

  return {generate, BASE_RATES};
});

// Command line: rewrite baseball.examples.json from generated data, counted by metric_aggregate.js using the graph.
if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  const G = module.exports, fs = require('fs'), path = require('path');
  const graph = JSON.parse(fs.readFileSync(path.join(__dirname, '../ontology/baseball_graph.json'), 'utf8'));
  const agg = require('./metric_aggregate.js').create(graph);
  const seed = +(process.argv[2] || 42);
  const bronze = G.generate({seed});
  const perBatter = agg.aggregate(bronze, {groupBy: 'bb:Dim_Batter'}).groups;
  const total = g => Object.values(g).reduce((a, b) => a + b, 0);
  const topId = Object.keys(perBatter).sort((a, b) => total(perBatter[b]) - total(perBatter[a]))[0];
  const top = bronze.player.find(p => p.id === topId);
  const snaps = agg.aggregate(bronze, {scope: {'bb:Dim_Batter': topId}, groupBy: 'bb:Dim_Season'}).groups;
  const file = path.join(__dirname, '../ontology/baseball.examples.json');
  fs.writeFileSync(file, JSON.stringify({
    description: `Generated by baseball_generator.js (seed ${seed}) and counted by metric_aggregate.js: season counts for ${top.full_name} (${topId}) as a batter. Used by the solver's "Fill with example values" button.`,
    snapshots: snaps}, null, 2));
  console.log(`wrote ${file}: ${top.full_name}, ${Object.keys(snaps).join(', ')}; ${bronze.plate_appearance.length} plate appearances, ${bronze.pitch.length} pitches generated`);
}
