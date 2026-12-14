import test from 'node:test';
import assert from 'node:assert/strict';
import {domain, active, merge, nextBoundary, normalize, plan, readBackup} from '../extension/lib/rules.js';

const friday = (h,m=0) => new Date(2026,11,11,h,m);
const overnight = {host:'news.example',mode:'schedule',days:[5],start:'22:00',end:'08:00'};
const timed = host => ({host,mode:'timed'});
const strict = host => ({host,mode:'strict'});
const pause = host => ({host,until:friday(23).getTime()});
const list = [timed('one.test'),timed('two.test'),strict('live.one.test'),overnight];

test('URLs, IDNs, www and subdomains', () => {
  assert.equal(domain(' https://WWW.Example.com:443/hello '),'example.com');
  assert.equal(domain('*.shop.example.com'),'shop.example.com');
  assert.equal(domain('한글.kr'),new URL('https://한글.kr').hostname);
  assert.equal(domain('example.com.'),'example.com');
});
test('reject invalid hosts and non-web schemes', () => {
  for(const host of ['foo', '*', '', '.test', 'https://', 'a..b', 'http://bad name.example', 'a@b.test', 'file:///a', 'javascript:alert(1)', 'edge://settings']) assert.throws(()=>domain(host));
});
test('start included, end excluded, selected start weekday controls overnight window', () => {
  for(const [d,v] of [[friday(21,59),false],[friday(22),true],[friday(30),true],[friday(32),false],[friday(46),false],[friday(7),false]]) assert.equal(active(overnight,d),v);
});
test('normal schedule and earliest alarm, including rollover to next week', () => {
  const r={...overnight,start:'12:00',end:'13:00'};
  assert(active(r,friday(12))); assert(!active(r,friday(13)));
  assert.equal(nextBoundary([overnight,r],friday(12)),+friday(13));
  assert.equal(nextBoundary([overnight],friday(30)),+friday(32));
  assert.equal(nextBoundary([overnight],friday(32)),+friday(22+168));
});
test('breaks open all standard rules by default but respect strict children and schedules', () => {
  const p=plan(list,pause('*'),friday(22));
  assert(!p.blocked('one.test')); assert(!p.blocked('www.two.test'));
  assert(p.blocked('live.one.test')); assert(p.blocked('news.example'));
  assert.equal(p.dynamic[1].priority,3);
  assert.deepEqual(p.session[0].condition.requestDomains,['one.test','two.test']);
  assert.equal(p.next,+friday(23));
});
test('optional single-site breaks and exact suffixes', () => {
  const p=plan(list,pause('two.test'),friday(21));
  assert(!p.blocked('sub.two.test')); assert(p.blocked('one.test'));
  assert(!p.blocked('notone.test')); assert(!p.blocked('news.example'));
  assert.equal(p.match('blog.one.test'),'one.test');
  assert(!plan(list,pause('live.one.test'),friday(21)).pass);
});
test('expired or deleted breaks fail closed', () => {
  assert(plan(list,pause('*'),friday(23)).blocked('www.one.test'));
  assert(!plan([],pause('*'),friday(20)).pass);
  assert(!plan([strict('one.test'),timed('sub.one.test')],pause('*'),friday(22)).pass);
});
test('invalid time intervals or empty weekdays fail validation', () => {
  for (const patch of [{days:[]},{days:[7]},{days:['1']},{start:'08:00'},{end:'25:00'}]) assert.throws(()=>normalize({...overnight,...patch}));
});
test('legacy list and current backup merge without dropping other rules', () => {
  const r=readBackup(['www.one.test','one.test']);
  assert.deepEqual(r,[timed('one.test')]);
  assert.deepEqual(merge(list,readBackup({format:'toolbox-for-brain/1',rules:list})),list);
  assert.throws(()=>readBackup(['a.test',{}]));
  assert.throws(()=>readBackup({rules:[]}));
  assert.throws(()=>readBackup(Array.from({length:501},(_,i)=>i+'.test')));
});
