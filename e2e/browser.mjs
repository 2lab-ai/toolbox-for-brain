import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import path from 'node:path';
import {checkShorts} from './shorts.mjs';

const extension = path.resolve('extension');
const context = await chromium.launchPersistentContext('',{
  ...(process.env.EDGE_BIN ? {executablePath:process.env.EDGE_BIN} : {channel:'chromium'}),
  headless:true,
  args:['--disable-extensions-except='+extension,'--load-extension='+extension]
});
const server = createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<h1>Sample site</h1>');});
const errors=[];
context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url = 'http://127.0.0.1:'+server.address().port+'/test';
  const worker=context.serviceWorkers()[0] || await context.waitForEvent('serviceworker',{timeout:15000});
  const base=new URL('./',worker.url()).href;
  const page=await context.newPage();
  await page.goto(base+'options.html');
  page.setDefaultTimeout(8000);
  const site=await context.newPage();
  await site.goto(url);
  assert.equal(await site.locator('h1').textContent(),'Sample site');
  await page.bringToFront();
  await page.fill('#host','127.0.0.1');
  const blocked = site.waitForEvent('load',{timeout:10000});
  await page.click('form button.primary');
  await blocked;
  const assertBlocked = async () => {
    const probe=await context.newPage();
    try { await assert.rejects(probe.goto(url+'?probe'),/ERR_BLOCKED_BY_CLIENT|ERR_BLOCKED_BY_ADMINISTRATOR/); }
    finally { await probe.close(); }
  };
  await page.waitForSelector('.rule');
  await assertBlocked();
  const blockedTab=await page.evaluate(async()=> (await chrome.tabs.query({})).find(t=>t.url?.startsWith('http://127.0.0.1:')));
  assert(blockedTab, 'The blocked URL must remain visible to the toolbar.');
  const send = msg => page.evaluate(m=>chrome.runtime.sendMessage(m),msg);
  const result = await send({type:'start',host:'127.0.0.1',duration:15});
  assert.equal(result.pass.host,'*');
  await page.evaluate(id=>chrome.tabs.reload(id),blockedTab.id);
  assert.equal(await site.locator('h1').textContent({timeout:10000}),'Sample site');
  const relocked=site.waitForEvent('load',{timeout:10000});
  await send({type:'stop'});
  await relocked;
  await assertBlocked();
  await send({type:'add',rule:{host:'127.0.0.1',mode:'strict'}});
  assert.equal((await send({type:'start',duration:5,host:'127.0.0.1'})).error,'invalid');
  await page.click('summary');
  await page.check('#shorts');
  await page.waitForFunction(async()=> (await chrome.storage.local.get('shorts')).shorts);
  await site.route('https://www.youtube.com/**',route=>route.fulfill({contentType:'text/html',body:
    '<ytd-reel-shelf-renderer>shorts</ytd-reel-shelf-renderer><main id="movie_player"><video></video></main>'}));
  await site.goto('https://www.youtube.com/watch?v=sample');
  await site.waitForSelector('.yt-tools-fs',{state:'attached'});
  await site.locator('ytd-reel-shelf-renderer').waitFor({state:'hidden'});
  await checkShorts(site);
  await page.uncheck('#shorts');
  for (const selector of ['ytd-reel-shelf-renderer','#shorts-full','#shorts-mini','#shorts-tile']) {
    await site.locator(selector).waitFor({state:'visible'});
  }
  await page.goto(base+'popup.html');
  await page.waitForSelector('#site:not(:empty)');
  assert.deepEqual(errors,[]);
  console.log('Loaded unpacked MV3. Verified navigation, breaks, strict blocking, popup, filters and video controls.');
} finally {
  server.close();
  await context.close();
}
