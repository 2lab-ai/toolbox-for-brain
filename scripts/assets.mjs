import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

// Package the GitHub organization avatar locally, using its original framing.
// Keep the source JPEG unchanged. Use neutral grayscale for the monochrome UI.
const source = 'store/assets/src/2lab-ai.jpg';
const imageMagick = process.env.IMAGEMAGICK || 'convert';
fs.mkdirSync('extension/icons',{recursive:true});
for (const size of [16,32,48,128,300]) {
  const out = size === 300 ? 'store/assets/edge-logo-300.png' : 'extension/icons/'+size+'.png';
  execFileSync(imageMagick,[source, '-colorspace','Gray', '-filter','Lanczos',
    '-resize',size+'x'+size, '-depth','8', '-strip', '-define','png:exclude-chunk=date,time', out]);
}
