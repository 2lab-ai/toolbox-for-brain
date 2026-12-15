import assert from 'node:assert/strict';
import {once} from 'node:events';

// Stop a real renderer before its content script can acknowledge tab messages.
async function whilePaused(tab,check) {
  const session=await tab.context().newCDPSession(tab);
  try {
    await session.send('Debugger.enable');
    const paused=once(session,'Debugger.paused',{signal:AbortSignal.timeout(5000)});
    session.send('Runtime.evaluate',{expression:'debugger;'}).catch(()=>{});
    await paused;
    await check();
  } finally {
    await session.detach();
  }
}

export async function checkStalledTab(context,base,gray) {
  context.setDefaultTimeout(5000);
  const open=async host=>{
    const tab=await context.newPage();
    const url='https://'+host+'/';
    await tab.route(url,r=>r.fulfill({contentType:'text/html',body:'<input>'}));
    await tab.goto(url);
    return tab;
  };
  const first=await open('first.test');
  const second=await open('second.test');
  const allowed=await open('allowed.test');
  await first.fill('input','unsaved');
  const options=await context.newPage();
  await options.goto(base+'options.html');
  const add=async host=>{
    await options.fill('#host',host);
    await options.click('form button.primary');
    await options.locator('.rule').getByText(host,{exact:true}).waitFor();
  };
  await add('first.test');
  await gray(first);
  assert(await first.locator('html').evaluate(root=>root.inert));
  await whilePaused(first,async()=>{
    await add('second.test');
    await gray(second);
    const fresh=await context.newPage();
    await fresh.goto(base+'options.html');
    await fresh.locator('.rule').nth(1).waitFor();
    assert.equal(await fresh.innerText('#count'),'2');
    assert.deepEqual(await fresh.locator('.rule strong').allTextContents(),['first.test','second.test']);

    // Keep the unblocked website active so the popup reads its actual hostname.
    await allowed.bringToFront();
    const [popup]=await Promise.all([
      context.waitForEvent('page'),
      fresh.evaluate(()=>chrome.tabs.create({active:false,url:'popup.html'}))
    ]);
    await popup.locator('#block').click();
    assert.equal(await popup.textContent('#site'),'allowed.test');
    await popup.locator('#state').waitFor();
    await gray(allowed);
    const {rules}=await fresh.evaluate(()=>chrome.storage.local.get('rules'));
    assert.deepEqual(rules.map(r=>r.host),['first.test','second.test','allowed.test']);
    const removed=await fresh.evaluate(rule=>
      chrome.runtime.sendMessage({type:'delete',key:JSON.stringify(rule)}),rules[2]);
    assert.equal(removed.rules.length,2);
    await gray(allowed,false);
  });
  await gray(first);
  assert.equal(await first.inputValue('input'),'unsaved','Late acknowledgements must not reload a live tab');

  // Native blocking intentionally reloads matching tabs. Stall a different tab.
  await options.bringToFront();
  await options.click('summary');
  await whilePaused(allowed,async()=>{
    const saved=()=>options.evaluate(async()=>(await chrome.storage.local.get('grayscale')).grayscale);
    await Promise.all([first.waitForEvent('load'),second.waitForEvent('load'),options.uncheck('#grayscale')]);
    await options.waitForSelector('#grayscale:enabled:not(:checked)');
    assert.equal(await saved(),false);
    await options.check('#grayscale');
    await options.waitForSelector('#grayscale:enabled:checked');
    assert.equal(await saved(),true);
    await Promise.all([gray(first),gray(second)]);
  });
  await gray(allowed,false);
}
