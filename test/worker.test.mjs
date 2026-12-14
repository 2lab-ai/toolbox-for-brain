import test from 'node:test';
import assert from 'node:assert/strict';
function hook() { return {addListener(fn) { this.run=fn; }}; }
function area(data={}) {
  return {data,async get(){return {...data};},async set(v){Object.assign(data,v);},
    async remove(keys){for(const k of [keys].flat()) delete data[k];}};
}
const local=area({grayscale:false,blockedDomains:['www.old.test','invalid'],relaxModeUntil:9999999999999});
const session=area();
const alarms=new Map(), reloaded=[], notified=[], dnr={};
for(const scope of ['Dynamic','Session']) {
  let rules=[];
  dnr['get'+scope+'Rules']=async()=>rules;
  dnr['update'+scope+'Rules']=async({addRules})=>{rules=addRules;};
}
globalThis.chrome={
  runtime:{id:'id',getURL:p=>'chrome-extension://id/'+p,onInstalled:hook(),onStartup:hook(),onMessage:hook()},
  commands:{onCommand:hook()},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setBadgeTextColor:async()=>{}},
  alarms:{onAlarm:hook(),clear:async k=>alarms.delete(k),get:async k=>alarms.get(k),create:async(k,v)=>alarms.set(k,v)},
  tabs:{query:async()=>[{id:1,url:'https://old.test/video'},{id:2,url:'https://other.test'}],sendMessage:async id=>{notified.push(id);return true;},reload:async id=>reloaded.push(id)},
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

test('grayscale defaults on, replies only for the actual web sender and respects break expiry', async()=>{
  await local.remove('grayscale');
  await local.set({rules:[{host:'old.test',mode:'timed'}],perSite:false});
  const sender = {id:'id',url:'https://www.old.test./',tab:{id:1,url:'https://www.old.test./'},frameId:0};
  const query = (source=sender,msg={type:'blocked'})=>new Promise(resolve=>{
    if (chrome.runtime.onMessage.run(msg,source,resolve)!==true) resolve(undefined);
  });
  assert.equal((await send({type:'status'})).grayscale,true);
  assert.deepEqual(await dnr.getDynamicRules(),[]);
  assert.equal(await query(),true);
  const frame = {...sender,url:'https://other.test/',frameId:1};
  assert.equal(await query(frame),true);
  const other = {...frame,tab:{id:2,url:'https://other.test/'}};
  assert.equal(await query(other,{type:'blocked',host:'old.test'}),false);
  assert.equal(await query({...other,url:'https://old.test/'}),true);
  for (const invalid of [{id:'foreign'},{url:'file:///tmp/demo'},{tab:null}])
    assert.equal(await query({...sender,...invalid}),undefined);
  for (const type of ['status','delete','start','grayscale'])
    assert.equal(await query(sender,{type,enabled:false}),undefined);
  assert.equal((await send({type:'grayscale',enabled:'false'})).error,'invalid');
  await send({type:'start',host:'old.test',duration:5});
  assert.equal(await query(),false);
  assert.deepEqual(await dnr.getSessionRules(),[]);
  const hour = delta=>String((new Date().getHours()+delta+24)%24).padStart(2,'0')+':00';
  const schedule={host:'old.test',mode:'schedule',days:[0,1,2,3,4,5,6],start:hour(-1),end:hour(2)};
  await send({type:'add',rule:schedule});
  assert.equal(await query(),true);
  await send({type:'delete',key:JSON.stringify(schedule)});
  await send({type:'start',host:'old.test',duration:5});
  assert.equal(await query(),false);
  reloaded.length=notified.length=0;
  await send({type:'status'});
  assert.deepEqual(notified,[]);
  session.data.pause.until=Date.now()-1;
  chrome.alarms.onAlarm.run({name:'next-change'});
  assert.equal((await send({type:'status'})).pass,null);
  assert.equal(await query(),true);
  assert(notified.includes(1));
  assert.deepEqual(reloaded,[]);
  await send({type:'grayscale',enabled:false});
  assert.equal(local.data.grayscale,false);
  assert.equal(await query(),false);
  assert.deepEqual((await dnr.getDynamicRules())[0].condition.requestDomains,['old.test']);
  assert.deepEqual(reloaded,[1]);
});

test('pending navigation keeps the current document informed without reloading the tab', async t=>{
  const tab={id:7,url:'https://current.test/',pendingUrl:'https://next.test/'};
  t.mock.method(chrome.tabs,'query',async()=>[tab]);
  const changes=[];
  t.mock.method(chrome.tabs,'sendMessage',async(id,msg)=>{changes.push(msg.type);return false;});
  await local.set({grayscale:true,rules:[]});
  reloaded.length=0;
  await send({type:'add',rule:{host:'current.test',mode:'timed'}});
  await send({type:'start',host:'current.test',duration:5});
  assert.deepEqual(changes,['blockChanged','blockChanged']);
  assert.deepEqual(reloaded,[]);
});

test('a responding subframe cannot mask a missing top-level guard', async t=>{
  t.mock.method(chrome.tabs,'query',async()=>[{id:8,url:'https://before.test/'}]);
  t.mock.method(chrome.tabs,'sendMessage',async(id,msg,target)=>{
    if (target?.frameId===0) throw Error('No receiver in this frame');
    return true;
  });
  await local.set({grayscale:true,rules:[]});
  reloaded.length=0;
  await send({type:'add',rule:{host:'before.test',mode:'strict'}});
  assert.deepEqual(reloaded,[8]);
});
