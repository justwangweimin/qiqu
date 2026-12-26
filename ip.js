'use strict';
/* 夏夏角色动作与配音引擎 —— 按思维导图实现 */
(function(){
const $=(s,r=document)=>r.querySelector(s);
const act=k=>'ip/'+k+'.webp';
const LINE={
 1:'小朋友，你好啊！我是夏夏，欢迎来到奇妙的触控空间。',
 2:'房间里有好多有趣的玩具，点一点它们会有惊喜哦！',
 3:'你今天穿的衣服好好看呀，是什么颜色的？',
 4:'想听故事还是玩游戏？都听你的',
 5:'如果有点不开心，我就安安静静地陪着你。',
 6:'累了就歇一会，不着急，我们慢慢玩吧！',
 7:'听着歌晃一晃小身子，挺舒服的，呵呵。',
 8:'想听首好听的儿歌吗？跟着夏夏一起唱啊！',
 9:'今天想学新的拼音字母吗？我可以陪你一起读。',
 10:'今天想吃什么水果呀？葡萄还是草莓？',
 11:'挖掘机工作的时候超酷的，要不要去看看？',
 12:'小小棋子本领大，我们一起学学怎么玩，好不好？',
 13:'海底藏着好多神奇的小鱼，要不要一起去探险啊？',
 14:'无论你想听故事、看动画，我都会陪着你。',
 15:'想看点好看的，还是听点好听的？你来选吧。',
 16:'我正在想今天要玩什么，你可以帮我想一下吗？',
 17:'你回来啦，让我们一起玩游戏吧。',
 18:'咦？点这里没有反应哦，试试旁边的玩具吧。',
 19:'小朋友，你回来了，这里还有好多好玩的等着我们呢。',
 20:'试试这个关卡吧，很好玩的。',
 21:'好无聊呀，你在干嘛呢？可不可以和我一起玩呀？',
 22:'我们来学习新知识吧，看看这里有什么有趣的。',
 23:'好玩的游戏来啦，我们冲呀！',
 24:'我们要闯关啦，你准备好了吗？',
 25:'我们来闯关呀，今天能闯到第几关呀？',
 26:'哈哈，又来玩闯关了，快和我继续玩吧。',
 27:'小朋友，你太棒了！啦啦 啦啦 啦 啦 啦！呵呵！',
 28:'闯关成功，你太棒了！',
 29:'这个还玩不了哦，咱们先闯前面的好不好？',
 30:'要先过完前面的关才能玩这个哦，一步一步来。',
 31:'别急呀，咱们先把前面的过了再来。',
 32:'哇，过关了，你看，解锁新的了。',
 33:'这也太厉害了吧！这关都过了，牛呀！',
 34:'太棒了太棒了，下一关要不要试试？',
 35:'故事还没听完哦，下次接着讲给你听。',
 36:'快看快看，新关卡开啦！',
 37:'好呀，我们来继续学习一下。'
};
const BODY=[3,4,5,6,7,8,9,10,11,12,13,14,15];
const BODY_ACT={3:'talk1',4:'tree',5:'side_talk',6:'headscratch',7:'bored',8:'talk2',
 9:'talk3',10:'rabbit',11:'invite',12:'think',13:'lookright',14:'back_hello',15:'tree'};
const LOCKED=[29,30,31];
const PASS=[27,32,33,34];
// 场景编号区间 → [入场提示语编号, 专属长待机动作]
const THEME=[
 [[8,9,10,11],9,'poem'],
 [[34,35,36,57],10,'rabbit'],
 [[23,24,25],11,'walk'],
 [[30,31,32,33],12,'think'],
 [[15,16,17,13,14],13,'penguin'],
 [[38,39,40,41,42,43],14,'poem'],
 [[44,45,46,47,48],15,'bored'],
 [[49,50,51,52,53],23,'tree'],
 [[12,18,19,20,21,22],13,'rabbit'],
 [[26,27,28,29],25,'think'],
 [[1,2,3],22,'side_talk'],
 [[37],23,'walkjump'],
 [[54,55,56],10,'invite'],
 [[4,5,6,7],22,'talk3']
];
function theme(id){for(const t of THEME)if(t[0].includes(id))return t;return [null,22,'headscratch']}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

let root,bubbleRoot,stageEl,actor,img,bubble,cloud,entryEl,token=0,seq=0,idleTimer,wakeTimer,idleGen=0,
    voiceGen=0,enabled=true,x=960,y=930,h=300,flip=false,sceneId=0,items=[],
    busy=false,asleep=false,lastBody=-1,audio=new Audio(),pendingVoice=null;

// ---------- 音效（WebAudio 实时合成，无需额外文件） ----------
let ac=null;
function ctx(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(C)ac=new C()}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});return ac}
function tone(f,d,type='sine',vol=.08,delay=0,slide=0){const c=ctx();if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.02)}
function sfx(k){switch(k){
 case 'pop':tone(480,.09,'sine',.11,0,760);break;
 case 'step':tone(155,.055,'triangle',.065);tone(310,.035,'sine',.025);break;
 case 'magic':[523,659,784,1046,1318].forEach((f,i)=>tone(f,.42,'sine',.07,i*.075));break;
 case 'ding':[784,1046,1318].forEach((f,i)=>tone(f,.36,'triangle',.075,i*.08));break;
 case 'dud':tone(260,.22,'sine',.08,0,185);break;
 case 'fanfare':[523,659,784,1046].forEach((f,i)=>tone(f,.22,'triangle',.085,i*.11));break;
 case 'snore':tone(110,.5,'sine',.05,0,90);break;
}}

