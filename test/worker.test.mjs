import test from 'node:test';
import assert from 'node:assert/strict';
function hook() { return {addListener(fn) { this.run=fn; }}; }
function area(data={}) {
  return {data,async get(){return {...data};},async set(v){Object.assign(data,v);},
    async remove(keys){for(const k of [keys].flat()) delete data[k];}};
}
const local=area({blockedDomains:['www.old.test','invalid'],relaxModeUntil:9999999999999});
const session=area();
const alarms=new Map(), reloaded=[], dnr={};
for(const scope of ['Dynamic','Session']) {
  let rules=[];
  dnr['get'+scope+'Rules']=async()=>rules;
  dnr['update'+scope+'Rules']=async({addRules})=>{rules=addRules;};
}
globalThis.chrome={
  runtime:{id:'id',getURL:p=>'chrome-extension://id/'+p,onInstalled:hook(),onStartup:hook(),onMessage:hook()},
  commands:{onCommand:hook()},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setBadgeTextColor:async()=>{}},
  alarms:{onAlarm:hook(),clear:async k=>alarms.delete(k),get:async k=>alarms.get(k),create:async(k,v)=>alarms.set(k,v)},
  tabs:{query:async()=>[{id:1,url:'https://old.test/video'},{id:2,url:'https://other.test'}],reload:async id=>reloaded.push(id)},
  storage:{local,session},declarativeNetRequest:dnr
};
await import('../extension/background.js');
const send = msg=>new Promise(resolve=>chrome.runtime.onMessage.run(msg,{id:'id',url:chrome.runtime.getURL('popup.html')},resolve));
test('worker migrates once, saves concurrent updates, supports both break scopes and enforces expiry', async()=>{
  await chrome.runtime.onInstalled.run();
  assert.deepEqual(local.data.rules,[{host:'old.test',mode:'timed'}]);
  assert.deepEqual(local.data.skipped,['invalid']);
  assert(!local.data.relaxModeUntil);
  await Promise.all(['two.test','three.test'].map(host=>send({type:'add',rule:{host,mode:'timed'}})));
  assert.equal(local.data.rules.length,3);
  const res=await send({type:'start',duration:15,host:'old.test'});
  assert.equal(res.pass.host,'*');
  assert.equal(alarms.get('next-change').when,res.pass.until);
  assert.equal((await dnr.getSessionRules())[0].condition.requestDomains.length,3);
  assert.equal((await send({type:'start',duration:30,host:'old.test'})).error,'invalid');
  await send({type:'stop'});
  assert.deepEqual(await dnr.getSessionRules(),[]);
  await local.set({perSite:true});
  await send({type:'start',duration:30,host:'old.test'});
  assert.deepEqual((await dnr.getSessionRules())[0].condition.requestDomains,['old.test']);
  reloaded.length=0;
  session.data.pause.until=Date.now()-1;
  chrome.alarms.onAlarm.run({name:'next-change'});
  await send({type:'status'});
  assert.deepEqual(reloaded,[1]);
  assert.equal(alarms.size,0);
  assert.deepEqual(await dnr.getSessionRules(),[]);
  assert.deepEqual(session.data,{});
  assert.equal((await send({type:'start',duration:7,host:'old.test'})).error,'invalid');
  await send({type:'add',rule:{host:'old.test',mode:'strict'}});
  assert.equal((await send({type:'start',duration:5,host:'old.test'})).error,'invalid');
});
