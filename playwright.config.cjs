const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests',fullyParallel:false,workers:1,retries:0,
 timeout:30000,expect:{timeout:6000},
 outputDir:'./artifacts/test-results',
 reporter:[['list'],['json',{outputFile:'artifacts/ui-test-results.json'}]],
 use:{browserName:'chromium',viewport:{width:1280,height:900},headless:true,screenshot:'only-on-failure',trace:'retain-on-failure',acceptDownloads:true}
});
