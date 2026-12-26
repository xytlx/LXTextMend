// Run with Node and Playwright available. Offline, separate browser context.
// Never read or overwrite the system clipboard.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'.qa');
const file=path.resolve(process.argv[2]||path.join(root,'LXTextMend.html'));
const url=pathToFileURL(file).href;
async function run(){
 assert.ok(fs.existsSync(file),'Standalone HTML missing');
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:process.env.BROWSER||'msedge'});
 try{
 const ctx=await b.newContext({offline:true,viewport:{width:1376,height:860},reducedMotion:'reduce',acceptDownloads:true});
 const p=await ctx.newPage();const errors=[],outside=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith('file:'))outside.push(r.url())});
 p.setDefaultTimeout(4200);
 // Make both clipboard actions unavailable without touching user data.
 await p.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})});
 await p.goto(url);
 const val=s=>p.inputValue(s);
 const preview=()=>val('#result');
 async function fit(name){
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' horizontal overflow');
   await p.screenshot({path:path.join(out,name+'.png'),fullPage:true});
 }
 assert.equal(await preview(),'');
 assert.equal(await p.locator('html').getAttribute('lang'),'en');
 await fit('home');
 await p.fill('#input','Title   测试');
 await p.click('#zh');
 assert.equal(await val('#input'),'Title   测试');
 await p.reload();assert.equal(await p.locator('html').getAttribute('lang'),'zh-CN');assert.ok(await p.isDisabled('#copy'));
 await p.click('#sample');
 assert.ok(await p.isVisible('#undo'),'Undo the first sample');
 await p.click('#undo');assert.equal(await val('#input'),'');
 await p.setViewportSize({width:1000,height:580});
 await p.click('#paste');assert.equal(await p.evaluate(()=>document.activeElement.id),'input');
 assert.ok(await p.locator('#notice').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'Paste recovery instructions visible on a short display');
 await p.setViewportSize({width:1376,height:860});
 await p.fill('#input','  今天，\n天气   真好！   ');
 assert.equal(await preview(),'今天，天气真好！');
 assert.equal(await val('#input'),'  今天，\n天气   真好！   ');
 await p.click('#changes');
 const undo=p.locator('[data-edit]').first();await undo.click();
 assert.equal(await preview(),'  今天，天气真好！');
 await undo.click();assert.equal(await preview(),'今天，天气真好！');
 await p.keyboard.press('Escape');await p.click('#options');await p.uncheck('#opt-join');
 await p.keyboard.press('Escape');assert.equal(await preview(),'今天，\n天气真好！');
 await p.click('#reset');assert.equal(await preview(),'今天，天气真好！');
 await p.click('#clear');assert.equal(await preview(),'');
 await p.click('#undo');assert.equal(await preview(),'今天，天气真好！');
 await p.click('[value=pdf]');await p.fill('#input','本 研 究\n表 明。');
 assert.equal(await preview(),'本研究表明。');
 await p.click('[value=code]');await p.fill('#input','    if x:\n      run()');
 assert.equal(await preview(),'if x:\n  run()');
 await p.click('#copy');assert.equal(await p.evaluate(()=>document.activeElement.id),'result');
 assert.equal(await p.evaluate(()=>getSelection().toString()),'if x:\n  run()');
 const get=p.waitForEvent('download');await p.click('#save');
 const downloaded=await get;
 assert.equal(fs.readFileSync(await downloaded.path(),'utf8').replace(/^\uFEFF/,''),'if x:\n  run()');
 const upload=async (name,body)=>p.setInputFiles('#file',{name,mimeType:'text/plain',buffer:Buffer.from(body)});
 await upload('wrong.txt',[255,23,147]);await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('编码'));
 assert.equal(await preview(),'if x:\n  run()');
 await upload('two.txt','  资料');await p.waitForFunction(()=>document.querySelector('#input').value==='  资料');
 await p.click('#undo');assert.equal(await preview(),'if x:\n  run()');
 await p.click('[value=text]');await p.click('#sample');
 assert.ok((await preview()).length>20);assert.notEqual(await val('#input'),await preview());
 await fit('demo');
 await p.click('#changes');await fit('details');await p.keyboard.press('Escape');
 await p.click('#theme');await fit('night');await p.click('#theme');
 await p.click('#en');assert.equal(await p.locator('html').getAttribute('lang'),'en');
 const visible=await p.locator('main').innerText();assert.match(visible,/Copy/);
 await p.click('#zh');
 for(const [w,h] of [[1440,870],[1024,768],[768,950],[375,810],[812,375],[320,640]]){
   await p.setViewportSize({width:w,height:h});await fit('demo-'+w);
   if(w===375||w===320){
    assert.equal(await p.getByRole('button',{name:'',exact:true}).count(),0);
    for(const name of ['options','help','changes']){
     await p.click('#'+name);await fit(name+'-'+w);
     assert.ok(await p.locator('dialog[open]').evaluate(e=>e.scrollWidth<=e.clientWidth+1),name);
     await p.keyboard.press('Escape');
    }
   }
 }
 await p.evaluate(()=>document.documentElement.style.fontSize='200%');await fit('large');
 assert.ok(await p.locator('.actions button').evaluateAll(a=>a.every(e=>e.scrollWidth<=e.clientWidth+1)),'Header buttons fit enlarged text');
 await p.evaluate(()=>document.documentElement.style.fontSize='');
 await p.setViewportSize({width:1280,height:820});
 await p.fill('#input','a   b\n'.repeat(80));await p.click('#changes');
 await p.click('#next');await p.locator('[data-edit]').first().click();
 assert.ok((await preview()).includes('a   b'));await p.keyboard.press('Escape');
 await p.fill('#input','<img src=x onerror=alert(1)>   测试');
 assert.equal(await p.locator('main img').count(),0);
 await p.fill('#input','a'.repeat(200001));assert.equal(await preview(),'');assert.ok(await p.isDisabled('#copy'));
 await p.reload();assert.equal(await val('#input'),'');await p.click('#help');await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'help');
 fs.writeFileSync(path.join(out,'accessibility.txt'),await p.locator('body').ariaSnapshot());
 // Simulate the device at the clipboard boundary only. Observe what the user can paste back.
 await p.evaluate(()=>{
   let device='  昨天，\n我们去了  海边。 ';
   Object.defineProperty(navigator,'clipboard',{value:{
    readText:async()=>device,writeText:async value=>{device=value}
   },configurable:true});
 });
 await p.click('#paste');
 assert.equal(await val('#input'),'  昨天，\n我们去了  海边。 ');
 await p.click('#copy');await p.click('#clear');await p.click('#paste');
 assert.equal(await val('#input'),'昨天，我们去了海边。');
 assert.equal(await preview(),'昨天，我们去了海边。');
 await p.emulateMedia({forcedColors:'active'});await fit('forced');
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log('PASS: offline, empty state, preview, change/restore, settings, modes, fallback copy, TXT import/export, undo, themes, responsive, dialog keyboard, rendered accessibility names, long input, no requests.');
 }finally{await b.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