// ---------- 语音 ----------
function stopVoice(){voiceGen++;audio.pause();try{audio.removeAttribute('src')}catch{}if(window.speechSynthesis)speechSynthesis.cancel()}
function tts(text){if(!enabled||!window.speechSynthesis||!text)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.92;speechSynthesis.speak(u)}catch{}}
function playVoice(n,after){stopVoice();const my=++voiceGen;if(!enabled||!n){if(after)after();return}
 const src='media/voice/'+String(n).padStart(2,'0')+'.mp3';let done=false;
 const finish=()=>{if(done||my!==voiceGen)return;done=true;if(after)after()};
 audio.onended=finish;audio.onerror=()=>{tts(LINE[n]||'');finish()};audio.src=src;audio.volume=1;
 audio.play().catch(()=>{pendingVoice=()=>playVoice(n,after);tts(LINE[n]||'');finish()});
}
function unlock(){const p=pendingVoice;if(p){pendingVoice=null;p()}}
function setBubble(t){if(!bubble)return;bubble.textContent=t||'';bubble.classList.toggle('on',!!t);if(bubbleRoot)bubbleRoot.classList.toggle('hasBubble',!!t);applyPos()}
function say(n,action,text,after){const my=++seq;stopVoice();if(text!==false)setBubble(text||LINE[n]||'');
 if(action)setAction(action);
 if(!n){if(after)after();return}
 playVoice(n,()=>{if(my===seq&&after)after()});
}

// ---------- 形象定位与动作 ----------
function place(px,py,height,faceLeft){x=px;y=py;h=height;flip=!!faceLeft;applyPos()}
function applyPos(){if(!actor)return;stageEl.style.setProperty('--ix',x+'px');stageEl.style.setProperty('--iy',y+'px');stageEl.style.setProperty('--ih',h+'px');actor.style.setProperty('--flip',flip?-1:1);
 const txt=bubble?bubble.textContent||'':'';const bw=clamp(txt.length*33+76,320,660),bx=clamp(x,bw/2+28,1920-bw/2-28);stageEl.style.setProperty('--bw',bw+'px');stageEl.style.setProperty('--bx',bx+'px');stageEl.style.setProperty('--tail',clamp(x-bx+bw/2,28,bw-28)+'px')}
