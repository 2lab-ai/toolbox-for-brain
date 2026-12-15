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

const hostname = url => new URL(url).hostname.replace(/\.$/, '');
let policyRevision = 0, currentBlocked;
async function notifyTab(tab, grayscale, revision) {
  if (!tab.url) return;
  const host = hostname(tab.url), match = currentBlocked(host);
  // Allowed pages can embed blocked sites. Notify even during a navigation
  // in case it is canceled, but never wait on a frame's acknowledgement.
  const notify = () => chrome.tabs.sendMessage(tab.id,{type:'blockChanged',native:!grayscale}).catch(()=>{});
  if (grayscale || !match) notify();
  if (!match || tab.pendingUrl) return;
  if (grayscale) {
    // A child can answer a broadcast even if the top page predates installation.
    const ready = await chrome.tabs.sendMessage(tab.id,{type:'blockReady'},{frameId:0}).catch(()=>false);
    if (ready || revision !== policyRevision) return;
  }
  const current = await chrome.tabs.get(tab.id);
  if (revision !== policyRevision || current.url !== tab.url || current.pendingUrl) return;
  if (currentBlocked(host)) await chrome.tabs.reload(tab.id);
  else if (!grayscale) notify(); // A break began during tabs.get. Release the old grayscale lock.
}

async function interrupt(grayscale, revision) {
  const tabs = await chrome.tabs.query({url: ['https://*/*','http://*/*']});
  if (revision !== policyRevision) return;
  // A tab can close at any step. Its failure must not affect other tabs.
  for (const tab of tabs) notifyTab(tab, grayscale, revision).catch(()=>{});
}

async function sync(rules, pause, grayscale) {
  const state = plan(rules, pause, new Date());
  const ended = (grayscale || !state.pass) && await replace('Session', []);
  const changed = await replace('Dynamic', grayscale ? [] : state.dynamic);
  if (!grayscale && state.pass) await replace('Session', state.session);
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
  // Remember the active rule set across worker suspensions. A badge tick
  // shouldn't wake every frame. This contains rule domains, never tab URLs.
  const {grayRules} = await session.get('grayRules');
  const next = grayscale && state.dynamic.length ? JSON.stringify([state.dynamic,state.session]) : undefined;
  const notify = next !== grayRules || changed || ended;
  if (notify) {
    if (next) await session.set({grayRules:next});
    else await session.remove('grayRules');
  }
  return {state, notify};
}

async function handle(msg) {
  const original = await load();
  const old = (await session.get('pause')).pause;
  let rules = original, pause = old;
  const {perSite = false, grayscale:previous = true} = await local.get(['perSite','grayscale']);
  let grayscale = previous;
  switch (msg.type) {
    case 'grayscale':
      if (typeof msg.enabled !== 'boolean') throw Error('invalid');
      grayscale = msg.enabled;
      break;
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
    const {state, notify} = await sync(rules, pause, grayscale);
    if (rules !== original) await local.set({rules});
    if (grayscale !== previous) await local.set({grayscale});
    // A native break can change a pending tab query's decision without a new broadcast.
    currentBlocked = state.blocked;
    if (notify) {
      const revision = ++policyRevision;
      interrupt(grayscale, revision).catch(() => {
        // Retry a failed tab query at the next sync. Null matches neither a rules string nor an absent key.
        enqueue(() => revision === policyRevision && session.set({grayRules:null}));
      });
    }
    return {rules, pass:state.pass, perSite, grayscale};
  } catch (err) {
    await sync(original, old, previous);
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
  if (sender.id !== chrome.runtime.id) return;
  if (msg?.type === 'blocked' && Number.isInteger(sender.tab?.id) && /^https?:\/\//.test(sender.url)) {
    // Wait for a pending settings change without serializing frame reads.
    pending.then(async () => {
      const {rules=[], grayscale=true} = await local.get(['rules','grayscale']);
      const activeMode = msg.native ? !grayscale : grayscale;
      if (!activeMode || !rules.length) return false;
      const {pause} = await session.get('pause');
      const {blocked} = plan(rules,pause,new Date());
      if (blocked(hostname(sender.url))) return true;
      if (!sender.frameId) return false;
      if (sender.tab.url && blocked(hostname(sender.tab.url))) return true;
      return grayscale && Array.isArray(msg.parents) && msg.parents.some(origin=>
        /^https?:\/\//.test(origin) && new URL(origin).origin === origin && blocked(hostname(origin)));
    }).then(reply,()=>reply(false));
    return true;
  }
  if (!sender.url?.startsWith(chrome.runtime.getURL(''))) return;
  enqueue(() => handle(msg)).then(reply, err => reply({error:['invalid','limit'].includes(err.message) ? err.message : 'error'}));
  return true;
});
chrome.commands.onCommand.addListener(command => enqueue(async () => {
  if (!['zoom_in', 'zoom_out'].includes(command)) return;
  const scale = Number((await local.get('ytResize_scale')).ytResize_scale) || 1;
  const value = Math.round(scale * 100) + (command === 'zoom_in' ? 1 : -1);
  await local.set({ytResize_scale:Math.max(1, Math.min(8, value/100))});
}));
