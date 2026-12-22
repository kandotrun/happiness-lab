const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),entry=pathToFileURL(path.join(root,'index.html')).href;
const errors=new WeakMap();
async function range(page,id,value){await page.locator('#'+id).evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
async function tab(page,name){await page.getByRole('tab',{name,exact:true}).click();}
async function ready(page){await expect(page.locator('#global-status')).toContainText('計算済み');}
async function metric(page,key){return page.evaluate(k=>window.LAB_APP.getResult().final.metrics[k],key);}
test.beforeEach(async({page})=>{const bag=[];errors.set(page,bag);page.on('pageerror',e=>bag.push(e.message));page.on('console',m=>{if(m.type()==='error')bag.push(m.text());});await page.goto(entry);await ready(page);});
test.afterEach(async({page})=>{expect(errors.get(page),'browser runtime and console errors').toEqual([]);});

test('loads offline with 180 accessible residents and finite chart data',async({page})=>{
 await expect(page.getByRole('heading',{name:'豊かさは、誰の幸せになる？'})).toBeVisible();
 await expect(page.locator('#people button')).toHaveCount(180);
 await expect(page.locator('#people button[aria-pressed="true"]')).toHaveCount(1);
 await expect(page.locator('#happiness-chart svg')).toBeVisible();
 await expect(page.locator('#lorenz-chart svg')).toBeVisible();
 expect(await page.locator('#kpis').innerText()).not.toMatch(/NaN|Infinity|undefined/);
 const links=await page.locator('script[src],link[rel=stylesheet]').count();expect(links).toBe(0);
});

test('tax slider recalculates outcomes and seed replay is deterministic',async({page})=>{
 const base=await metric(page,'gini');
 await range(page,'p-wealthTax',.04);
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.04);
 expect(await metric(page,'gini')).not.toBe(base);
 await page.getByRole('button',{name:'初期設定に戻す'}).click();await ready(page);
 await expect.poll(()=>metric(page,'gini')).toBe(base);
 await page.getByLabel('乱数の種',{exact:true}).fill('77');await page.getByLabel('乱数の種',{exact:true}).press('Tab');
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.seed)).toBe(77);
 expect(await metric(page,'gini')).not.toBe(base);
 await page.getByLabel('乱数の種',{exact:true}).fill('42');await page.getByLabel('乱数の種',{exact:true}).press('Tab');
 await expect.poll(()=>metric(page,'gini')).toBe(base);
});

test('exchange mode disables inapplicable controls and conserves wealth',async({page})=>{
 await page.getByLabel('世界',{exact:true}).selectOption('exchange');
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.mode)).toBe('exchange');
 await expect(page.locator('#p-hours')).toBeDisabled();await expect(page.locator('#p-incomeTax')).toBeDisabled();
 expect(await metric(page,'output')).toBe(0);expect(await metric(page,'totalWealth')).toBeCloseTo(18000,7);
 await expect(page.locator('#kpis')).toContainText('資産下位20%');
 await page.getByLabel('世界',{exact:true}).selectOption('society');
 await expect(page.locator('#p-hours')).toBeEnabled();
});

test('timeline and resident tracking preserve identity',async({page})=>{
 await range(page,'timeline',30);await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 await page.locator('#people button').nth(7).click();
 await expect(page.locator('#person-card')).toContainText('住民 008');
 const wealth=await page.evaluate(()=>window.LAB_APP.getResult().history[30].agents[7].wealth);
 expect(wealth).toBeGreaterThanOrEqual(0);
 await page.getByRole('button',{name:'この人の履歴を見る'}).click();
 await expect(page.locator('#individual-detail')).toContainText('住民 008 / 30期');
 await expect(page.locator('#individual-money svg path')).toHaveCount(2);
 await page.getByLabel('追跡する人').selectOption('99');
 await expect(page.locator('#individual-detail')).toContainText('住民 100');
 await tab(page,'社会を動かす');await expect(page.locator('#person-card')).toContainText('住民 100');
});

