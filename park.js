'use strict';
const S=window.SCENES, cfg=window.PARK, $=s=>document.querySelector(s), stage=$('#stage'), overlay=$('#overlay'), view=$('#view');
const ICON={'关闭':'close','主页':'home','返回':'back','背景音乐':'music','语音控制':'mic','AI问答':'ai','左箭头':'prev','右箭头':'next'};
const art=k=>'art/'+(ICON[k]||k)+'.webp', clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), esc=x=>String(x).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
let path=[0],id=0,offset=0,scale=1,rot=false,timer,clean=null,playing=false,voice=true,remember=false;
try{remember=localStorage.getItem('park.optin')!=='no'}catch{}
function fit(){const w=innerWidth,h=innerHeight;rot=w<h*.87;const aw=Math.max(320,w-48),ah=Math.max(240,h-48);scale=Math.min((rot?ah:aw)/1920,(rot?aw:ah)/1080);const sw=(rot?1080:1920)*scale,sh=(rot?1920:1080)*scale;stage.style.transform=`translate(${(w-sw)/2+(rot?sw:0)}px,${(h-sh)/2}px) rotate(${rot?90:0}deg) scale(${scale})`}
addEventListener('resize',fit);fit();
function tip(t,ms=2800){clearTimeout(timer);$('#tip').textContent=t;timer=setTimeout(()=>$('#tip').textContent='',ms)}
function say(t){/* 录音配音由 PARKIP 统一负责；此处保留给未启用角色引擎的场景 */}
function btn(t,fn,cls='pill'){const b=document.createElement('button');b.className=cls;b.textContent=t;b.onclick=fn;return b}
function pic(parent,cls,key,label,fn,x,y,w=115,h=115){const b=btn('',fn,cls);b.setAttribute('aria-label',label);b.title=label;b.dataset.box=[x,y,w,h].join(',');b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;b.innerHTML=`<img src="${art(key)}" alt="">`;parent.append(b);return b}
function hide(){if(clean){const c=clean;clean=null;c()}overlay.innerHTML='';playing=false;syncMusic();if(window.speechSynthesis)speechSynthesis.cancel()}
function dialog(title,body,actions){hide();window.PARKIP?.interrupt();overlay.innerHTML=`<div class="veil"><section role="dialog" aria-modal="true" class="box"><h2>${esc(title)}</h2><p>${esc(body)}</p><div class="actions"></div></section></div>`;const row=$('.actions');for(const [t,fn,cls] of actions)row.append(btn(t,fn,cls||'pill'));$('.veil').onclick=e=>{if(e.target===$('.veil'))hide()};return row}
function label(i){return typeof i==='number'?S[i].name:cfg.apps[i][0]}
function go(i){if(typeof i==='string')return openApp(i);path.push(i);offset=0;render(true);say(label(i))}
function back(){if(overlay.childElementCount){hide();return}if(path.length>1){path.pop();render(false);if(path.length===1)window.PARKIP?.backHome();else window.PARKIP?.sfx('pop')}else{window.PARKIP?.midExit();exitPark()}}
function home(){hide();path=[0];render(false);window.PARKIP?.backHome()}
function exitPark(){dialog('休息一下？','可以留在乐园，或暂停音乐，稍后再回来。',[['继续学习',hide],['休息一下',()=>{mus=false;voice=false;window.PARKIP?.setEnabled(false);syncMusic();dialog('休息时间','看看远处，让眼睛放松一下。关闭网页即可退出乐园。',[['回到乐园',()=>{voice=true;window.PARKIP?.setEnabled(true);home()}]])},'pill warm']])}
function openApp(key){window.PARKIP?.interrupt();window.PARKIP?.sfx('pop');const [title,pkg,link]=cfg.apps[key];if(!pkg&&!link){dialog(title,'还没有这个应用的启动信息。请先补充包名或专用链接。',[['知道了',hide]]);return}
 const android=/Android/i.test(navigator.userAgent);const row=dialog(title,android?'请确认应用已经安装。若没有响应，请从设备的应用列表打开。':'这是安卓应用入口。请在安装了该应用的安卓设备上打开此页面。',[['返回',hide]]);
 if(android){const a=document.createElement('a');a.className='pill warm';a.textContent='打开应用';a.href=link||`intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${pkg};end`;a.onclick=()=>{if(!link)tip('如果浏览器未响应，请从应用列表打开。')};row.append(a)}
}
// 轻音乐只在按下音乐按钮后开始。网页隐藏、进入播放器或休息时停播。
let mus=false,ctx,bgm=new Audio(),seq=0,track=-1,tick;
const songs=['0247542032454201','4724564275420224','4202457242032120'];
function pick(n){if(n<2)return 0;const a=Math.floor(Math.random()*(n-1));return track<0?Math.floor(Math.random()*n):a+(a>=track?1:0)}
function note(){if(!mus||playing||document.hidden)return;if(seq===0)track=pick(songs.length);const score=songs[track],time=ctx.currentTime;const hz=[261.63,293.66,329.63,349.23,392,440,493.88,523.25];
 function bell(f,v){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(v,time+.04);g.gain.exponentialRampToValueAtTime(.0001,time+1.6);o.connect(g).connect(ctx.destination);o.start();o.stop(time+1.65)}
 bell(hz[+score[seq%score.length]],.062);if(seq%4===0)bell(hz[[0,3,4,0][(seq/4)%4]]/2,.038);seq=(seq+1)%(score.length*2);tick=setTimeout(note,[460,520,410][track])}
