import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const read = p => fs.readFileSync('extension/'+p,'utf8');
const m=JSON.parse(read('manifest.json'));
assert.equal(m.manifest_version,3);
assert.equal(m.version,JSON.parse(fs.readFileSync('package.json')).version);
assert.equal(m.name,'Toolbox for Brain');
assert.deepEqual(m.permissions.sort(),['alarms','declarativeNetRequest','storage','tabs']);
assert(!m.host_permissions && !m.optional_host_permissions && !m.externally_connectable && !m.update_url);
const youtube = ['https://www.youtube.com/*'];
assert.deepEqual(m.content_scripts,[
  {matches:['http://*/*','https://*/*'],js:['content/block.js'],all_frames:true,run_at:'document_start'},
  {matches:youtube,js:['content/filters.js'],run_at:'document_start'},
  {matches:youtube,js:['content/resize.js'],all_frames:false}
]);
const files = fs.readdirSync('extension',{recursive:true}).filter(f=>fs.statSync('extension/'+f).isFile());
const expected = [
  'manifest.json', m.action.default_popup, m.options_ui.page, m.background.service_worker,
  'options.js','popup.css','popup.js','lib/ui.js','lib/rules.js',
  ...m.content_scripts.flatMap(s=>s.js),...Object.values(m.icons),
  '_locales/en/messages.json','_locales/ko/messages.json'
];
assert.deepEqual(files.sort(),expected.sort());
for (const [size,file] of Object.entries(m.icons)) {
  const data=fs.readFileSync('extension/'+file);
  assert.equal(data.toString('ascii',1,4),'PNG');
  for (const pos of [16,20]) assert.equal(data.readUInt32BE(pos),Number(size));
}
const en=JSON.parse(read('_locales/en/messages.json'));
for(const lang of ['en','ko']){
  const messages = JSON.parse(read('_locales/'+lang+'/messages.json'));
  assert.deepEqual(Object.keys(messages).sort(),Object.keys(en).sort());
  assert(messages.description.message.length<=132);
  for(const s of Object.values(messages)) assert(s.message.trim().length);
}
for (const file of files) {
  if (!/\.(js|html|css)$/.test(file)) continue;
  const src=read(file);
  if(file.endsWith('.js')) execFileSync(process.execPath,['--check','extension/'+file]);
  assert(!/\beval\s*\(|\bnew Function\b|\bfetch\s*\(|XMLHttpRequest|WebSocket|innerHTML|<all_urls>|https?:\/\/[^'"\s]+\.(?:js|css)/i.test(src),file);
  if (file.endsWith('.html')) {
    for (const [,key] of src.matchAll(/data-(?:label|i18n)="([^"]+)"/g)) assert(en[key],key);
    for (const [,p] of src.matchAll(/(?:src|href)="([^"]+)"/g)) assert(files.includes(path.normalize(p)),p);
  }
}
console.log('Package checks passed for '+m.version+' ('+files.length+' files).');
