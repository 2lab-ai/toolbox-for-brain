// Render the packaged interface with a deterministic tab and isolated storage.
// e2e/browser.mjs covers real extension APIs in a persistent browser profile.
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
export const browser = await chromium.launch({
  ...(process.env.SHELL_BIN ? {executablePath:process.env.SHELL_BIN,args:['--no-zygote','--disable-gpu']} : {channel:'chromium'})
});
const origin='https://extension.test/';
export const errors=[];
export async function ui(lang, pageName, rules=[], scale) {
  const p=await browser.newPage({viewport:{width:1280,height:800},locale:lang,deviceScaleFactor:scale ?? (pageName==='popup'?2:1)});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    const target=path.resolve('extension','.'+url.pathname);
    if(url.origin+'/'!==origin || !target.startsWith(path.resolve('extension')+'/') || !fs.existsSync(target)) return route.abort();
    return route.fulfill({path:target});
  });
  const messages=JSON.parse(fs.readFileSync('extension/_locales/'+lang+'/messages.json'));
  await p.addInitScript(async ({messages,lang,rules,origin})=>{
    const hook=()=>({addListener(fn){this.fn=fn;}});
    const storage=(data={})=>({
      get:async()=>({...data}),set:async v=>Object.assign(data,v),remove:async v=>[v].flat().forEach(k=>delete data[k])
    });
    const runtime={id:'demo',getURL:p=>origin+p,onMessage:hook(),onInstalled:hook(),onStartup:hook(),openOptionsPage:()=>{}};
    const dnr={};
    for(const type of ['Dynamic','Session']) {
      let list=[];
      dnr['get'+type+'Rules']=async()=>list;
      dnr['update'+type+'Rules']=async v=>{list=v.addRules;};
    }
    const tab={id:1,url:'https://video.example.com/'};
    const ready = new Promise(resolve=>{window.workerReady=resolve;});
    runtime.sendMessage=async msg=>{
      await ready;
      return new Promise(resolve=>runtime.onMessage.fn(msg,{id:'demo',url:location.href},resolve));
    };
    Object.assign(window.chrome ||= {},{
      runtime,storage:{local:storage({rules}),session:storage(),onChanged:hook()},
      i18n:{getUILanguage:()=>lang,getMessage:key=>messages[key].message},
      commands:{onCommand:hook()},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setBadgeTextColor:async()=>{}},tabs:{query:async()=>[tab],get:async()=>tab,sendMessage:async()=>true,reload:async()=>{}},
      alarms:{onAlarm:hook(),clear:async()=>{},create:async()=>{},get:async()=>null},declarativeNetRequest:dnr
    });
    document.addEventListener('DOMContentLoaded',async()=>{await import('/background.js');window.workerReady();});
  },{messages,lang,rules,origin});
  await p.goto(origin+pageName+'.html');
  return p;
}