function setAction(key,cls=''){if(!img)return;const src=act(key);if(img.getAttribute('src')!==src)img.src=src;actor.className='ipActor '+(cls||'')}
function sayIdle(){setAction('child','breathe')}

function init(){
 if(root&&root.isConnected)return;
 stageEl=$('#stage');if(!stageEl)return;
 root=document.createElement('div');root.id='ipLayer';root.className='ipLayer';
 root.innerHTML='<div class="ipActor breathe"><div class="ipCloud"></div><img class="ipImg" alt="夏夏" src="'+act('child')+'"></div>';
 entryEl=document.createElement('img');entryEl.className='ipEntry';entryEl.alt='';entryEl.src=act('entry_cloud_slide');
 bubbleRoot=document.createElement('div');bubbleRoot.id='ipBubbleLayer';bubbleRoot.className='ipBubbleLayer';
 bubbleRoot.innerHTML='<div class="ipBubble"></div>';
 stageEl.append(root,entryEl,bubbleRoot);
 actor=$('.ipActor',root);cloud=$('.ipCloud',root);img=$('.ipImg',root);bubble=$('.ipBubble',bubbleRoot);
 stageEl.addEventListener('click',e=>{
  if(e.target.closest('#overlay,.veil,.prop,.tool,.turn,.level,.guide,button,a')||actor.style.opacity==='0')return;
  const r=actor.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){e.preventDefault();e.stopImmediatePropagation();API.bodyClick()}
 },true);
 applyPos();
 document.addEventListener('pointerdown',()=>{unlock();bumpIdle()},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
}

// ---------- 动画序列 ----------
function hideEntry(){
 if(entryEl){entryEl.classList.remove('show');entryEl.style.opacity='0'}
 if(actor){actor.style.opacity='1'}
}
// 主界面「云朵滑梯入场」：按参考视频《角色刚开始进入/主界面.mp4》原样还原
// 透明云朵滑梯从右上生长并斜滑至中间偏下 → 夏夏坐滑梯滑下（带星光）→ 落到地毯上站定 → 云朵消散 → 打招呼
async function slideIn(){
 const my=++token;busy=true;asleep=false;setBubble('');
 if(entryEl){entryEl.style.opacity='';entryEl.classList.remove('show');entryEl.src=''}
 place(960,915,330,false);setAction('child','breathe');if(actor)actor.style.opacity='0';
 // 预解码透明素材后再播放，避免安卓首次加载动画空跑
 try{await Promise.all([act('entry_cloud_slide'),act('child'),act('back_hello')].map(src=>new Promise(r=>{
  const i=new Image();i.onload=i.onerror=()=>r(i.decode?i.decode().catch(()=>{}):Promise.resolve());i.src=src
 })))}catch{}
 if(my!==token)return false;
 if(entryEl){entryEl.src=act('entry_cloud_slide');void entryEl.offsetWidth;entryEl.classList.add('show');entryEl.style.opacity='1'}
 sfx('magic');
 await wait(1500);if(my!==token)return false;
 sfx('ding');
 await wait(2650);if(my!==token)return false;
 // 落地站定：叠加夏夏淡入下蹲缓冲，随后抬头露笑脸，配合云朵消散
 sfx('pop');
 await wait(180);if(my!==token)return false;
 // 先让云朵烟雾层淡出，再在前景地毯位置淡入本站姿态角色，避免双角色叠影
 if(entryEl){entryEl.classList.remove('show');entryEl.style.opacity='0'}
 await wait(600);if(my!==token)return false;
 setAction('back_hello','breathe');if(actor)actor.style.opacity='1';sfx('pop');
 await wait(680);if(my!==token)return false;
 setAction('child','breathe');if(entryEl)entryEl.src='';
 busy=false;return true;
}
// 分场景「从左侧滑入」：对应思维导图「从画面左侧向右小步跑进来，站定挥手，然后歪头笑」
// 复用角色库中的透明侧身行走循环(walk.webp)与歪头眨眼打招呼(back_hello.webp)
async function slideInLeft(tx,ty,th){
 const my=++token;busy=true;asleep=false;
 const sx=-200,steps=10;
 place(sx,ty,th,true);setAction('walk','walking');
 for(let i=1;i<=steps;i++){
  if(my!==token)return;
  const t=1-Math.pow(1-i/steps,2);
  place(sx+(tx-sx)*t,ty,th,true);
  if(i%2===1)sfx('step');await wait(62);
 }
 if(my!==token)return;
 place(tx,ty,th,false);setAction('back_hello','wave');sfx('pop');
 await wait(520);if(my!==token)return;
 setAction('back_hello','breathe');
 await wait(700);if(my!==token)return;
 setAction('child','breathe');busy=false;scheduleIdle();
}
async function walkTo(tx,ty,done){
 const my=++token;busy=true;asleep=false;
 const targetX=clamp(tx+(tx>x?110:-110),170,1750);
 const faceLeft=targetX<x;
 setAction('walk','walking');flip=faceLeft;applyPos();
 const steps=Math.max(2,Math.min(8,Math.round(Math.abs(targetX-x)/150)));
 const sx=x,sy=y;
 for(let i=1;i<=steps;i++){
  if(my!==token)return;
  place(sx+(targetX-sx)*i/steps,sy+(ty-sy)*i/steps,h,faceLeft);
  sfx('step');await wait(70);
 }
 if(my!==token)return;
 // 到达目标：侧身看目标，再转身面向小朋友做邀请手势
 setAction('side_talk','breathe');flip=faceLeft;applyPos();await wait(120);
 if(my!==token)return;
 setAction('invite','breathe');flip=false;applyPos();sfx('pop');busy=false;
 if(done)setTimeout(done,220);
}

