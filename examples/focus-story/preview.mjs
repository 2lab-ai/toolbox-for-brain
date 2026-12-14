import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
for (const suffix of ['', '-ko']) {
  const base='docs/assets/focus-story'+suffix;
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',base+'.mp4'])).streams[0];
  assert.equal(meta.width,1600);
  assert.equal(meta.height,1000);
  assert.equal(Number(meta.duration),36);
  assert.equal(Number(meta.nb_frames),1080);
  assert.equal(meta.codec_name,'h264');
  // A fixed grayscale palette keeps diagrams clear and avoids dithering in the inline preview.
  execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-i',base+'.mp4',
    '-filter_complex','fps=7,scale=800:-2:flags=lanczos,format=gray,split[a][b];[a]palettegen=max_colors=64:reserve_transparent=1[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop','0',base+'.gif']);
}
