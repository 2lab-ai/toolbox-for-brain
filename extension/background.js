import {merge, minutes, plan, readBackup} from './lib/rules.js';

const api = chrome.declarativeNetRequest;
const local = chrome.storage.local, session = chrome.storage.session;
const timer = 'next-change', safety = 'clock-check';
let pending = Promise.resolve();
function enqueue(task) {
  const result = pending.then(task);
  pending = result.catch(() => {});
  return result;
}

async function load() {
  const {rules, blockedDomains} = await local.get(['rules', 'blockedDomains']);
  if (rules) return rules;
  let migrated = [];
  const skipped = [];
  for (const item of Array.isArray(blockedDomains) ? blockedDomains : []) {
    try { migrated = merge(migrated, readBackup([item])); }
    catch { skipped.push(String(item)); }
  }
  await local.set({rules:migrated, skipped});
  await local.remove(['relaxModeUntil', 'blockedDomains']);
  return migrated;
}

async function replace(scope, desired) {
  const actual = await api['get' + scope + 'Rules']();
  const signature = list => JSON.stringify(list.map(x => [
    x.id, x.priority, x.action.type, [...x.condition.requestDomains].sort(), [...x.condition.resourceTypes].sort()
  ]).sort());
  if (signature(actual) === signature(desired)) return false;
  await api['update' + scope + 'Rules']({removeRuleIds:actual.map(r => r.id), addRules:desired});
  return true;
}

async function interrupt(blocked) {
  const tabs = await chrome.tabs.query({url: ['https://*/*','http://*/*']});
  await Promise.all(tabs.map(async tab => {
    try {
      if (!tab.url || tab.pendingUrl) return;
      const host = new URL(tab.url).hostname.replace(/\.$/, '');
      if (blocked(host)) await chrome.tabs.reload(tab.id);
    } catch { /* Tab closed during reconciliation. */ }
  }));
}

async function sync(rules, pause) {
  const state = plan(rules, pause, new Date());
  const ended = !state.pass && await replace('Session', []);
  const changed = await replace('Dynamic', state.dynamic);
  if (state.pass) await replace('Session', state.session);
  if (state.pass) await session.set({pause:state.pass});
  else await session.remove('pause');
  if (Number.isFinite(state.next)) {
    const alarm = await chrome.alarms.get(timer);
    if (alarm?.scheduledTime !== state.next) await chrome.alarms.create(timer, {when:state.next});
    if (!(await chrome.alarms.get(safety))) await chrome.alarms.create(safety, {periodInMinutes:1});
  } else {
    await chrome.alarms.clear(timer);
    await chrome.alarms.clear(safety);
  }
  if (state.pass) {
    await chrome.action.setBadgeBackgroundColor({color:'#111111'});
    await chrome.action.setBadgeTextColor({color:'#FFFFFF'});
  }
  await chrome.action.setBadgeText({text:state.pass ? String(Math.ceil((state.pass.until-Date.now())/60000)) : ''});
  if (state.dynamic.length && (changed || ended)) await interrupt(state.blocked);
  return state.pass;
}

async function handle(msg) {
  const original = await load();
  const old = (await session.get('pause')).pause;
  let rules = original, pause = old;
  const {perSite = false} = await local.get('perSite');
  switch (msg.type) {
    case 'add':
      rules = merge(original, [msg.rule]);
      if (msg.rule.mode === 'timed' && old?.host === '*') pause = null;
      break;
    case 'import': rules = merge(original, readBackup(msg.data)); break;
    case 'delete': rules = original.filter(r => JSON.stringify(r) !== msg.key); break;
    case 'stop': pause = null; break;
    case 'start':
      if ((perSite && msg.host === '*') || !minutes.includes(msg.duration) || plan(rules, old, new Date()).pass) throw Error('invalid');
      pause = {host:perSite ? msg.host : '*', until:Date.now()+msg.duration*60000};
      if (!plan(rules, pause, new Date()).pass) throw Error('invalid');
      break;
    case 'status': break;
    default: throw Error('invalid');
  }
  try {
    const pass = await sync(rules, pause);
    if (rules !== original) await local.set({rules});
    return {rules, pass, perSite};
  } catch (err) {
    await sync(original, old);
    throw err;
  }
}

const reconcile = () => enqueue(() => handle({type:'status'}));
chrome.runtime.onStartup.addListener(reconcile);
chrome.runtime.onInstalled.addListener(reconcile);
chrome.alarms.onAlarm.addListener(alarm => {
  if ([timer, safety].includes(alarm.name)) reconcile();
});
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL(''))) return;
  enqueue(() => handle(msg)).then(reply, err => reply({error:['invalid','limit'].includes(err.message) ? err.message : 'error'}));
  return true;
});
chrome.commands.onCommand.addListener(command => enqueue(async () => {
  if (!['zoom_in', 'zoom_out'].includes(command)) return;
  const scale = Number((await local.get('ytResize_scale')).ytResize_scale) || 1;
  const value = Math.round(scale * 100) + (command === 'zoom_in' ? 1 : -1);
  await local.set({ytResize_scale:Math.max(1, Math.min(8, value/100))});
}));