function soundError(){mus=false;syncMusic();tip('当前设备无法播放音乐，请检查音频文件或浏览器权限')}
bgm.onended=()=>{bgm.removeAttribute('src');syncMusic()};bgm.volume=.32;
function syncMusic(){clearTimeout(tick);const b=$('#music');if(b){b.classList.toggle('off',!mus);b.setAttribute('aria-pressed',String(mus));b.title=mus?'关闭背景音乐':'开启背景音乐'}
 if(!mus||playing||document.hidden){bgm.pause();if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{});return}
 if(cfg.music.length){if(!bgm.getAttribute('src')){track=pick(cfg.music.length);bgm.src=cfg.music[track]}bgm.play().catch(e=>{if(e.name!=='AbortError')soundError()});return}
 try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(soundError);note()}catch{soundError()}}
document.addEventListener('visibilitychange',()=>{syncMusic();if(document.hidden)$('video')?.pause()});
function help(){if(cfg.askUrl&&/^https:\/\//i.test(cfg.askUrl)){window.open(cfg.askUrl,'_blank','noopener');return}
 const row=dialog('乐园小助手','AI 问答尚未接入。先试试这些常见问题吧！',[['怎样选课？',()=>advice('点房间里的家具，再选喜欢的剧场。橙色按钮就是当前可以学的一关。')],['怎样解锁？',()=>advice('从第一关开始，看完才会解锁下一关。已经通过的可以随时重看。演示与正式课程分开计进度。')],['学习记录',saveOptions],['返回',hide,'pill warm']]);row.classList.add('chapter')}
function advice(t){dialog('乐园小助手',t,[['再问一个',help],['知道了',hide,'pill warm']]);say(t)}
function saveOptions(){const row=dialog('学习记录',remember?'本机会自动记住学习进度，下次用同一浏览器、同一地址打开可以继续。演示记录单独保存，不会计入正式课程。':'已暂停本机记忆，只在本次打开期间保留进度。重新开启后可接着之前的记录学习。',[['返回',help],[remember?'清空本机记录':'开启本机记忆',()=>{try{if(remember){for(const c of cache.values())c.pct.fill(0);for(const k of Object.keys(localStorage))if(k.startsWith('park.'+cfg.edition+'.'))localStorage.removeItem(k);hide();render(true);tip('本机学习记录已清空')}else{localStorage.setItem('park.optin','yes');remember=true;for(const c of cache.values()){restore(c);save(c)}hide();render(true);tip('已开启本机记忆')}}catch{tip('浏览器限制了本机存储，本次进度仍可使用')}},'pill warm'],[remember?'停止记忆':'关闭',()=>{try{localStorage.setItem('park.optin',remember?'no':'yes');remember=!remember;hide();render(true);tip(remember?'已开启本机记忆':'已停止自动保存')}catch{tip('浏览器限制了本机存储，本次进度仍可使用')}}]])}
function guide(parent,text,small=false){const g=btn('',()=>window.PARKIP?.bodyClick(),'guide'+(small?' small':''));g.setAttribute('aria-label',text);g.innerHTML=`<span class="person"><img src="${esc(window.PARKIP?.action('level')||'guide.svg')}" alt=""></span><span class="guideHint">${esc(text)}</span>`;parent.append(g)}
function tools(box){pic(box,'tool','关闭','关闭',exitPark,1755,36);if(id){pic(box,'tool','主页','回到主页',home,1755,350);pic(box,'tool','返回','返回上级',back,1755,467)}
 pic(box,'tool','背景音乐','背景音乐',()=>{mus=!mus;syncMusic();if(mus)tip('背景音乐已开启',1300)},1755,584).id='music';
 const mic=pic(box,'tool','语音控制','语音提示',()=>{voice=!voice;mic.classList.toggle('off',!voice);mic.setAttribute('aria-pressed',String(voice));window.PARKIP?.setEnabled(voice);tip(voice?'语音提示已开启':'语音提示已关闭')},1755,701);mic.classList.toggle('off',!voice);mic.setAttribute('aria-pressed',String(voice));pic(box,'tool','AI问答','AI 问答与学习记录',help,1755,818);syncMusic()}
const cache=new Map();
function source(c,n){const u=String(c.conf.urls?.[n]||c.conf.pattern?.split('{n}').join(String(n+1))||'').trim();if(u)return u;if((cfg.playerMode||'inline')==='inline')return String(cfg.fallbackVideo||'media/sample.mp4').trim();return ''}
function restore(c){if(!remember)return;try{const prior=JSON.parse(localStorage.getItem(c.key)||'[]');for(let i=0;i<c.count;i++)c.pct[i]=Math.max(c.pct[i],clamp(Number(prior[i])||0,0,100))}catch{tip('未能读取本机进度')}}
function save(c){if(remember)try{localStorage.setItem(c.key,JSON.stringify(c.pct))}catch{tip('浏览器无法保存进度，本次学习仍可继续')}}
function course(){if(cache.has(id))return cache.get(id);const s=S[id],conf=cfg.courses[s.name]||{},count=Math.max(1,Number(conf.count)||conf.urls?.length&&Math.max(s.count,conf.urls.length)||s.count);const demo=!(conf.pattern||conf.urls?.some(x=>x?.trim())||conf.mediaId);
 const c={s,conf,count,demo,key:`park.${cfg.edition}.${id}.${demo?'demo':'video'}`,pct:Array.from({length:count},(_,i)=>clamp(Math.floor(+conf.progress?.[i]||0),0,100)),get next(){const n=this.pct.findIndex(v=>v<100);return n<0?count:n},get paged(){return count>=30},get per(){return this.paged?4:Math.min(count,id===36?5:[51,52,53,42].includes(id)?2:4)},name(n){return conf.names?.[n]||`第 ${n+1} 关`}};restore(c);cache.set(id,c);return c}
function cardKey(c,n){return c.s.cards[n]||(!([6,41,42].includes(id))?c.s.cards[n%c.s.cards.length]:null)}
function render(reset=false){tip('');id=path[path.length-1];const s=S[id];document.title=id?s.name+' · 奇趣学习乐园':'奇趣学习乐园';$('#wash').style.backgroundImage=`url("${art(s.bg)}")`;
 view.innerHTML=`<section class="scene" aria-label="${esc(s.name)}"><img class="backdrop" alt="" src="${art(s.bg)}"></section>`;const box=$('.scene');
 // 任何功能按钮按下时立即中止角色动画/语音，保证按钮响应优先级最高
 box.addEventListener('click',e=>{if(e.target.closest('.tool,.turn,.level,.guide'))window.PARKIP?.interrupt()},true);
 if(s.items){for(const [k,x,y,w,h,to] of s.items)pic(box,'prop',k,label(to),()=>go(to),x,y,w,h);
 box.addEventListener('click',e=>{if(e.detail===0||e.target.closest('.tool,.turn,.guide,.level'))return;const m=new DOMMatrix(getComputedStyle(stage).transform).inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);let hit;
  for(let j=s.items.length-1;j>=0;j--){const [k,x,y,w,h,to,mask]=s.items[j],u=(p.x-x)/w,v=(p.y-y)/h;if(u>=0&&u<1&&v>=0&&v<1){const bit=Math.floor(v*32)*32+Math.floor(u*32);if(parseInt(mask[Math.floor(bit/4)],16)&(1<<(3-bit%4))){hit=to;break}}}
  e.preventDefault();e.stopImmediatePropagation();
  // 按钮触发优先：立即执行入口跳转，角色动作/配音只作为并行表现，不阻塞交互
  // 切换场景时由 onRender 的「从左侧滑入」负责入场；仅同场景点击才触发走向目标
  if(hit!==undefined){const el=e.target.closest('.prop');if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),360)}const same=(hit===id);go(hit);if(same)window.PARKIP?.target(p.x,p.y);return}
  if(e.target.closest('.prop'))tip('点图标上不透明的部分试试');
  window.PARKIP?.blank(p.x,p.y);
 },true);
 if(!id)box.insertAdjacentHTML('beforeend','<img class="title" alt="奇趣学习乐园" src="art/title.webp">')}else levels(box,reset);tools(box);window.PARKIP?.onRender(id,reset)}
