import fs from 'node:fs';
import assert from 'node:assert/strict';
import {zip} from './build-zip.mjs';
const {version}=JSON.parse(fs.readFileSync('extension/manifest.json'));
const name='toolbox-for-brain-'+version;
const stage=fs.mkdtempSync('dist/kit-');
function png(file,w,h) {
  const b=fs.readFileSync(stage+'/assets/'+file);
  assert.equal(b.readUInt32BE(16),w,file);
  assert.equal(b.readUInt32BE(20),h,file);
}
try {
  for (const suffix of ['.zip','.zip.sha256']) fs.copyFileSync('dist/'+name+suffix,stage+'/'+name+suffix);
  fs.copyFileSync('PRIVACY.md',stage+'/PRIVACY.md');
  fs.mkdirSync(stage+'/video/assets',{recursive:true});
  fs.copyFileSync('docs/index.html',stage+'/video/index.html');
  for (const suffix of ['', '-ko']) {
    for (const ext of ['.mp4','-poster.png']) {
      const file='assets/focus-story'+suffix+ext;
      fs.copyFileSync('docs/'+file,stage+'/video/'+file);
    }
  }
  fs.cpSync('store/listing',stage+'/listing',{recursive:true});
  fs.cpSync('store/assets',stage+'/assets',{recursive:true,filter:src=>!src.endsWith('/src')});
  fs.copyFileSync('store/listing/submission-checklist.md',stage+'/START-HERE.md');
  png('edge-logo-300.png',300,300);
  png('promo-small-440x280.png',440,280);
  for(const lang of ['en','ko']){
    const text=fs.readFileSync(stage+'/listing/'+lang+'.txt','utf8').trim();
    assert(text.length>=250&&text.length<=10000);
    png('promo-marquee-1400x560-'+lang+'.png',1400,560);
    const prefix='screenshots/'+lang+'/';
    const files=fs.readdirSync(stage+'/assets/'+prefix);
    assert.equal(files.length,3);
    for(const f of files) png(prefix+f,1280,800);
  }
  zip(stage,name+'-edge-kit.zip');
} finally { fs.rmSync(stage,{recursive:true,force:true}); }
