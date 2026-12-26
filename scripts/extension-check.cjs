// Optional unpacked extension test in a fresh ephemeral profile
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2] || path.join(__dirname,'../extension'));
(async()=>{
 const ctx=await chromium.launchPersistentContext('',{channel:'msedge',headless:true,offline:true,
  args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 try{
   const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:9000});
   assert.ok(await worker.evaluate(()=>chrome.action.onClicked.hasListeners()));
   const p=await ctx.newPage();
   p.setDefaultTimeout(5000);
   const errors=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('chrome-extension:'))requests.push(r.url())});
   await p.goto(worker.url().replace('open.js','index.html'));
   assert.equal(await p.locator('html').getAttribute('lang'),'en');await p.click('#zh');await p.click('#sample');assert.match(await p.inputValue('#result'),/一杯茶/);
   await p.click('#undo');assert.equal(await p.inputValue('#result'),'');
   await p.fill('#input','one   two');
   assert.equal(await p.inputValue('#result'),'one two');
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   console.log('PASS Edge loaded extension, toolbar listener registered, offline preview, undo and text entry');
 }finally{await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
