import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import path from 'node:path';
import {checkShorts} from './shorts.mjs';
import {checkStalledTab} from './stalled-tab.mjs';

const extension = path.resolve('extension');
const context = await chromium.launchPersistentContext('',{
  ...(process.env.EDGE_BIN ? {executablePath:process.env.EDGE_BIN} : {channel:'chromium'}),
  headless:true,
  args:['--disable-extensions-except='+extension,'--load-extension='+extension]
});
const sample = `<!doctype html><html style="filter:opacity(0.9)"><body style="height:300vh">
  <h1>Sample site</h1><button onclick="this.textContent++">0</button><input><video muted></video>`;
const server = createServer((_req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end(sample+'<iframe src="https://other.test/player" allow="autoplay"></iframe>');
});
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
  const send = msg => page.evaluate(m=>chrome.runtime.sendMessage(m),msg);
  await context.route('https://other.test/**',route=>route.fulfill({contentType:'text/html',body:sample}));
  const other=await context.newPage();
  await other.goto('https://other.test/');
  await other.click('button');
  const site=await context.newPage();
  site.setDefaultTimeout(8000);
  await site.goto(url);
  assert.equal(await site.locator('h1').textContent(),'Sample site');
  // Offscreen cross-origin frames can stop receiving animation frames.
  const frameWait = {polling:50};
  const gray = (frame,expected=true)=>frame.waitForFunction(wanted=>
    getComputedStyle(document.documentElement).filter.includes('grayscale(')===wanted,expected,frameWait);
  const child=site.frame({url:'https://other.test/player'});
  const play = async frame=>{
    await frame.evaluate(()=>{
      const canvas=document.createElement('canvas');
      const video=document.querySelector('video');
      video.srcObject=canvas.captureStream();
      canvas.getContext('2d').fillRect(0,0,10,10);
      return video.play();
    });
    await frame.waitForFunction(()=>!document.querySelector('video').paused,undefined,frameWait);
  };
  for (const frame of [site,child]) await play(frame);
  await site.focus('input');
  await page.bringToFront();
  await page.fill('#host','127.0.0.1');
  await page.click('form button.primary');
  await page.waitForSelector('.rule');
  await gray(site);
  await gray(child);
  for (const frame of [site,child]) {
    assert(await frame.locator('video').evaluate(v=>v.paused));
    await frame.evaluate(()=>{
      const video=document.querySelector('video');
      video.addEventListener('play',()=>{ window.replayed=true; }, {once:true});
      video.play().catch(()=>{}); // Pausing a new request can reject its promise.
    });
    await frame.waitForFunction(()=>window.replayed && document.querySelector('video').paused,undefined,frameWait);
  }
  const click = async()=>{
    const {x,y}=await site.locator('button').boundingBox();
    await site.mouse.click(x+2,y+2);
  };
  await site.bringToFront();
  await site.focus('input');
  await site.keyboard.type('hello');
  await site.keyboard.press('PageDown');
  await site.mouse.wheel(0,300);
  await click();
  assert.equal(await site.inputValue('input'),'');
  assert.equal(await site.evaluate(()=>scrollY),0);
  assert.equal(await site.textContent('button'),'0');
  const result=await send({type:'start',host:'127.0.0.1',duration:15});
  assert.equal(result.pass.host,'*');
  await gray(site,false);
  await gray(child,false);
  assert.equal(await site.evaluate(()=>getComputedStyle(document.documentElement).filter),'opacity(0.9)');
  await click();
  assert.equal(await site.textContent('button'),'1');
  await send({type:'stop'});
  await gray(site);
  await site.reload();
  await gray(site);
  await page.click('summary');
  assert(await page.isChecked('#grayscale'));
  const blocked = site.waitForEvent('load',{timeout:10000});
  await page.uncheck('#grayscale');
  await blocked;
  assert.equal(await site.locator('h1').filter({hasText:'Sample site'}).count(),0);
  const assertBlocked = async () => {
    const probe=await context.newPage();
    try { await assert.rejects(probe.goto(url+'?probe'),/ERR_BLOCKED_BY_CLIENT|ERR_BLOCKED_BY_ADMINISTRATOR/); }
    finally { await probe.close(); }
  };
  await assertBlocked();
  const blockedTab=await page.evaluate(async()=> (await chrome.tabs.query({})).find(t=>t.url?.startsWith('http://127.0.0.1:')));
  assert(blockedTab, 'The blocked URL must remain visible to the toolbar.');
  assert.equal((await send({type:'start',host:'127.0.0.1',duration:15})).pass.host,'*');
  await page.evaluate(id=>chrome.tabs.reload(id),blockedTab.id);
  assert.equal(await site.locator('h1').textContent({timeout:10000}),'Sample site');
  const relocked=site.waitForEvent('load',{timeout:10000});
  await send({type:'stop'});
  await relocked;
  await assertBlocked();
  await page.check('#grayscale');
  await gray(site);
  const strict={host:'127.0.0.1',mode:'strict'};
  await send({type:'add',rule:strict});
  assert.equal((await send({type:'start',duration:5,host:strict.host})).error,'invalid');
  await send({type:'delete',key:JSON.stringify(strict)});
  await send({type:'delete',key:JSON.stringify({host:strict.host,mode:'timed'})});
  await gray(site,false);
  await click();
  assert.equal(await site.textContent('button'),'1');
  await other.click('button');
  assert.equal(await other.textContent('button'),'2');
  await other.close();

  // A canceled navigation leaves the original document alive across a mode switch.
  for (const removeWhilePending of [false,true]) {
    await send({type:'add',rule:strict});
    await gray(site);
    const target='https://pending.test/'+removeWhilePending;
    const held=Promise.withResolvers();
    await site.route(target,route=>held.resolve(route),{times:1});
    const canceled=assert.rejects(site.goto(target),/ERR_ABORTED/);
    const route=await held.promise;
    await page.waitForFunction(async url=>(await chrome.tabs.query({})).some(t=>t.pendingUrl===url),target);
    await send({type:'grayscale',enabled:false});
    const remove=()=>send({type:'delete',key:JSON.stringify(strict)});
    if (removeWhilePending) await remove();
    await route.abort('aborted');
    await canceled;
    if (!removeWhilePending) await remove();
    await gray(site,false);
    await site.fill('input','editable');
    assert.equal(await site.textContent('button'),'1');
    await send({type:'grayscale',enabled:true});
  }

  // An embedded blocked site changes mode without reloading its allowed parent.
  const player=site.frame({url:'https://other.test/player'});
  await site.route('https://media.test/**',route=>route.fulfill({contentType:'text/html',body:sample}));
  await player.evaluate(()=>new Promise(resolve=>{
    const frame=document.createElement('iframe');
    frame.src='https://media.test/embed';
    frame.onload=()=>resolve();
    document.body.append(frame);
  }));
  const media=site.frame({url:'https://media.test/embed'});
  await play(media);
  await send({type:'add',rule:{host:'other.test',mode:'timed'}});
  await gray(player);
  await gray(site,false);
  await gray(media);
  assert(await media.locator('video').evaluate(v=>v.paused));
  assert.equal((await send({type:'start',host:'other.test',duration:5})).pass.host,'*');
  await gray(media,false);
  await gray(player,false);
  await play(media);
  await player.evaluate(()=>document.documentElement.style.setProperty('filter','opacity(0.7)','important'));
  await send({type:'stop'});
  await gray(player);
  await gray(media);
  assert(await media.locator('video').evaluate(v=>v.paused));
  assert.equal((await send({type:'start',host:'other.test',duration:5})).pass.host,'*');
  await gray(player,false);
  assert.deepEqual(await player.evaluate(()=>{
    const style=document.documentElement.style;
    return [style.filter,style.getPropertyPriority('filter')];
  }),['opacity(0.7)','important']);
  await send({type:'stop'});
  await gray(player);
  const denied=site.waitForEvent('requestfailed',r=>r.url()==='https://other.test/player');
  await page.uncheck('#grayscale');
  assert.match((await denied).failure().errorText,/ERR_BLOCKED_BY_CLIENT|ERR_BLOCKED_BY_ADMINISTRATOR/);
  await click();
  assert.equal(await site.textContent('button'),'2');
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
  await send({type:'delete',key:JSON.stringify({host:'other.test',mode:'timed'})});
  await send({type:'grayscale',enabled:true});
  await checkStalledTab(context,base,gray);
  assert.deepEqual(errors,[]);
  console.log('Loaded unpacked MV3. Verified grayscale, input, media, native blocking, breaks, strict blocking, popup, filters, video controls and settings with a stalled tab.');
} finally {
  server.close();
  await context.close();
}
