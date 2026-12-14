import {$, t, element, request, notice, fail} from './lib/ui.js';
import {active, normalize} from './lib/rules.js';
const days = [1,2,3,4,5,6,0];
let rules = [];
for (const d of days) {
  const day = element('button', t('day'+d));
  day.type = 'button';
  day.setAttribute('aria-pressed','true');
  day.dataset.day = d;
  day.onclick = () => day.setAttribute('aria-pressed', String(day.getAttribute('aria-pressed') !== 'true'));
  $('#days').append(day);
}
$('#mode').onchange = () => {
  $('#hours').hidden = $('#mode').value !== 'schedule';
  $('#hint').textContent = t($('#mode').value + 'Hint');
};
$('#mode').onchange();

function render(result) {
  rules = result.rules;
  $('#grayscale').checked = result.grayscale;
  $('#list').replaceChildren();
  $('#count').textContent = rules.length;
  if (!rules.length) $('#list').append(element('p', t('empty'), 'sub'));
  for (const r of rules) {
    const row = element('div', '', 'line rule');
    const name = element('div','','grow');
    const status = r.mode !== 'schedule' ? t(r.mode) :
      (r.days.length === 7 ? t('daily') : days.filter(d=>r.days.includes(d)).map(d=>t('day'+d)).join(' ')) +
      '  ' + r.start + ' – ' + r.end;
    name.append(element('strong',r.host),element('div',status,'sub'));
    const remove = element('button','×','remove');
    remove.setAttribute('aria-label',t('remove')+' '+r.host+' '+status);
    remove.title = t('remove');
    remove.onclick = async () => {
      if (!confirm(t('confirm') + ' ' + r.host + ' · ' + status + '?')) return;
      try { render(await request({type:'delete',key:JSON.stringify(r)})); notice('removed'); }
      catch (e) { fail(e); }
    };
    const on = active(r,new Date()) && !(r.mode==='timed' && ['*', r.host].includes(result.pass?.host));
    row.append(name, element('span', t(on?'on':'off'), on?'pill':'pill muted'), remove);
    $('#list').append(row);
  }
}
$('#create').onsubmit = async event => {
  event.preventDefault();
  try {
    const rule = normalize({
      host:$('#host').value,mode:$('#mode').value,
      days:[...document.querySelectorAll('#days [aria-pressed=true]')].map(el=>Number(el.dataset.day)),
      start:$('#start').value,end:$('#end').value
    });
    const count = rules.length;
    const result = await request({type:'add',rule});
    render(result);
    notice(result.rules.length === count ? 'duplicate' : 'added');
    $('#host').value = '';
  } catch(e) { fail(e instanceof TypeError ? Error('invalid') : e); }
};
$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({format:'toolbox-for-brain/1',rules},null,2)],{type:'application/json'}));
  a.download = 'toolbox-for-brain-rules.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async () => {
  const file = $('#file').files[0];
  if (!file) return;
  try {
    if (file.size > 1024*1024) throw Error('invalid');
    const data = JSON.parse(await file.text());
    render(await request({type:'import',data}));
    notice('imported');
  } catch (e) { fail(e.message === 'limit' ? e : Error('invalid')); }
  $('#file').value='';
};
$('#grayscale').onchange = async ({target}) => {
  target.disabled = true;
  try {
    render(await request({type:'grayscale',enabled:target.checked}));
    notice('saved');
  } catch (e) { target.checked = !target.checked; fail(e); }
  finally { target.disabled = false; }
};
function refresh() { request({type:'status'}).then(render).catch(fail); }
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 60000);
window.addEventListener('focus',refresh);
chrome.storage.local.get('skipped').then(({skipped}) => {
  if (skipped?.length) $('#skipped').textContent = t('skipped') + ' ' + skipped.join(', ');
});

import {filters} from './lib/rules.js';
for (const key of filters) {
  const label = element('label','','line');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = key;
  label.append(input, element('span',t(key)));
  $('#filters').append(label);
}
const prefs = await chrome.storage.local.get([...filters,'perSite']);
for (const key of [...filters,'perSite']) {
  const input = $('#'+key);
  input.checked = !!prefs[key];
  input.onchange = async () => {
    try {
      if (key === 'perSite') await request({type:'stop'});
      await chrome.storage.local.set({[key]:input.checked});
      notice('saved');
      refresh();
    } catch (e) { input.checked = !input.checked; fail(e); }
  };
}
