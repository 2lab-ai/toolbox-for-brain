import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
fs.mkdirSync('extension/icons',{recursive:true});
for(const size of [16,32,48,128,300]) {
  const out=size===300?'store/assets/edge-logo-300.png':'extension/icons/'+size+'.png';
  execFileSync('inkscape',['store/assets/src/mark.svg','-w',String(size),'-o',out]);
}