// ---------- 玩具闪烁两次 ----------
function blinkAt(px,py,list){
 if(!list||!list.length)return;
 let best=null,bd=1e9;
 for(const [k,x0,y0,w0,h0] of list){const d=Math.hypot(px-(x0+w0/2),py-(y0+h0/2));if(d<bd){bd=d;best=[k,x0,y0,w0,h0]}}
 if(!best)return;
 const box=best[1]+','+best[2]+','+best[3]+','+best[4];
 const el=document.querySelector('.prop[data-box="'+box+'"]');
 if(el)flash(el);
}
function flash(el){el.classList.remove('blink2');void el.offsetWidth;el.classList.add('blink2');setTimeout(()=>el.classList.remove('blink2'),1600)}

// ---------- 待机升级 ----------
function bumpIdle(){
 clearTimeout(idleTimer);clearTimeout(wakeTimer);idleGen++;
 const gen=idleGen;
 if(asleep){asleep=false;place(x,y,h,false);say(17,'back_hello',null,()=>{sfx('fanfare');sayIdle()})}
 scheduleIdle(gen);
}
function scheduleIdle(gen=idleGen){
 clearTimeout(idleTimer);clearTimeout(wakeTimer);
 if(busy||!root||!root.isConnected||($('#overlay')&&$('#overlay').childElementCount))return;
 const alive=()=>gen===idleGen&&!busy&&!document.hidden&&root.isConnected;
 const t=theme(sceneId)[2];
 idleTimer=setTimeout(()=>{
  if(!alive())return;
  const a=pick(['scratch','jump','turnsmall',sceneId===0?'lookright':'level']);
  setAction(a,'breathe');
  if(a==='lookright')blinkAt(x+240,y-120,items);
  idleTimer=setTimeout(()=>{
   if(!alive())return;
   setAction('walkjump','hop');setTimeout(()=>{if(alive())setAction('back_hello','wave')},1800);
   sfx('ding');say(pick([20,22,23]),null,null,()=>{if(alive())sayIdle()});
   idleTimer=setTimeout(()=>{
    if(!alive())return;
    say(16,'think',null,()=>{if(alive())setAction(t,'breathe')});
    idleTimer=setTimeout(()=>{
     if(!alive())return;
     say(21,'bored',null,()=>{
      wakeTimer=setTimeout(()=>{if(!alive())return;asleep=true;setAction('sleep','sleeping');sfx('snore')},6000);
     });
    },45000);
   },35000);
  },25000);
 },12000+Math.random()*3000);
}

