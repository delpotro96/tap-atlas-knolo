// Optional Chromium integration check; supply Playwright and CHROMIUM_PATH.
// No web server or externally hosted content is needed.
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-background-networking']});
try{const source=pathToFileURL(path.resolve(__dirname,'../trace-reader.html')).href;
for(const [name,opts] of [['desktop',{viewport:{width:1024,height:768},deviceScaleFactor:1}],['phone-emulated',{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}]]){
const page=await browser.newPage(opts);const errors=[];const outbound=[];
page.on('pageerror',e=>errors.push(String(e)));await page.route(/^https?:/,route=>{outbound.push(route.request().url());return route.abort()});
await page.goto(source);assert.equal(await page.locator('#choice option').count(),12);
for(const [index,text] of [[0,'HIT · tile 0, 0'],[3,'MISS · letterbox gutter'],[7,'ABSTAIN · event and geometry are from different or unknown snapshots']]){
await page.locator('#choice').selectOption(String(index));assert.equal(await page.locator('#result').innerText(),text);}
await page.locator('#choice').selectOption('0');
// Map a known board point to its on-screen position and drive an actual pointer event.
const point=await page.locator('#diagram').evaluate(el=>{const p=new DOMPoint(200,180).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};});
if(opts.hasTouch) await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
assert.equal(await page.locator('#result').innerText(),'HIT · tile 2, 2');await page.locator('#reset').click();assert.equal(await page.locator('#result').innerText(),'HIT · tile 0, 0');
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true);
assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);console.log(name+': 12 scenarios, selection, real browser pointer, reset, no overflow/errors/HTTP requests');await page.close();}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