// 空白关卡图层的字槽：序号 n=[x,y,宽%]、课名 t=[x,y,宽%,高%]、百分比 p=[x,y,宽%,高%]，均为区域中心与可用范围。
const slots={2:{n:[53.2,13.8,13],t:[45,27,48,10],p:[77.5,26.5,10,9]},5:{n:[38.5,16.0,11],t:[30.5,31,38,10],p:[57.5,30.5,9,10]},7:{n:[38.4,16.0,12],t:[30,32.5,45,11],p:[61.5,31.5,10,10]},14:[{n:[36.5,32,12],t:[48.5,60,72,20],p:[74,32,18,24]},{n:[37,41,12],t:[50,73,76,20],p:[80,41,18,30]},{n:[38,38,12],t:[50,70,74,22],p:[77,37,17,29]},{n:[37,35,12],t:[49,70,74,22],p:[76.5,35,19,28]}],17:{n:[39.3,44.5,14],t:[49.5,72.5,84,24],p:[80,45,19,25]},19:[{n:[42.5,15.3,11],t:[48.5,27.5,62,7.5],p:[72.5,15.5,12,11]},{n:[42.5,15.3,11],t:[48.5,27.5,62,7.5],p:[72.5,15.5,12,11]},{n:[42.5,15.3,11],t:[48.5,27.5,62,7.5],p:[72.5,15.5,12,11]},{n:[32,16,10],t:[41,28,52,8],p:[63,16,12,11]}],20:{n:[46.0,14.8,11],t:[51.5,24.5,52,7.5],p:[74,14.5,11,11]},22:{n:[44.2,13.9,11],t:[50,25.5,59,7.5],p:[73.5,14.5,10,11]},33:{n:[52.4,22.4,13],t:[51.5,47.5,62,15],p:[51.5,72.5,26,15]},36:{n:[51.4,11.9,12],t:[49.5,82.5,48,13],p:[77.5,27,14,14]},40:{n:[53.3,28.4,14],t:[51.5,47,62,10],p:[74,70,22,20]},47:{n:[53.6,19.1,13],t:[45,36,53,10],p:[82,36,12,10]},48:{n:[52.7,14.5,13],t:[43,29,57,10],p:[82,29,13,10]},51:{n:[22.7,56.7,8],t:[55.5,54,34,30],p:[83.5,54,14,30]},52:{n:[26.9,50.6,7],t:[54.5,50.5,32,38],p:[80,50.5,13,38]},53:{n:[23.3,49.6,8],t:[54.5,49,36,27],p:[81.5,49,12,27]}};
function fill(c,n,w,h){const s=slots[id===57?36:id],a=Array.isArray(s)?s[n%s.length]:s,name=c.conf.names?.[n]||`探索 ${n+1}`;function txt(x,y,t,size,width,color){return `<span class="peg" style="left:${x}%;top:${y}%;font-size:${size}px;width:${width}%;color:${color}">${esc(t)}</span>`}
 if(id===10)return txt(49,34,name,Math.min(106,240/name.length),72,'#ab5028')+txt(50,92,`第 ${n+1} 关 · ${c.pct[n]}%`,23,84,'#773b23');
 if(!a)return '';const wide=[51,52,53].includes(id),wood=[19,20,22,40,47,48].includes(id),tiny=[19,20,22].includes(id);let fg='#522f2a';if(wood||wide||[17,36,57].includes(id))fg='#fff7c1';if(id===14)fg='#365a79';if(id===47)fg='#824914';if(id===48)fg='#503581';
 const em=t=>Array.from(String(t)).reduce((s,ch)=>s+(ch.charCodeAt(0)>255?1:.58),0);
 function box(z,t,color,maxFont,fx,fy,scale){const[x,y,bw,bh]=z,boxW=w*bw/100,boxH=h*(bh||bh===0?bh:25)/100,size=Math.max(9,Math.min(maxFont,boxH*fy,boxW*fx/Math.max(1,em(t)))*(scale||1));return `<span class="peg" style="left:${x}%;top:${y}%;font-size:${size.toFixed(1)}px;width:${bw}%;color:${color}">${esc(t)}</span>`}
 const ts=id===22?[a.t[0],[24.7,31.1,25.9,25.1][n%4],a.t[2],a.t[3]]:a.t;
 const ns=id===22&&n%4===1?[42.3,18.9,11]:a.n,ps=id===22&&n%4===1?[72.1,19.9,12,12]:a.p;
 return box([ns[0],ns[1],ns[2],25],n+1,fg,wide?42:38,.92,.9)+box(ts,name,'#513e35',wide?34:tiny?22:28,.94,.76,[19,22].includes(id)&&Array.from(name).length>9?.85:1)+box(ps,c.pct[n]+'%','#215b7b',wide?26:tiny?18:22,.9,.85)}
