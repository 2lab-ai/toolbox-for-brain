import {domain, minutes, plan} from './lib/rules.js';
import {$, t, element, request, fail, notice} from './lib/ui.js';

const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
let host = '', selected = '', countdown;
try { if (/^https?:\/\//.test(tab.url)) host = domain(tab.url); } catch {}
$('#site').textContent = host || t('noTab');
function render({rules, pass, perSite}) {
  clearInterval(countdown);
  const state = plan(rules,pass,new Date());
  const hard = state.locked(host);
  selected = state.match(host);
  const blocked = state.blocked(host);
  $('#state').hidden = !blocked;
  $('#state').textContent = t('on');
  $('#block').hidden = !host || blocked || !!selected;
  $('#break').hidden = hard || !!pass || (!selected && (perSite || !state.eligible.length || !!host));
  $('#scope').textContent = t(perSite ? 'thisOnly' : 'relax');
  $('#info').hidden = !hard && (!!host || !$('#break').hidden || !!pass);
  $('#info').textContent = t(hard ? 'locked' : 'noTabHint');
  $('#remaining').hidden = !pass;
  if (pass) {
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((pass.until - Date.now())/1000));
      $('#timer').textContent = [Math.floor(seconds/60), seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
      if (!seconds) { clearInterval(countdown); run({type:'status'}); }
    };
    countdown = setInterval(tick, 1000);
    tick();
  }
}
async function run(msg) {
  try {
    notice();
    const result = await request(msg);
    render(result);
    if (msg.type === 'start' && !result.grayscale && host && !plan(result.rules,result.pass,new Date()).blocked(host)) {
      const current = await chrome.tabs.get(tab.id);
      if (current.url === tab.url) await chrome.tabs.reload(tab.id);
    }
  } catch(e) { fail(e); }
}
for (const duration of minutes) {
  const btn = element('button', duration + t('minute'));
  btn.onclick = () => run({type:'start',host:selected,duration});
  $('#times').append(btn);
}
$('#block').onclick = () => run({type:'add',rule:{host,mode:'timed'}});
$('#stop').onclick = () => run({type:'stop'});
await run({type:'status'});

if (tab?.url?.startsWith('https://www.youtube.com/')) {
  $('#fit').hidden = false;
  const defaults = {behavior:'zoom',scale:1,offsetX:0,offsetY:0,fullscreenOnly:true};
  const update = (k,v) => chrome.storage.local.set({['ytResize_'+k]:v});
  async function load() {
    const values = await chrome.storage.local.get(Object.keys(defaults).map(k=>'ytResize_'+k));
    for (const [k, fallback] of Object.entries(defaults)) {
      const el = $('#'+k);
      const value = values['ytResize_'+k] ?? fallback;
      if (el.type === 'checkbox') el.checked = value;
      else el.value = value;
      el.oninput = () => update(k, el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value);
    }
    $('#factor').textContent = Number($('#scale').value).toFixed(2)+'×';
  }
  chrome.storage.onChanged.addListener(load);
  for (const w of [16,18,21,24,32]) {
    const b = element('button',w+':9');
    b.onclick = () => update('scale',Math.round(w/16*100)/100);
    $('#ratios').append(b);
  }
  for (const type of ['fitWidth','fitHeight']) {
    $('#'+type).onclick = () => chrome.tabs.sendMessage(tab.id,{type}).catch(()=>notice('reload'));
  }
  $('#reset').onclick = () => chrome.storage.local.set({ytResize_scale:1,ytResize_offsetX:0,ytResize_offsetY:0});
  await load();
}
