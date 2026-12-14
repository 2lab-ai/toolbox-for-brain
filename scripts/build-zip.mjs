// Stable order and timestamps make the store package reproducible on Linux.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const {version}=JSON.parse(fs.readFileSync('extension/manifest.json'));
export function zip(dir, name) {
  fs.mkdirSync('dist',{recursive:true});
  const dst=path.resolve('dist',name);
  fs.rmSync(dst,{force:true});
  const tmp=fs.mkdtempSync('dist/stage-');
  try {
    const names=fs.readdirSync(dir,{recursive:true}).sort().filter(f=>{
      const stat=fs.lstatSync(path.join(dir,f));
      if(stat.isSymbolicLink() || f.includes('\n') || path.basename(f).startsWith('.')) throw Error(f);
      return stat.isFile();
    });
    for (const f of names) {
      const p=path.join(tmp,f);
      fs.mkdirSync(path.dirname(p),{recursive:true});
      fs.copyFileSync(path.join(dir,f),p);
      fs.chmodSync(p,0o644);
      fs.utimesSync(p,946684800,946684800);
    }
    execFileSync('zip',['-q','-X',dst,'-@'],{cwd:tmp,input:names.join('\n')+'\n',env:{...process.env,TZ:'UTC'}});
    execFileSync('unzip',['-tq',dst]);
    const digest=createHash('sha256').update(fs.readFileSync(dst)).digest('hex');
    fs.writeFileSync(dst+'.sha256',digest+'  '+name+'\n');
    console.log(name,digest);
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  await import('./check-policy.mjs');
  zip('extension','toolbox-for-brain-'+version+'.zip');
}