function levels(box,reset){const c=course(),per=c.per,max=Math.ceil(c.count/per)-1;offset=clamp(reset?Math.floor(c.next/per):offset,0,max);const sum=Math.floor(c.pct.slice(0,Math.min(c.count,c.next+1)).reduce((a,b)=>a+b,0)/c.count);
 const top=({16:495,11:450,23:455,43:455,46:430,10:390,17:435,47:436,48:425,51:396,52:415,53:416,14:408,57:415})[id]||365;
 box.insertAdjacentHTML('beforeend',`<div class="summary"><span>已完成 ${c.next} / ${c.count} 关</span><span class="meter"><i style="width:${sum}%"></i></span>${sum}%${c.demo?'<em>演示</em>':''}</div><div class="lane" style="--top:${top}px"><div class="track"></div></div><div class="pager"></div>`);
 const lane=$('.lane'),track=$('.track'),pager=$('.pager');const prev=pic(box,'turn','左箭头','上一页',()=>turn(-1),1657,942),next=pic(box,'turn','右箭头','下一页',()=>turn(1),1793,942);prev.hidden=next.hidden=!max;
 /* 选关页的角色引导统一由 PARKIP 夏夏（左侧滑入+气泡）呈现，不再重复插入 .guide 小人头像 */
 function draw(){track.innerHTML='';const start=c.paged?offset*per:0,end=c.paged?Math.min(start+per,c.count):c.count;
 for(let n=start;n<end;n++){
 const locked=n>c.next,b=btn('',()=>{if(locked)play(n);else{window.PARKIP?.levelEnter();play(n)}},'level '+(locked?'locked':n===c.next?'current':'passed'));b.style.width=(1695/per)+'px';b.setAttribute('aria-label',`第${n+1}关 ${c.conf.names?.[n]||''} ${locked?'未解锁':n===c.next?'开始学习':'回看'}`);b.setAttribute('aria-disabled',String(locked));
 const k=cardKey(c,n),custom=!k;const picture=document.createElement('span');picture.className='picture';const im=new Image();im.alt='';im.draggable=false;
 function size(){const aspect=im.naturalWidth/im.naturalHeight||1;let h=Math.min(405,(1695/per-30)/aspect);if([16,46,43,11,23].includes(id))h=Math.min(337,h);if([51,52,53].includes(id))h=Math.min(h,300);const w=h*aspect;picture.style.width=w+'px';picture.style.height=h+'px';if(picture.children.length===1&&!custom)picture.insertAdjacentHTML('beforeend',fill(c,n,w,h))}
 im.onload=size;im.src=custom?'guide.svg':art(k);picture.append(im);b.append(picture);const tag=document.createElement('span');tag.className='tag';tag.innerHTML=(locked?'<i class="lock"></i>':n===c.next?'<svg viewBox="0 0 20 24"><path d="M2 1L20 12L2 23Z" fill="white"/></svg>':'✓ ')+esc((custom?c.name(n)+' · ':'')+(locked?`第 ${n+1} 关`:n===c.next?(c.pct[n]?'继续':'开始'):'回看')+'  '+(locked?0:c.pct[n])+'%');b.append(tag);track.append(b)}update()}
 function update(){prev.disabled=offset===0;next.disabled=offset===max;pager.innerHTML=c.paged?`第 ${offset+1} / ${max+1} 页`:max?`左右滑动　${Array.from({length:max+1},(_,i)=>`<i class="${i===offset?'on':''}"></i>`).join('')}`:`共 ${c.count} 关`;track.style.transform=`translateX(${-1695*(c.paged?0:offset)}px)`}
 function turn(delta){const target=clamp(offset+delta,0,max);offset=target;c.paged?draw():update();window.PARKIP?.onTurn()}
 if(!c.paged&&max){let start=null,drag=0,suppress=false;const pos=e=>(rot?e.clientY:e.clientX)/scale;lane.onpointerdown=e=>{if(e.button!==0)return;start=pos(e);drag=0;suppress=false;track.style.transition='none'};lane.onpointermove=e=>{if(start===null)return;drag=pos(e)-start;if(Math.abs(drag)>14){suppress=true;lane.setPointerCapture(e.pointerId);const dist=(offset===0&&drag>0||offset===max&&drag<0)?drag*.2:drag;track.style.transform=`translateX(${-offset*1695+dist}px)`}};lane.onpointerup=lane.onpointercancel=e=>{if(start===null)return;start=null;track.style.transition='';turn(e.type==='pointercancel'||Math.abs(drag)<70?0:drag>0?-1:1)};lane.addEventListener('click',e=>{if(suppress){e.stopPropagation();suppress=false}},true)}draw()}
