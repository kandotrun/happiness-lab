'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const E = require('./engine.js');
const near = (a, b, tolerance = 1e-8) => {
  assert.ok(Number.isFinite(a) && Number.isFinite(b), `Expected finite values, got ${a} and ${b}`);
  assert.ok(Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b)), `${a} != ${b}`);
};

test('Gini matches known values including equal and zero resources', () => {
  assert.equal(E.gini([1, 1, 1, 1]), 0);
  assert.equal(E.gini([0, 0, 0]), 0);
  near(E.gini([0, 0, 0, 4]), .75);
  near(E.gini([1, 2, 3]), 2 / 9);
  assert.equal(E.gini([]), 0);
});
test('fixed seed reproduces every snapshot and independent seed changes outcomes', () => {
  const a = E.simulate({ n: 25, steps: 12 });
  assert.deepEqual(a, E.simulate({ n: 25, steps: 12 }));
  assert.notDeepEqual(a.final.agents, E.simulate({ n: 25, steps: 12, seed: 41 }).final.agents);
  assert.equal(a.history.length, 13);
  assert.equal(a.final, a.history.at(-1));
});
test('exchange conserves total wealth with or without redistribution', () => {
  for (const wealthTax of [0, .01, .5, 1]) {
    const run = E.simulate({ mode: 'exchange', n: 40, steps: 200, risk: .8, advantage: .5, wealthTax });
    for (const s of run.history) {
      near(s.metrics.totalWealth, 4000);
      near(s.metrics.stockFlowResidual, 0);
      assert.equal(s.metrics.output, 0);
      assert.equal(s.metrics.consumption, 0);
      assert.equal(s.metrics.publicSpending, 0);
    }
  }
});
test('stock-flow identity and balanced budget hold under varied policies', () => {
  for (const config of [ {}, { wealthTax: .2, incomeTax: .7, publicShare: 1 }, { hours: 0, wealthTax: 1 }, { publicShare: 0, capitalShare: 1, productivityGrowth: .03, hours: 70 } ]) {
    const run = E.simulate({ ...config, n: 30, steps: 160, risk: .6, advantage: .5 });
    for (let t = 1; t < run.history.length; t++) {
      const m = run.history[t].metrics, old = run.history[t - 1].metrics;
      near(m.totalWealth - old.totalWealth, m.output - m.consumption - m.publicSpending);
      near(m.taxRevenue, m.cashTransfers + m.publicSpending);
      near(m.stockFlowResidual, 0, 1e-7);
    }
  }
});
test('all snapshots remain finite and nonnegative at parameter extremes', () => {
  for (const mode of ['exchange', 'society']) {
    for (const hours of [0, 70]) {
      const run = E.simulate({ mode, hours, n: 20, steps: 300, wealthTax: .95, incomeTax: .95, risk: .8, advantage: .5, initialInequality: 2, productivityGrowth: .03 });
      for (const s of run.history) for (const a of s.agents) {
        for (const key of ['wealth', 'income', 'consumption', 'life', 'affect', 'leisure', 'social']) assert.ok(Number.isFinite(a[key]) && a[key] >= 0, key);
        assert.ok(a.life <= 10 && a.affect <= 10);
        for (const key of ['material', 'security', 'leisure', 'social', 'comparison', 'adaptation']) assert.ok(a.components[key] >= 0 && a.components[key] <= 1);
      }
    }
  }
});
test('flat redistribution contracts Gini exactly without other processes', () => {
  const run = E.simulate({ mode: 'exchange', n: 40, steps: 1, risk: 0, wealthTax: .3, initialInequality: 1 });
  near(run.final.metrics.gini, run.history[0].metrics.gini * .7);
  const equal = E.simulate({ mode: 'exchange', risk: 0, wealthTax: 0, initialInequality: 0, steps: 2 });
  near(equal.final.metrics.gini, 0);
  near(equal.final.metrics.top10Share, .1);
});
test('normalization bounds invalid inputs and normalizes normative weights', () => {
  const p = E.normalizeParams({ n: -1, steps: Infinity, risk: NaN, hours: 800, wealthTax: -2, seed: -1, weights: { material: 1, security: 1, leisure: 1, social: 1 } });
  assert.equal(p.n, 10); assert.equal(p.steps, 120); assert.equal(p.hours, 70); assert.equal(p.wealthTax, 0);
  assert.deepEqual(p.weights, { material: .25, security: .25, leisure: .25, social: .25 });
  assert.deepEqual(E.normalizeParams({ weights: { material: 0, security: 0, leisure: 0, social: 0 } }).weights, E.DEFAULT_WEIGHTS);
  assert.equal(p.seed, 4294967295);
});
test('fast final-only run equals full history run; snapshots are independent', () => {
  const config = { n: 50, steps: 25 };
  const full = E.simulate(config), fast = E.simulate(config, { recordHistory: false });
  assert.deepEqual(fast.final, full.final);
  assert.equal(fast.history.length, 1);
  const before = full.final.agents[0].components.weighted.material;
  full.history[0].agents[0].components.weighted.material = 999;
  assert.equal(full.final.agents[0].components.weighted.material, before);
  assert.equal(E.simulate({ steps: 0 }, { recordHistory: false }).final.t, 0);
});
test('normative weights change welfare but never the economic allocation', () => {
  const a = E.simulate({ n: 30, steps: 12 }), b = E.simulate({ n: 30, steps: 12, weights: { material: 1, security: 0, leisure: 0, social: 0 } });
  assert.deepEqual(a.final.agents.map(x => x.wealth), b.final.agents.map(x => x.wealth));
  assert.notEqual(a.final.metrics.meanLife, b.final.metrics.meanLife);
});
test('exchange ignores society-only fiscal shares, output and hours', () => {
  const a = E.simulate({ mode: 'exchange', n: 30, steps: 10, publicShare: 0, hours: 0 });
  const b = E.simulate({ mode: 'exchange', n: 30, steps: 10, publicShare: 1, hours: 70 });
  assert.deepEqual(a.final, b.final);
});
test('lower20Life follows income rank rather than happiness rank', () => {
  const agents = Array.from({ length: 10 }, (_, id) => ({ id, wealth: 100, income: id + 1, life: 10 - id, affect: 5, leisure: .5, social: .5 }));
  const m = E.summarize(agents);
  assert.equal(m.lower20Life, 9.5);
  assert.equal(m.bottom20Wellbeing, 1.5);
  assert.equal(m.lower20, 9.5);
  assert.equal(m.incomeQuintiles[0].meanLife, 9.5);
});