test('policy comparison completes all five twelve-seed runs and can change metric',async({page})=>{
 await tab(page,'政策を比べる');await page.getByRole('button',{name:'5つの政策を12回ずつ比較する'}).click();
 await expect(page.locator('#compare-status')).toContainText('5条件 × 12回');
 await expect(page.locator('#comparison-table tbody tr')).toHaveCount(5);
 await expect(page.locator('#comparison-chart svg circle')).toHaveCount(5);
 const original=await page.locator('#comparison-chart svg').getAttribute('aria-label');
 await page.locator('#compare-metric').selectOption('gini');
 await expect(page.locator('#comparison-chart svg')).toHaveAttribute('aria-label',/ジニ/);
 expect(await page.locator('#comparison-chart svg').getAttribute('aria-label')).not.toBe(original);
 const numbers=await page.locator('#comparison-table').innerText();expect(numbers).not.toMatch(/NaN|Infinity|undefined/);
 await tab(page,'社会を動かす');await range(page,'p-wealthTax',.02);await ready(page);
 await tab(page,'政策を比べる');await expect(page.locator('#comparison-table tbody tr')).toHaveCount(0);
});

test('normative weights change welfare without reallocating resources and sensitivity runs',async({page})=>{
 const before=await page.evaluate(()=>({life:window.LAB_APP.getResult().final.metrics.meanLife,wealth:window.LAB_APP.getResult().final.agents.map(a=>a.wealth)}));
 await tab(page,'仮定を揺らす');await page.getByRole('button',{name:'自由時間を重視',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.weights.leisure)).toBe(.45);
 const after=await page.evaluate(()=>({life:window.LAB_APP.getResult().final.metrics.meanLife,wealth:window.LAB_APP.getResult().final.agents.map(a=>a.wealth)}));
 expect(after.life).not.toBe(before.life);expect(after.wealth).toEqual(before.wealth);
 await page.getByRole('button',{name:'感度分析を実行'}).click();
 await expect(page.locator('#sensitivity-status')).toContainText('相互作用は測っていません');
 await expect(page.locator('#sensitivity-chart svg circle')).toHaveCount(12);
 expect(await page.locator('#sensitivity-chart svg').innerHTML()).not.toMatch(/NaN|undefined/);
});

test('research catalog exposes 28 sources with working filtering and empty states',async({page})=>{
 await tab(page,'研究を読む');await expect(page.locator('#source-list article')).toHaveCount(28);
 await expect(page.locator('#source-count')).toContainText('同一実験');
 await page.getByLabel('研究の種類').selectOption('wealth');await expect(page.locator('#source-list article')).toHaveCount(8);
 await page.getByLabel('研究の種類').selectOption('all');await page.getByLabel('研究を検索').fill('Killingsworth');
 await expect(page.locator('#source-list article')).toHaveCount(2);
 await page.getByLabel('研究を検索').fill('there-is-no-such-source-987');await expect(page.locator('#source-list')).toContainText('一致する資料がありません');
 await page.getByLabel('研究を検索').fill('');await expect(page.locator('#source-list article')).toHaveCount(28);
 const hrefs=await page.locator('#source-list article a').evaluateAll(as=>as.map(a=>a.href));expect(hrefs.every(h=>h.startsWith('https://'))).toBe(true);
});

test('JSON export preserves selected period and roundtrips settings and final result',async({page})=>{
 await range(page,'p-wealthTax',.027);await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.027);
 await range(page,'timeline',30);await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 const original=await metric(page,'gini');const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'実験を保存',exact:true}).click();const download=await downloadPromise;
 const file=path.join(root,'artifacts','ui-export.json');await download.saveAs(file);const exported=JSON.parse(await fs.readFile(file,'utf8'));
 expect(exported.schema).toBe('happiness-lab/v1');expect(exported.displayedPeriod).toBe(30);expect(exported.params.wealthTax).toBe(.027);expect(exported.sources).toHaveLength(28);
 await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 await page.getByRole('button',{name:'初期設定に戻す'}).click();await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.01);
 await page.locator('#import-file').setInputFiles(file);await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.027);
 await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 await expect(page.locator('#timeline')).toHaveValue('30');
 expect(await metric(page,'gini')).toBe(original);
});

