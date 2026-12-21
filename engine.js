/* Happiness Lab: a transparent conditional model, NOT a calibrated forecast.
 * One step is an abstract model period, not a year/month. Wealth, income and
 * production use arbitrary resource units. Welfare coefficients are assumptions.
 *
 * Exchange: 3N paired trades, stake=risk*min(w_i,w_j), symmetric fair draw plus
 * optional wealth advantage. Then a flat stock levy, fully shared equally.
 * Society: production is 6*(hours/40)*sum(skill)*(1+growth)^(t-1)
 *          *(1-incomeTax)^elasticity (the last factor is a speculative assumption).
 * Output is divided into skill-weighted labor and wealth-weighted capital income.
 * Income and pre-income wealth taxes fund equal cash + consumed public services.
 * Consumption is min(available, 4 + .25*max(disposableIncome-4,0)); no debt.
 * Wealth then trades. Every period: Δ wealth = output - consumption - public spending.
 * Public goods substitute for household resources with assumed efficiency .8.
 * Happiness is a constructed 0..10 proxy, not an estimated survey response.
 * Life uses normalized user weights and small relative-position/adaptation terms.
 * Affect uses fixed assumed weights (.15,.15,.30,.40), separately reported.
 *
 * All scenarios use identical agent traits and identical draws for a fixed seed/N;
 * policies never change draw counts. No random shocks are inferred from studies.
 */
