// Make the two silent story films from the same UI and isolated domain used in tests.
import {browser, ui, errors} from '../../e2e/fixture.mjs';
import fs from 'node:fs';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const out = 'docs/assets/';
const review = 'test-results/film/';
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(review,{recursive:true});
const encode = data=>'data:image/png;base64,'+data.toString('base64');

async function capture(lang) {
  const images={mark:encode(fs.readFileSync('store/assets/edge-logo-300.png'))};
  const targets={};
  const p=await ui(lang,'popup',[],2);
  p.setDefaultTimeout(8000);
  async function shot(pg, key, selector, elements=[]) {
    const el=pg.locator(selector).first();
    await el.scrollIntoViewIfNeeded();
    await pg.mouse.move(0,0);
    await pg.evaluate(()=>document.fonts.ready);
    const box=await el.boundingBox();
    for (const [id, target] of elements) {
      const point=await pg.locator(target).first().boundingBox();
      targets[id]=[(point.x+point.width/2-box.x)/box.width,(point.y+point.height/2-box.y)/box.height];
    }
    images[key]=encode(await el.screenshot({animations:'disabled'}));
  }
  await p.waitForSelector('#block');
  await shot(p,'start','body',[['block','#block']]);
  await p.click('#block');
  await p.waitForSelector('#times button');
  await shot(p,'blocked','body',[['fifteen','#times button:nth-child(3)']]);
  await p.locator('#times button').nth(2).click();
  await p.waitForSelector('#stop');
  assert.match(await p.locator('#timer').textContent(),/^(15:00|14:59)$/);
  await shot(p,'running','body',[['time','#timer']]);
  // Leave a blank slot for the accelerated timer. The button and its geometry stay intact.
  await p.addStyleTag({content:'#timer {visibility:hidden}'});
  await shot(p,'accelerated','body');
  await p.close();
  const opt=await ui(lang,'options',[
    {host:'video.example.com',mode:'timed'},
    {host:'live.example.org',mode:'strict'},
    {host:'social.example.com',mode:'schedule',days:[0,1,2,3,4,5,6],start:'18:30',end:'20:00'}
  ],2);
  await opt.waitForSelector('.rule');
  await shot(opt,'rules','.grid>div>.card',[['strict','.rule:nth-child(2)']]);
  await opt.selectOption('#mode','schedule');
  await opt.fill('#host','social.example.com');
  await opt.fill('#start','18:30');
  await opt.fill('#end','20:00');
  await opt.locator('#end').blur();
  await shot(opt,'schedule','.grid>section',[['save','#create button.primary']]);
  await opt.click('#advanced summary');
  const filterTargets=[['shorts','#shorts'],['related','#related']];
  await shot(opt,'filters','#advanced',filterTargets);
  for (const [id,key] of filterTargets) {
    await opt.check(key);
    await opt.locator(key).blur();
    await opt.evaluate(()=>{document.querySelector('#message').textContent='';});
    await shot(opt,id,'#advanced');
  }
  await opt.close();
  return {images,targets,lang};
}

async function render(lang) {
  const data=await capture(lang);
  const screen=await browser.newPage({viewport:{width:1600,height:1000}});
  screen.on('pageerror',e=>errors.push(e.message));
  await screen.setContent('<canvas width="1600" height="1000"></canvas>');
  await screen.addScriptTag({path:'examples/focus-story/motion.js'});
  await screen.evaluate(data=>window.prepare(data),data);
  const base=out+'focus-story'+(lang==='ko'?'-ko':'');
  function pack(url) {return Buffer.from(url.split(',')[1],'base64');}
  fs.writeFileSync(base+'-poster.png',pack(await screen.evaluate(()=>window.frame(-1))));
  for (const sec of [2.3,6.9,10.9,14.5,17.7,20.5,24.9,30.9,34.4]) {
    fs.writeFileSync(review+lang+'-'+sec+'.png',pack(await screen.evaluate(s=>window.frame(s),sec)));
  }
  if (process.argv.includes('--review')) {await screen.close();return;}
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30',
    '-f','image2pipe','-c:v','png','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','19',
    '-threads','3','-preset','fast','-movflags','+faststart',base+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=once(ff,'close');
  for (let i=0;i<1080;i+=6) {
    const images=await screen.evaluate(first=>Array.from({length:6},(_,k)=>window.frame((first+k)/30)),i);
    for (const img of images) if (!ff.stdin.write(pack(img))) await once(ff.stdin,'drain');
  }
  ff.stdin.end();
  assert.equal((await done)[0],0);
  console.log(base+'.mp4',fs.statSync(base+'.mp4').size);
  await screen.close();
}
try {
  const selected=['en','ko'].filter(l=>process.argv.includes(l));
  for (const lang of selected.length?selected:['en','ko']) await render(lang);
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