test('import can restore period zero and falls back to the final period for older or invalid data',async({page})=>{
 for(const [displayedPeriod,steps,expected] of [[0,60,0],[undefined,120,120],[301,300,300],[1.5,60,60]]){
  const data={schema:'happiness-lab/v1',params:{steps},displayedPeriod};
  await page.locator('#import-file').setInputFiles({name:'period.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await expect(page.locator('#time-label')).toHaveText(expected+' / '+steps+'期');
  await expect(page.locator('#timeline')).toHaveValue(String(expected));
 }
});

test('invalid import is rejected without replacing the current simulation',async({page})=>{
 await range(page,'p-wealthTax',.027);await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.027);
 const before=await metric(page,'gini');
 for(const raw of ['{"schema":"other/v1","params":{"wealthTax":1}}','null','[]','{"schema":"happiness-lab/v1","params":[]}','{"schema":"happiness-lab/v1","params":"invalid"}']){
  await page.locator('#import-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await expect(page.locator('#global-status')).toContainText('読み込めませんでした：この実験室で保存したJSONを選んでください');
  await page.waitForTimeout(150);
  expect(await page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.027);
  expect(await metric(page,'gini')).toBe(before);
 }
});

for(const width of [1280,728,390]){
 test(`layout at ${width}px has no document overflow across all panels`,async({page})=>{
  await page.setViewportSize({width,height:900});
  for(const name of ['社会を動かす','政策を比べる','ひとりを追う','仮定を揺らす','研究を読む']){
   await tab(page,name);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),{message:`overflow on ${name}`}).toBeLessThanOrEqual(1);
  }
  await tab(page,'社会を動かす');await expect(page.locator('#people button')).toHaveCount(180);
  if(width===1280||width===390)await page.screenshot({path:path.join(root,'artifacts',width===1280?'desktop.png':'mobile.png'),fullPage:true});
 });
}

test('keyboard navigation works for tabs and resident selection',async({page})=>{
 await page.getByRole('tab',{name:'社会を動かす',exact:true}).focus();await page.keyboard.press('ArrowRight');
 await expect(page.getByRole('tab',{name:'政策を比べる',exact:true})).toHaveAttribute('aria-selected','true');
 await page.keyboard.press('Home');await expect(page.getByRole('tab',{name:'社会を動かす',exact:true})).toHaveAttribute('aria-selected','true');
 await page.locator('#people button[aria-pressed="true"]').focus();await page.keyboard.press('ArrowRight');
 await expect(page.locator('#person-card')).toContainText('住民 043');
 await expect(page.locator('#people button[tabindex="0"]')).toHaveCount(1);
});

test('exchange example presets show concentration and redistribution under the same seed',async({page})=>{
 await page.getByLabel('世界',{exact:true}).selectOption('exchange');await page.getByRole('button',{name:'公平な取引だけ',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.steps)).toBe(300);
 const concentration=await metric(page,'gini');expect(concentration).toBeGreaterThan(.9);
 await page.getByRole('button',{name:'再分配1%を加える',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.LAB_APP.getResult().params.wealthTax)).toBe(.01);
 expect(await metric(page,'gini')).toBeLessThan(concentration);expect(await metric(page,'totalWealth')).toBeCloseTo(18000,7);
});

test('comparison and sensitivity jobs finish independently without disabling buttons or resetting timeline period',async({page})=>{
 await range(page,'timeline',30);
 await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 await tab(page,'政策を比べる');
 await page.getByRole('button',{name:'5つの政策を12回ずつ比較する'}).click();
 await tab(page,'仮定を揺らす');
 await page.getByRole('button',{name:'感度分析を実行'}).click();
 await expect(page.locator('#sensitivity-status')).toContainText('相互作用は測っていません');
 await expect(page.locator('#sensitivity-run')).toBeEnabled();
 await tab(page,'政策を比べる');
 await expect(page.locator('#compare-status')).toContainText('5条件 × 12回');
 await expect(page.locator('#compare-run')).toBeEnabled();
 await expect(page.locator('#comparison-table tbody tr')).toHaveCount(5);
 await tab(page,'社会を動かす');
 await expect(page.locator('#time-label')).toHaveText('30 / 120期');
 await expect(page.locator('#timeline')).toHaveValue('30');
});