(function (root) {
  'use strict';
  const DEFAULT_WEIGHTS = Object.freeze({ material: .35, security: .20, leisure: .20, social: .25 });
  const DEFAULTS = Object.freeze({
    mode: 'society', seed: 42, n: 180, steps: 120,
    initialInequality: .6, risk: .12, advantage: 0,
    wealthTax: .01, incomeTax: .20, publicShare: .35,
    hours: 40, productivityGrowth: .002, capitalShare: .25,
    connections: .5, adaptation: .3, comparison: .4, elasticity: .25
  });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const finite = (v, fallback) => {
    if (v === null || v === undefined || typeof v === 'boolean' || (typeof v === 'string' && !v.trim())) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  function normalizeParams(input = {}) {
    input = input && typeof input === 'object' ? input : {};
    const p = { ...DEFAULTS };
    const ranges = {
      initialInequality: [0, 2], risk: [0, .8], advantage: [0, .5],
      wealthTax: [0, 1], incomeTax: [0, .95], publicShare: [0, 1],
      hours: [0, 70], productivityGrowth: [-.01, .03], capitalShare: [0, 1],
      connections: [0, 1], adaptation: [0, 1], comparison: [0, 1], elasticity: [0, 2]
    };
    for (const [key, range] of Object.entries(ranges)) p[key] = clamp(finite(input[key], p[key]), ...range);
    p.mode = input.mode === 'exchange' ? 'exchange' : 'society';
    p.seed = Math.trunc(finite(input.seed, DEFAULTS.seed)) >>> 0;
    p.n = Math.round(clamp(finite(input.n, DEFAULTS.n), 10, 1000));
    p.steps = Math.round(clamp(finite(input.steps, DEFAULTS.steps), 0, 300));
    p.weights = {};
    let sum = 0;
    for (const key of Object.keys(DEFAULT_WEIGHTS)) {
      p.weights[key] = clamp(finite(input.weights?.[key], DEFAULT_WEIGHTS[key]), 0, 100);
      sum += p.weights[key];
    }
    if (sum <= 0) p.weights = { ...DEFAULT_WEIGHTS };
    else for (const key of Object.keys(p.weights)) p.weights[key] /= sum;
    return p;
  }
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s += 0x6D2B79F5;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normal(random) {
    return Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * Math.cos(2 * Math.PI * random());
  }
  function gini(values) {
    const sorted = Array.from(values, v => Math.max(0, finite(v, 0))).sort((a, b) => a - b);
    const scale = sorted[sorted.length - 1];
    if (!scale) return 0;
    // Changing units leaves Gini unchanged and keeps weighted sums finite.
    let total = 0, weighted = 0;
    sorted.forEach((v, i) => { const share = v / scale; total += share; weighted += (i + 1) * share; });
    return clamp(2 * weighted / (sorted.length * total) - (sorted.length + 1) / sorted.length);
  }
  function median(values) {
    if (!values.length) return 0;
    const a = [...values].sort((x, y) => x - y), mid = a.length >> 1;
    if (a.length % 2) return a[mid];
    const total = a[mid - 1] + a[mid];
    return Number.isFinite(total) ? total / 2 : a[mid - 1] / 2 + a[mid] / 2;
  }
  function summarize(agents, flows = {}, mode = 'society') {
    const n = agents.length;
    if (!n) throw new RangeError('summarize requires at least one agent');
    const stocks = agents.map(a => a.wealth).sort((a, b) => a - b);
    const totalWealth = stocks.reduce((a, b) => a + b, 0);
    const incomes = agents.map(a => mode === 'exchange' ? a.wealth : a.income);
    const med = median(incomes);
    const lifeSorted = agents.map(a => a.life).sort((a, b) => a - b);
    const bottomCount = Math.max(1, Math.ceil(n * .2));
    const topCount = Math.max(1, Math.ceil(n * .1));
    const sum = key => agents.reduce((s, a) => s + a[key], 0);
    function meanOf(group, key) {
      const total = group.reduce((s, a) => s + a[key], 0);
      if (Number.isFinite(total)) return total / group.length;
      const scale = group.reduce((max, a) => Math.max(max, Math.abs(a[key])), 0);
      if (!Number.isFinite(scale) || scale === 0) return total / group.length;
      return group.reduce((s, a) => s + a[key] / scale, 0) / group.length * scale;
    }
    // Only rescale when the sum overflows, preserving ordinary simulation results.
    const divisor = totalWealth === Infinity ? stocks[n - 1] : 1;
    const shareTotal = divisor === 1 ? totalWealth : stocks.reduce((s, v) => s + v / divisor, 0);
    const m = {
      meanLife: sum('life') / n,
      meanAffect: sum('affect') / n,
      bottom20Wellbeing: lifeSorted.slice(0, bottomCount).reduce((a, b) => a + b, 0) / bottomCount,
      minLife: lifeSorted[0],
      gini: gini(stocks),
      top10Share: shareTotal > 0 ? stocks.slice(-topCount).reduce((a, b) => a + b / divisor, 0) / shareTotal : 0,
      relativePoverty: med > 0 ? incomes.filter(v => v < med * .5).length / n : 0,
      relativePovertyDefined: med > 0,
      povertyBasis: mode === 'exchange' ? 'wealth' : 'disposableIncome',
      medianIncome: mode === 'exchange' ? 0 : med,
      medianWealth: median(stocks),
      totalWealth, meanWealth: Number.isFinite(totalWealth) ? totalWealth / n : meanOf(agents, 'wealth'),
      meanIncome: meanOf(agents, 'income'),
      meanLeisure: sum('leisure') / n,
      meanSocial: sum('social') / n,
      output: flows.output || 0, consumption: flows.consumption || 0,
      publicSpending: flows.publicSpending || 0,
      cashTransfers: flows.cashTransfers || 0,
      taxRevenue: flows.taxRevenue || 0,
      stockFlowResidual: flows.stockFlowResidual || 0
    };
    const byIncome = [...agents].sort((a, b) => (mode === 'exchange' ? a.wealth - b.wealth : a.income - b.income) || a.id - b.id);
    m.incomeQuintiles = Array.from({ length: 5 }, (_, q) => {
      const slice = byIncome.slice(Math.floor(q * n / 5), Math.floor((q + 1) * n / 5));
      const group = slice.length ? slice : [byIncome[Math.min(n - 1, Math.floor(q * n / 5))]];
      return { quintile: q + 1, meanLife: group.reduce((s, a) => s + a.life, 0) / group.length,
        meanIncome: meanOf(group, 'income'),
        meanWealth: meanOf(group, 'wealth') };
    });
    m.lower20Life = m.incomeQuintiles[0].meanLife;
    m.totalLife = m.meanLife * n;
    m.mean = m.meanLife; m.lower20 = m.lower20Life; m.top10 = m.top10Share; m.poverty = m.relativePoverty;
    return m;
  }
  function simulate(input = {}, options = {}) {
    const p = normalizeParams(input), random = rng(p.seed), n = p.n, need = 4;
    const agents = Array.from({ length: n }, (_, id) => ({
      id, skill: Math.exp(.25 * normal(random)),
      wealth: Math.exp(p.initialInequality * normal(random)),
      connectionOffset: (random() - .5) * .2,
      income: 0, grossIncome: 0, consumption: 0, publicBenefit: 0,
      referenceConsumption: need, life: 0, affect: 0, leisure: 0, social: 0
    }));
    const rawWealth = agents.reduce((s, a) => s + a.wealth, 0);
    const rawSkills = agents.reduce((s, a) => s + a.skill, 0);
    for (const a of agents) { a.wealth *= n * 100 / rawWealth; a.skill *= n / rawSkills; }
    const skillTotal = agents.reduce((s, a) => s + a.skill, 0);
    const history = [], keepHistory = options.recordHistory !== false;
    let lastSnapshot;
    function evaluate(t, flows) {
      const stockBased = p.mode === 'exchange' || t === 0;
      const comparisonValues = agents.map(a => stockBased ? a.wealth : a.income);
      const med = median(comparisonValues);
      for (const a of agents) {
        // At t=0 there are no flows: initial resource availability is a stock proxy.
        const effective = stockBased ? a.wealth / 25 : a.consumption + .8 * a.publicBenefit;
        const material = clamp(Math.log1p(effective / need) / Math.log(4));
        const security = clamp(1 - Math.exp(-(a.wealth + 6 * a.publicBenefit) / (need * 6)));
        const leisure = p.mode === 'exchange' ? .5 : clamp((56 - p.hours) / 40);
        const social = clamp((p.mode === 'exchange' ? .5 : p.connections) + a.connectionOffset + .15 * (leisure - .4));
        const reference = stockBased ? a.wealth : a.income;
        const comparison = .5 + .5 * Math.tanh(Math.log((reference + .01) / (med + .01)) / 2);
        // Adaptation subtracts a small habituation term; deprivation is never made
        // beneficial by adaptation. It does not assert universal full adaptation.
        const adaptation = stockBased ? 0 : clamp(Math.log1p(Math.max(0, a.referenceConsumption / need - 1)) / Math.log(4));
        const weighted = {
          material: p.weights.material * material,
          security: p.weights.security * security,
          leisure: p.weights.leisure * leisure,
          social: p.weights.social * social,
          comparison: p.comparison * .15 * (comparison - .5),
          adaptation: -p.adaptation * .10 * adaptation
        };
        a.life = 10 * clamp(Object.values(weighted).reduce((s, v) => s + v, 0));
        a.affect = 10 * clamp(.15 * material + .15 * security + .30 * leisure + .40 * social + .4 * weighted.comparison + .5 * weighted.adaptation);
        a.leisure = leisure; a.social = social;
        a.components = { material, security, leisure, social, comparison, adaptation, weighted };
      }
      if (!keepHistory && t !== p.steps) return;
      const snapshotAgents = agents.map(a => ({
        id: a.id, skill: a.skill, wealth: a.wealth,
        income: a.income, grossIncome: a.grossIncome, consumption: a.consumption,
        publicBenefit: a.publicBenefit, referenceConsumption: a.referenceConsumption,
        life: a.life, affect: a.affect, leisure: a.leisure, social: a.social,
        components: { ...a.components, weighted: { ...a.components.weighted } }
      }));
      lastSnapshot = { t, agents: snapshotAgents, metrics: summarize(snapshotAgents, flows, p.mode) };
      history.push(lastSnapshot);
    }
    evaluate(0, {});
    for (let t = 1; t <= p.steps; t++) {
      const oldTotal = agents.reduce((s, a) => s + a.wealth, 0);
      const flows = { output: 0, consumption: 0, publicSpending: 0, cashTransfers: 0, taxRevenue: 0, stockFlowResidual: 0 };
      if (p.mode === 'society') {
        flows.output = 6 * (p.hours / 40) * skillTotal * Math.pow(1 + p.productivityGrowth, t - 1) * Math.pow(1 - p.incomeTax, p.elasticity);
        const labor = flows.output * (1 - p.capitalShare), capital = flows.output * p.capitalShare;
        for (const a of agents) {
          a.grossIncome = labor * a.skill / skillTotal + capital * (oldTotal > 0 ? a.wealth / oldTotal : 1 / n);
          const stockTax = p.wealthTax * a.wealth;
          flows.taxRevenue += p.incomeTax * a.grossIncome + stockTax;
          a.wealth -= stockTax;
        }
        flows.publicSpending = flows.taxRevenue * p.publicShare;
        flows.cashTransfers = flows.taxRevenue - flows.publicSpending;
        for (const a of agents) {
          a.income = a.grossIncome * (1 - p.incomeTax) + flows.cashTransfers / n;
          a.publicBenefit = flows.publicSpending / n;
          const available = Math.max(0, a.wealth + a.income);
          a.consumption = Math.min(available, need + .25 * Math.max(a.income - need, 0));
          a.wealth = available - a.consumption;
          flows.consumption += a.consumption;
        }
      }
      // Exactly 3 draws for each trade, even when one person has zero stock.
      for (let trade = 0; trade < 3 * n; trade++) {
        const i = Math.floor(random() * n);
        const candidate = Math.floor(random() * (n - 1));
        const j = candidate >= i ? candidate + 1 : candidate;
        const coin = random(), a = agents[i], b = agents[j];
        const stake = p.risk * Math.min(a.wealth, b.wealth);
        const pA = .5 + p.advantage * (a.wealth - b.wealth) / (a.wealth + b.wealth || 1) / 2;
        const delta = coin < pA ? stake : -stake;
        a.wealth += delta; b.wealth -= delta;
      }
      if (p.mode === 'exchange') {
        const levyBase = agents.reduce((s, a) => s + a.wealth, 0);
        flows.taxRevenue = p.wealthTax * levyBase;
        flows.cashTransfers = flows.taxRevenue;
        const equalCash = flows.cashTransfers / n;
        for (const a of agents) a.wealth = (1 - p.wealthTax) * a.wealth + equalCash;
      }
      const newTotal = agents.reduce((s, a) => s + a.wealth, 0);
      flows.stockFlowResidual = newTotal - oldTotal - flows.output + flows.consumption + flows.publicSpending;
      evaluate(t, flows);
      if (p.mode === 'society') for (const a of agents) {
        a.referenceConsumption = .9 * a.referenceConsumption + .1 * Math.max(need, a.consumption + .8 * a.publicBenefit);
      }
    }
    return { params: p, history, final: lastSnapshot };
  }
  const API = Object.freeze({ DEFAULTS, DEFAULT_WEIGHTS, normalizeParams, simulate, gini, summarize });
  root.HappinessEngine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