test('Gini stays finite and scale invariant when weighted totals overflow', () => {
  const max = Number.MAX_VALUE;
  near(E.gini([max, max]), 0);
  near(E.gini([0, max]), .5);
  near(E.gini([max / 4, max / 2, max]), E.gini([1, 2, 4]));
});

test('relative poverty excludes the half-median boundary and uses the selected resource', () => {
  const agents = [4, 5, 10, 12, 20].map((income, id) => ({
    id, income, wealth: 100, life: 5, affect: 5, leisure: .5, social: .5,
  }));
  const society = E.summarize(agents);
  assert.equal(society.medianIncome, 10);
  assert.equal(society.relativePoverty, 1 / 5);
  assert.equal(E.summarize(agents, {}, 'exchange').relativePoverty, 0);
});

test('normalizeParams falls back to defaults for null, blank string, and boolean inputs', () => {
  const p = E.normalizeParams({
    hours: '', steps: '   ', wealthTax: null, incomeTax: false, n: true,
    weights: { material: '', security: null, leisure: false, social: '0.25' },
  });
  assert.equal(p.hours, E.DEFAULTS.hours);
  assert.equal(p.steps, E.DEFAULTS.steps);
  assert.equal(p.wealthTax, E.DEFAULTS.wealthTax);
  assert.equal(p.incomeTax, E.DEFAULTS.incomeTax);
  assert.equal(p.n, E.DEFAULTS.n);
  near(p.weights.material, E.DEFAULT_WEIGHTS.material);
  near(p.weights.security, E.DEFAULT_WEIGHTS.security);
  near(p.weights.leisure, E.DEFAULT_WEIGHTS.leisure);
  near(p.weights.social, E.DEFAULT_WEIGHTS.social);
});

test('summarize keeps quintiles and lower20Life finite for fewer than five agents', () => {
  for (const count of [1, 2, 3, 4]) {
    const agents = Array.from({ length: count }, (_, id) => ({
      id, wealth: (id + 1) * 10, income: (id + 1) * 5, life: id + 2, affect: 5, leisure: .5, social: .5,
    }));
    const m = E.summarize(agents);
    assert.ok(Number.isFinite(m.lower20Life), `lower20Life for n=${count}`);
    assert.equal(m.lower20Life, 2);
    for (const q of m.incomeQuintiles) {
      assert.ok(Number.isFinite(q.meanLife) && Number.isFinite(q.meanIncome) && Number.isFinite(q.meanWealth));
    }
  }
});

test('large finite incomes preserve the median and relative poverty cutoff', () => {
  const agents = [1, 1e308, 1e308, 1e308].map((income, id) => ({
    id, income, wealth: 1, life: 5, affect: 5, leisure: 1, social: 1
  }));
  const result = E.summarize(agents);
  assert.equal(result.medianIncome, 1e308);
  assert.equal(result.relativePoverty, 0.25);
  near(result.meanIncome, 7.5e307);
});

test('averaging three maximum finite incomes stays finite', () => {
  const agents = [0, 1, 2].map(id => ({
    id, income: Number.MAX_VALUE, wealth: 1, life: 5, affect: 5, leisure: 1, social: 1
  }));
  assert.equal(E.summarize(agents).meanIncome, Number.MAX_VALUE);
});

test('top wealth share is independent of units even when the sum overflows', () => {
  const agents = Array.from({ length: 20 }, (_, id) => ({
    id, income: 1, wealth: Number.MAX_VALUE, life: 1, leisure: 1, social: 1, affect: 1
  }));
  near(E.summarize(agents).top10Share, .1);
  agents[0].wealth = 0;
  near(E.summarize(agents).top10Share, 2 / 19);
});

test('mean wealth and quintile mean wealth stay finite when wealth sums overflow', () => {
  const agents = Array.from({ length: 10 }, (_, id) => ({
    id, income: id + 1, wealth: id < 5 ? Number.MAX_VALUE : Number.MAX_VALUE / 2,
    life: 5, affect: 5, leisure: 0.5, social: 0.5
  }));
  const m = E.summarize(agents);
  near(m.meanWealth, Number.MAX_VALUE * 0.75);
  near(m.incomeQuintiles[0].meanWealth, Number.MAX_VALUE);
  near(m.incomeQuintiles[4].meanWealth, Number.MAX_VALUE / 2);

  // Finite wealth totals preserve exact totalWealth / n arithmetic.
  const finiteAgents = [1e16, 1, 1].map((wealth, id) => ({
    id, income: 1, wealth, life: 5, affect: 5, leisure: 0.5, social: 0.5
  }));
  const finiteSummary = E.summarize(finiteAgents);
  assert.equal(finiteSummary.meanWealth, finiteSummary.totalWealth / finiteAgents.length);
});
