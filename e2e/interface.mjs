import assert from 'node:assert/strict';
import fs from 'node:fs';
import {browser, errors, ui} from './fixture.mjs';
const screenshots = process.argv.includes('--screens');
const asset = 'store/assets/';
const logo = 'data:image/png;base64,'+fs.readFileSync(asset+'edge-logo-300.png').toString('base64');
async function canvas(w,h,html,out) {
  const p=await browser.newPage({viewport:{width:w,height:h}});
  await p.setContent('<style>*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#090909;color:white;font-family:Inter,"Noto Sans CJK KR",sans-serif;letter-spacing:-.035em}body:after{content:"";position:absolute;right:-130px;top:-120px;width:710px;height:710px;background:repeating-radial-gradient(circle, transparent 0 32px, #ffffff22 33px 34px);border-radius:50%;z-index:-1}main{height:100%;display:flex;align-items:center;justify-content:space-between}h1,p{margin:0}h1{line-height:1.12;letter-spacing:-.05em}b{color:#adadad}img{display:block}.shot{border-radius:14px;box-shadow:0 18px 45px #00000066}.brand{display:flex;align-items:center;gap:14px;font-weight:700;font-size:26px}.brand img{width:58px}.mark{border-radius:20%;box-shadow:0 0 0 1px #444}.brand small{display:block;font-size:17px;color:#c6c6c6;font-weight:500;margin-top:3px;letter-spacing:-.02em}</style>'+html);
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:asset+out});
  await p.close();
}
try {
  for (const lang of ['en','ko']) {
    const ko=lang==='ko';
    const p=await ui(lang,'popup');
    await p.waitForSelector('#block');
    assert.equal(await p.locator('.identity small').textContent(),'2lab.ai');
    assert.equal(await p.locator('header .mark').evaluate(img=>img.naturalWidth),128);
    const capture=async()=> 'data:image/png;base64,'+(await p.locator('body').screenshot()).toString('base64');
    const block=await capture();
    await p.click('#block');
    await p.waitForSelector('#times button');
    assert.equal(await p.locator('#times button').count(),5);
    const relax=await capture();
    await p.locator('#times button').nth(3).click();
    await p.waitForSelector('#stop');
    assert.match(await p.locator('#timer').textContent(),/^(30:00|29:59)$/);
    await p.click('#stop');
    await p.waitForSelector('#times button');
    await p.close();

    const options=await ui(lang,'options',[
      {host:'video.example.com',mode:'timed'},
      {host:'live.example.org',mode:'strict'},
      {host:'news.example.net',mode:'schedule',days:[1,2,3,4,5],start:'09:00',end:'12:00'}
    ]);
    await options.waitForSelector('.rule');
    assert.equal(await options.locator('.identity small').textContent(),'2lab.ai');
    assert.equal(await options.locator('header .mark').evaluate(img=>img.naturalWidth),128);
    await options.selectOption('#mode','schedule');
    await options.fill('#host','social.example.com');
    await options.fill('#start','18:30');
    await options.fill('#end','20:00');
    await options.locator('#host').blur();
    await options.locator('#end').blur();
    if (screenshots) {
      const dir='screenshots/'+lang+'/';
      fs.mkdirSync(asset+dir,{recursive:true});
      await options.screenshot({path:asset+dir+'02-schedule.png'});
      const brand='<div class="brand"><img class="mark" src="'+logo+'"><div>Toolbox for Brain<small>2lab.ai</small></div></div>';
      const headline=ko?'한 번 눌러 차단.<br><b>필요할 때만<br>잠깐 허용.</b>':'Block a site.<br><b>Take a break<br>on a timer.</b>';
      await canvas(1280,800,'<main style="padding:0 104px"><div>'+brand+'<h1 style="font-size:76px;margin-top:62px">'+headline+'</h1><p style="margin-top:45px;font-size:22px;color:#d1d1d1">'+(ko?'시간이 끝나면 자동으로 다시 차단합니다.':'Blocking resumes automatically.')+'</p></div><div style="display:grid;gap:36px"><img width="416" class="shot" src="'+block+'"><img width="416" class="shot" src="'+relax+'"></div></main>',dir+'01-quick.png');
      await canvas(1400,560,'<main style="padding:0 108px"><div>'+brand+'<h1 style="font-size:74px;margin-top:48px">'+(ko?'보고 싶은 것만<br><b>원하는 시간만큼.</b>':'Choose what to see.<br><b>Choose when.</b>')+'</h1></div><img width="430" class="shot" src="'+relax+'"></main>','promo-marquee-1400x560-'+lang+'.png');
    }
    await options.click('form .primary');
    await options.waitForSelector('.rule:nth-child(4)');
    await options.click('#advanced summary');
    assert.equal(await options.locator('#grayscale:checked').count(),1);
    assert.equal(await options.locator('#filters input:checked').count(),0);
    await options.uncheck('#grayscale');
    await options.waitForFunction(async()=> (await chrome.storage.local.get()).grayscale===false);
    await options.check('#grayscale');
    await options.waitForFunction(async()=> (await chrome.storage.local.get()).grayscale===true);
    await options.check('#perSite');
    await options.check('#shorts');
    await options.waitForFunction(async()=> (await chrome.storage.local.get()).shorts);
    if (screenshots) {
      options.on('dialog', dialog=>dialog.accept());
      for(const n of [3,2,1]) {
        await options.locator('.remove').last().click();
        await options.waitForFunction(count=>document.querySelectorAll('.rule').length===count,n);
      }
      await options.selectOption('#mode','timed');
      await options.check('#related');
      await options.locator('#related').blur();
      await options.evaluate(()=>{document.querySelector('#message').textContent=''; window.scrollTo(0,0);});
      await options.screenshot({path:asset+'screenshots/'+lang+'/03-preferences.png'});
    }
    await options.close();
  }
  if (screenshots) await canvas(440,280,'<main style="flex-direction:column;justify-content:center;gap:16px"><img class="mark" width="100" src="'+logo+'"><h1 style="font-size:36px">Toolbox for Brain</h1><p style="font-size:18px;color:#ccc;letter-spacing:-.02em">2lab.ai</p></main>','promo-small-440x280.png');
  assert.deepEqual(errors,[]);
  console.log('EN/KO popup, break, relock, schedule and advanced settings passed (fixture APIs).');
} catch(e) {console.error(errors);throw e;}
finally {await browser.close();}
