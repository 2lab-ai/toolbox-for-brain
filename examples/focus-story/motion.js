// One continuous 36-second canvas timeline. The UI stills come from the packaged interface.
const cv=document.querySelector('canvas');
const c=cv.getContext('2d',{alpha:false});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u);};
const mix=(a,b,f)=>a+(b-a)*f;
const full=Math.PI*2;
const W=1600,H=1000,X=1150,Y=500;
const shots={};
let ko,points;
window.prepare=async data=>{
  ko=data.lang==='ko';points=data.targets;
  await Promise.all(Object.entries(data.images).map(async ([k,v])=>{
    const img=new Image();img.src=v;await img.decode();shots[k]=img;
  }));
  await document.fonts.ready;
};
function text(value,x,y,size,weight=650,color='white',align='left',max=1500,tracking=-.04) {
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  c.font=weight+' '+size+'px Inter, "Noto Sans CJK KR", system-ui, sans-serif';
  c.letterSpacing=(tracking*size)+'px';
  c.fillText(value,x,y,max);
}
function line(a,b,x,y,stroke='#383838',w=1) {
  c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
}
function rect(x,y,w,h,r,color) {
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function arc(x,y,r,width,color,f=1) {
  c.beginPath();c.arc(x,y,r,-Math.PI/2,full*f-Math.PI/2);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function mark(x,y,size) {
  c.save();rect(x-1,y-1,size+2,size+2,size*.18,'#444');
  rect(x,y,size,size,size*.18,'black');c.clip();c.drawImage(shots.mark,x,y,size,size);c.restore();
}
function backdrop(t) {
  c.fillStyle='#090909';c.fillRect(0,0,W,H);
  for(let i=0;i<5;i++) arc(X,Y,259+i*46,1,'#242424');
  for(let i=0;i<60;i++){
    const a=i*full/60-Math.PI/2;
    const long=i%5===0;const radius=354;
    const v=(long?15:6);
    const bright=i<=Math.floor(t/36*60);
    line(X+Math.cos(a)*radius,Y+Math.sin(a)*radius,X+Math.cos(a)*(radius+v),Y+Math.sin(a)*(radius+v),bright?'#c4c4c4':'#454545',long?3:1.5);
  }
  mark(82,62,60);text('Toolbox for Brain',164,94,36,700);
  text('2lab.ai',1518,94,30,600,'#ededed','right');
  line(82,889,1518,889,'#383838',2);
  if(t>=0)line(82,889,82+1436*t/36,889,'white',3);
}
function shot(key,w,x=X,y=Y) {
  const image=shots[key],h=w*image.height/image.width;
  const left=x-w/2,top=y-h/2;
  c.save();c.shadowColor='#000a';c.shadowBlur=38;c.shadowOffsetY=12;
  rect(left,top,w,h,21,'white');c.shadowColor='transparent';c.clip();
  c.drawImage(image,left,top,w,h);c.restore();
  return point=>[left+w*points[point][0],top+h*points[point][1]];
}
function cursor(x,y,show,hit,from=[1360,740]) {
  const m=smooth((show+1.2)/1.1);
  const px=mix(from[0],x,m),py=mix(from[1],y,m)-36*Math.sin(m*Math.PI);
  c.save();c.globalAlpha*=smooth((show+1.35)/.28)*(1-smooth((hit-.18)/.32));
  if(hit>0 && hit<.44){
    c.save();c.globalAlpha*=1-hit/.44;
    arc(x,y,13+94*smooth(hit/.44),6,'#999');c.restore();
  }
  c.translate(px,py);
  const s=1-.2*Math.exp(-((hit*12)**2));c.scale(s,s);
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='white';c.fillStyle='#0a0a0a';
  const arrow=new Path2D('M0 0 L3 49 L15 37 L25 58 L36 53 L26 32 L45 31 Z');
  c.shadowColor='#0007';c.shadowBlur=8;c.fill(arrow);c.stroke(arrow);c.restore();
}
const segments=[
 [0,4.5,'ONE MORE VIDEO','영상 하나만 더', ['Just five','minutes?'],['딱 5분만','보려고 했는데.'],['The next video starts.','An hour slips by.'],['다음 영상이 바로 시작되고,','어느새 한 시간이 지납니다.']],
 [4.5,8.5,'BLOCK','차단',['Block the site','in one click.'],['지금 보는 사이트,','한 번 눌러 차단.'],['Open the extension.','Select “Block this site”.'],['확장 프로그램을 열고','‘이 사이트 차단’을 누르세요.']],
 [8.5,12.8,'BREAK','잠깐 허용',['Need it now?','Pick 15 minutes.'],['다시 보고 싶다면','15분만 허용.'],['A break opens all standard sites.','Limit it to one site in Settings.'],['일반 차단이 모두 풀립니다.','설정에서 한 곳만 열 수도 있어요.']],
 [12.8,18,'TIME LAPSE','시간을 빠르게 재생 중',['Time’s up.','It blocks again.'],['시간이 끝나면','자동으로 차단.'],['You can also end the break early.'],['‘다시 차단’을 누르면 바로 끝나요.']],
 [18,22.6,'ALWAYS BLOCK','항상 차단',['One site stays','off limits.'],['이 사이트만은','계속 차단.'],['“Always block” stays in effect','during every break.'],['‘항상 차단’으로 지정한 곳은','잠깐 허용해도 열리지 않습니다.']],
 [22.6,27.4,'SCHEDULE','요일별 예약',['Keep dinner','screen-free.'],['저녁 시간은','비워 두세요.'],['Block a site every day','from 18:30 to 20:00.'],['매일 18시 30분부터 20시까지','원하는 사이트를 차단하세요.']],
 [27.4,32.2,'YOUTUBE','유튜브',['Keep the video.','Hide suggestions.'],['영상은 그대로,','추천은 숨김.'],['Hide Shorts and related videos.','Direct links still play.'],['쇼츠와 추천 목록을 숨겨도','직접 연 영상은 볼 수 있어요.']]
];
function scene(t,i){
  const [start,end,en,kr,h1,h2,s1,s2]=segments[i];
  const local=t-start, enter=i?smooth(local/.32):1;
  c.save();c.globalAlpha*=Math.min(enter,smooth((end-t)/.23));
  const x=84,y=404+18*(1-enter);
  text('0'+(i+1)+'    /    '+(ko?kr:en),x,y-137,24,600,'#adadad','left',600,.06);
  (ko?h2:h1).forEach((v,n)=>text(v,x,y+n*100,ko?80:88,730,n?'#bcbcbc':'white','left',678,-.05));
  (ko?s2:s1).forEach((v,n)=>text(v,x,y+225+n*48,ko?33:32,500,'#d0d0d0','left',675,-.025));
  if(i===0) {
    const f=smooth((t-.48)/3.25);
    arc(X,Y,299,4,'#343434');arc(X,Y,299,5,'#fff',.083+.917*f);
    text(String(Math.round(5+55*f)).padStart(2,'0'),X,Y-21,178,650,'white','center');
    text(ko?'분':'MINUTES',X,Y+107,30,540,'#aaa','center',420,.08);
  } else if(i===1) {
    const pos=shot(t<7.35?'start':'blocked',642);
    if(t<7.36)cursor(...pos('block'),t-7.28,t-7.28);
  } else if(i===2) {
    const pos=shot(t<11.9?'blocked':'running',642);
    if(t<11.91)cursor(...pos('fifteen'),t-11.83,t-11.83);
  } else if(i===3) {
    if(t<16.93){
      const pos=shot('accelerated',642);
      const [tx,ty]=pos('time');
      const remaining=Math.ceil(900*(1-smooth((t-12.93)/3.75)));

      text([Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':'),X-321+37,ty+3,54,700,'#101010');
    }else shot('blocked',642);
  } else if(i===4) {
    const pos=shot('rules',670);const [x0,y0]=pos('strict');
    c.strokeStyle='#111';c.lineWidth=3;c.beginPath();c.roundRect(x0-319,y0-36,638,72,10);c.stroke();
  } else if(i===5) {
    const pos=shot('schedule',483);cursor(...pos('save'),t-26.55,t-26.55);
  } else {
    const pos=shot(t<29.12?'filters':t<30.61?'shorts':'related',707);
    if(t<29.32)cursor(...pos('shorts'),t-29.12,t-29.12,[1135,716]);
    else cursor(...pos('related'),t-30.61,t-30.61,pos('shorts'));
  }
  c.restore();
}
window.frame=t=>{
  backdrop(t);
  if(t<0){
    text(ko?'한 번 눌러 차단.':'Block a site.',84,389,90,740,'white','left',660);
    text(ko?'15분만 허용.':'Allow 15 minutes.',84,500,89,720,'#bbb','left',661);
    text(ko?'시간이 끝나면 자동으로 다시 차단합니다.':'Blocking resumes when the timer ends.',84,635,31,500,'#ddd','left',658);
    shot('blocked',645);
  }else if(t<32.2)scene(t,segments.findIndex(s=>t<s[1]));
  else{
    c.fillStyle='#090909';c.fillRect(0,0,W,886);
    c.save();c.globalAlpha=smooth((t-32.2)/.45);
    mark(717,163,166);text('Toolbox for Brain',800,452,103,720,'white','center');
    text(ko?'차단은 한 번. 허용은 원하는 시간만큼.':'Your sites. Your time.',800,587,45,520,'#cecece','center');
    text('github.com/2lab-ai/toolbox-for-brain',800,740,33,560,'#f1f1f1','center');c.restore();
  }
  text('2lab.ai    /    Microsoft Edge',84,940,23,510,'#a5a5a5');
  text(t<0?'▶    00:36':'00:'+String(Math.floor(t)).padStart(2,'0')+'    /    00:36',1516,940,23,500,'#aaa','right',300,.025);
  return cv.toDataURL('image/png');
};