// ---------- 对外 API ----------
const API={
 init,
 enabled:()=>enabled,
 setEnabled(v){enabled=!!v;idleGen++;clearTimeout(idleTimer);clearTimeout(wakeTimer);
  if(!enabled){stopVoice();setBubble('');hideEntry()}else{say(1,'child');scheduleIdle()}},
 sfx,
 action:k=>act(k),
 onRender(id,reset){
  init();token++;busy=false;asleep=false;idleGen++;clearTimeout(idleTimer);clearTimeout(wakeTimer);
  sceneId=id;items=(window.SCENES&&SCENES[id]&&SCENES[id].items)||[];
  const leaf=!items.length;
  if(id===0){
   if(reset){slideIn().then(ok=>{if(!ok||sceneId!==0)return;say(1,'child');setTimeout(()=>{if(sceneId===0&&!busy)say(2,'talk1',null,()=>{sayIdle();scheduleIdle()})},6200)})}
   else{hideEntry();place(960,930,300,false);setAction('child','breathe');scheduleIdle()}
  }else if(leaf){
   hideEntry();
   slideInLeft(155,1035,168);
   say(pick([20,24,25,26]));
  }else{
   hideEntry();
   slideInLeft(280,1010,270);
   say(theme(id)[1]);
  }
 },
 bodyClick(){
  init();token++;busy=false;asleep=false;idleGen++;
  let n=pick(BODY.filter(v=>v!==lastBody));lastBody=n;
  setBubble('');say(n,BODY_ACT[n]||'talk1');sfx('pop');scheduleIdle();
 },
 target(px,py,after){
  init();asleep=false;idleGen++;clearTimeout(idleTimer);clearTimeout(wakeTimer);
  sfx('pop');const n=theme(sceneId)[1];
  walkTo(px,py,()=>{setBubble(LINE[n]);if(after)after();scheduleIdle()});
 },
 blank(px,py){
  init();token++;busy=false;asleep=false;idleGen++;
  const dir=px<x;
  setAction(dir?'confused_l':'confused_r','breathe');
  setBubble(LINE[18]);playVoice(18);sfx('dud');
  blinkAt(px,py,items);scheduleIdle();
 },
 locked(){init();sfx('dud');say(pick(LOCKED),'confused_r');scheduleIdle()},
 levelEnter(){init();sfx('pop');say(pick([20,22]),'level');scheduleIdle()},
 levelPass(allDone){
  init();sfx(allDone?'fanfare':'ding');
  say(allDone?28:pick(PASS),'jump',null,()=>{setAction('back_hello','breathe');setTimeout(sayIdle,1800)});
  scheduleIdle();
 },
 unlock(){init();sfx('ding');say(pick([32,36]),'child');scheduleIdle()},
 backHome(){init();sfx('fanfare');say(19,'back_hello',null,()=>sayIdle());scheduleIdle()},
 midExit(){init();say(35,'confused_l');scheduleIdle()},
 onTurn(){init();sfx('pop')},
 hideBubble(){stopVoice();setBubble('')},
 interrupt(){token++;idleGen++;busy=false;asleep=false;clearTimeout(idleTimer);clearTimeout(wakeTimer);stopVoice();if(entryEl){entryEl.classList.remove('show');entryEl.style.opacity='0';entryEl.src=''}if(actor)actor.style.opacity='1';setBubble('');if(sceneId===0)place(960,930,300,false);setAction('child','breathe');scheduleIdle()},
 bumpIdle
};
window.PARKIP=API;
})();