// 整个播放器只有此处能进入下一关。示例与真实视频的记录永不混用。
function play(n){const c=course();if(n<0||n>=c.count)return;if(n>c.next){const t=`先完成第 ${c.next+1} 关，再来这里吧！`;tip(t);window.PARKIP?.locked();return}
 const url=source(c,n);if(!c.demo&&!url&&!c.conf.mediaId){dialog('这节课还没准备好','尚未填写本关视频链接，学习进度保持不变。',[['返回选关',hide]]);return}
 const external=(cfg.playerMode||'inline')==='external'&&c.conf.mediaId;
 hide();playing=true;syncMusic();const title=`${c.s.name} · 第 ${n+1} 关`;
 overlay.innerHTML=`<div class="veil"><section role="dialog" class="screen"><div class="playerHead">${esc(title)}<button id="return">返回选关</button></div><div id="media"></div><div class="playerFoot"><span id="status">${c.demo?'交互演示 · 非正式视频':'请按顺序看完本关'}</span><span class="meter"><i id="watched"></i></span><span id="percent"></span></div></section></div>`;
 const close=()=>{hide();render(true)};$('#return').onclick=close;let ended=false;
 function update(p){p=clamp(Math.floor(p),0,99);$('#percent').textContent=p+'%';$('#watched').style.width=p+'%';if(n===c.next&&p>c.pct[n]){c.pct[n]=p;save(c)}}
 function finish(){if(ended||n>c.next)return;ended=true;c.pct[n]=100;save(c);offset=Math.min(Math.floor(c.next/c.per),Math.ceil(c.count/c.per)-1);hide();render();const actions=[['选关',hide],['再看一次',()=>play(n)]];if(n+1<c.count)actions.push(['下一关',()=>play(n+1),'pill warm']);dialog(c.demo?'演示完成':'本关完成！',n+1===c.count?'这一组已经全部完成，可以随时回看。':`第 ${n+2} 关已解锁。${c.demo?'演示记录不计入正式课程。':''}`,actions);window.PARKIP?.levelPass(n+1===c.count)}
 if(c.demo){const content=demoText(c,n);const k=cardKey(c,n);$('#media').innerHTML=`<div class="sample" style="background-image:url('${art(c.s.bg)}')"><small>示范体验</small><article><img src="${k?art(k):'guide.svg'}" alt=""><div><strong>${esc(c.name(n))}</strong><p></p></div></article><button class="pill warm">暂停</button></div>`;
 let elapsed=n===c.next?c.pct[n]*90:0,last=performance.now(),run=true,part=-1;const control=$('.sample button');control.onclick=()=>{run=!run;control.textContent=run?'暂停':'继续'};const step=()=>{const now=performance.now();if(run&&!document.hidden)elapsed+=Math.min(300,now-last);last=now;const j=Math.min(2,Math.floor(elapsed/3000));if(part!==j){part=j;$('.sample p').textContent=content[j];say(content[j])}update(elapsed/90);if(elapsed>=9000)finish()};const interval=setInterval(step,100);clean=()=>clearInterval(interval);step();return}
 if(external){return playExternal(c,n,title,close,finish,update)}
 const sample=!String(c.conf.urls?.[n]||c.conf.pattern?.split('{n}').join(String(n+1))||'').trim()&&!c.demo;
 if(sample)$('#status').textContent='示例视频 · 可在 courses.js 替换为正式片源';
 const v=document.createElement('video');v.playsInline=true;v.controls=true;v.setAttribute('controlslist','nodownload noplaybackrate');v.disablePictureInPicture=true;$('#media').append(v);let frontier=0,free=n<c.next,last=performance.now(),started=false;
 const valid=()=>Number.isFinite(v.duration)&&v.duration>0;
 function start(){if(started||!v.isConnected)return;started=true;last=performance.now();v.play().catch(()=>{if(v.isConnected)$('#status').textContent='请点击视频播放按钮'})}
 v.onloadedmetadata=()=>{if(!valid()){tip('请使用有明确时长的视频文件');return}frontier=free?0:c.pct[n]*v.duration/100;update(frontier/v.duration*100);if(frontier>.05)v.currentTime=frontier;else start()};
 v.onseeked=()=>{last=performance.now();if(!free&&v.currentTime>frontier+.12){v.currentTime=frontier;tip('首次观看不能快进，可以往回看');return}start()};v.onplay=()=>{last=performance.now()};
 v.ontimeupdate=()=>{if(!valid()||v.seeking)return;const now=performance.now(),elapsed=(now-last)/1000;if(!free&&v.currentTime-frontier>Math.max(.35,elapsed*1.35)){v.currentTime=frontier;tip('首次观看不能快进，可以往回看');return}last=now;frontier=Math.max(frontier,v.currentTime);update(100*(free?v.currentTime:frontier)/v.duration)};
 v.onratechange=()=>{if(!free&&v.playbackRate>1)v.playbackRate=1};v.onended=()=>{if(valid()&&!v.seeking&&(free||v.currentTime>=v.duration-.25))finish();else tip('请完整看完这一关')};
 v.onerror=()=>{dialog('视频暂时无法播放','请检查链接、网络和视频格式，本关不会被标记为通过。',[['返回选关',close],['重试',()=>play(n),'pill warm']])};
 clean=()=>{v.onerror=v.onended=v.ontimeupdate=v.onseeking=v.onseeked=v.onloadedmetadata=v.onratechange=null;v.pause();v.removeAttribute('src');v.load()};v.src=url;
}
// 橙瓣影视外播：把 Excel 分集表里的 mediaId + episodeId 交给 tv.fun.orgban 的详情页/播放器。
// 外部应用无法回传播放进度，因此以「已打开视频」为门槛、由用户确认看完后才解锁下一关。
function playExternal(c,n,title,close,finish,update){
 const ep=c.conf.episodes?.[n],pkg=cfg.playerPkg||'tv.fun.orgban';
 if(!ep){dialog('这节课还没准备好','缺少本关分集信息，学习进度保持不变。',[['返回选关',close]]);return}
 const [episodeId,epName]=ep,mediaId=c.conf.mediaId;
 const bridge=window.QiquVideo&&typeof window.QiquVideo.play==='function';
 const intent=`intent://detail#Intent;action=com.bestv.ott.detail;package=${pkg};S.media_id=${mediaId};S.episode_id=${episodeId};S.position=0;end`;
 $('#status').textContent='正在用外部链接打开橙瓣影视…';
 $('#media').innerHTML=`<div class="external"><div class="extTitle">${esc(epName||title)}</div><p class="extHint">本集由外部播放器「橙瓣影视」播放，打开后请完整观看，返回本页再确认完成。</p><a class="pill warm" id="launch" href="${esc(intent)}">点击外部链接播放</a></div>`;
 update(n===c.next?c.pct[n]:0);
 let launched=false;
 const launchExternal=()=>{
  if(bridge){try{window.QiquVideo.play(String(mediaId),String(episodeId),String(epName||title))}catch{tip('无法唤起播放器，请点下方按钮重试')}}
  launched=true;$('#status').textContent='已用外部链接打开视频 · 看完后返回本页确认';
 };
 $('#launch').onclick=e=>{
  if(bridge){e.preventDefault();launchExternal()}else{launched=true;$('#status').textContent='已用外部链接打开视频 · 看完后返回本页确认';tip('看完后点「本关已看完」即可解锁下一关')}
 };
 // 选中关卡立即通过外部链接唤起播放器；弹窗保留重试链接与确认按钮
 setTimeout(()=>{if(document.getElementById('launch')){try{window.QiquVideo&&window.QiquVideo.play?launchExternal():document.getElementById('launch').click()}catch{document.getElementById('launch').click()}}},120);
 const row=$('.playerFoot');const done=btn('本关已看完',()=>{
  if(!launched){tip('请先点「打开橙瓣影视播放」观看本集');return}
  finish();
 },'pill warm');done.id='doneBtn';row.append(done);
}
function demoText(c,n){if(id===10&&n<6)return [['张大嘴巴，发出 a。','像医生检查喉咙时那样，啊——','试试读一遍：ā、á、ǎ、à。'],['嘴巴拢圆，发出 o。','保持嘴唇圆圆的。','试试读一遍：ō、ó、ǒ、ò。'],['嘴巴扁扁，发出 e。','想一想白鹅的鹅。','试试读一遍：ē、é、ě、è。'],['牙齿对齐，发出 i。','想想衣服的衣。','试试读一遍：ī、í、ǐ、ì。'],['嘴巴突出，发出 u。','想想乌鸦的乌。','试试读一遍：ū、ú、ǔ、ù。'],['先发 i，再把嘴唇拢圆。','保持舌头不动，发出 ü。','试试读一遍：ǖ、ǘ、ǚ、ǜ。']][n];if(id===16&&n===0)return ['小虎鲸游过来了。它是鱼吗？','虎鲸是哺乳动物，用肺呼吸。','它要浮到水面上，才能换气。'];if(id===5)return [`今天认识字母 ${c.name(n)}。`,'用手指在空中写一写。',`再读一遍：${c.name(n)}。`];return ['看一看，画面里有什么？','选一个你最喜欢的细节。','用自己的话，说说你发现了什么。']}
addEventListener('keydown',e=>{if(e.key==='Escape'){back();return}if(overlay.childElementCount)return;if(e.key==='ArrowRight')$('.turn[aria-label="下一页"]')?.click();if(e.key==='ArrowLeft')$('.turn[aria-label="上一页"]')?.click()});render(true);
