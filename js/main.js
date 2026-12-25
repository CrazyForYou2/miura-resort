(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

/* 인트로: 스크롤한 만큼 영상이 앞뒤로 움직이고, 마지막 장면이 첫 화면으로 녹아듦 */
(function intro(){
  const op=$('#opening'), film=$('#film'), bar=$('.bar');
  if(still){film.remove();return}
  document.documentElement.classList.add('has-intro');
  const cv=$('#filmCanvas'), cx=cv.getContext('2d'), N=153, tall=innerWidth/innerHeight<=.8, small=innerWidth<=860;
  if(tall)cv.width=960;   /* 세로 화면은 가운데만 잘라 둔 가벼운 장면을 씀 */
  const frames=new Array(N);let cur=0,shown=-1,raf=0,last=0;
  /* 듬성듬성 먼저 받고 사이를 채워, 다 받기 전에도 스크롤이 이어짐. 모바일은 절반만 받음 */
  const queue=[],seen=new Set();
  for(const step of small?[16,8,4,2]:[16,8,4,2,1])for(let i=0;i<N;i+=step)if(!seen.has(i)){seen.add(i);queue.push(i)}
  if(!seen.has(N-1))queue.splice(1,0,N-1);
  const next=()=>{const i=queue.shift();if(i===undefined)return;const im=new Image();
    im.onload=()=>{frames[i]=im;if(Math.abs(i-lastI)<17)wake();next()};im.onerror=next;
    im.src=`images/${tall?'intro-m':'intro'}/${String(i+1).padStart(3,'0')}.webp?v=3`};
  /* 지금 위치 앞뒤 몇 장만 미리 풀어 두고(진행 방향 우선) 나머지는 바로 비움 */
  const ready=new Map();let busy=0,lastI=0,dir=1;
  const ahead=i=>{
    if(i!==lastI){dir=i>lastI?1:-1;lastI=i}
    for(const [k,b] of ready)if(Math.abs(k-i)>16){b.close();ready.delete(k)}
    for(let d=0;d<=12&&busy<4;d++)for(const k of d>4?[i+d*dir]:[i+d*dir,i-d*dir]){
      const im=frames[k];if(!im||ready.has(k)||im.busy||busy>=4)continue;
      im.busy=true;busy++;
      im.decode().then(()=>createImageBitmap(im)).then(b=>{if(Math.abs(k-lastI)>16)b.close();else ready.set(k,b)}).catch(()=>{frames[k]=undefined}).finally(()=>{im.busy=false;busy--;wake()});
    }
  };
  const nearest=i=>{let best=-1,d=17;for(const k of ready.keys())if(Math.abs(k-i)<d){d=Math.abs(k-i);best=k}return best};
  /* 세로 화면에서 잘리지 않게 볼 곳을 따라감: 두 사람, 창, 해, 빌라 */
  const focus=tall?[[0,75],[.19,71],[.31,42],[.47,50],[1,50]]:small?[[0,58],[.19,56],[.31,47],[.47,50],[1,50]]:[[0,50],[1,50]];
  const at=p=>{const k=focus.findIndex(f=>f[0]>=p);if(k<1)return focus[0][1];const [a,x]=focus[k-1],[b,y]=focus[k];return x+(y-x)*(p-a)/(b-a)};
  const range=()=>op.offsetHeight-innerHeight;
  const target=()=>scrollY/range();   /* 0~.78 영상, .7~.86 빌라로 다가가기, .84~.94 전환, 이후 첫 화면 */
  /* 소리: 음악(처음, 도착)은 그 장면에 닿을 때 한 번만 울리고, 그 사이는 음이 없는 바람 소리만 길게 겹쳐 이어 줌 */
  const sound=(()=>{
    const btn=$('.film-sound'), label=$('span',btn), KEY='miura-sound';
    let ac,buf,gain,notes,on=false,pos=0,fade=1,timer=0,when=0,loading;
    const LEN=1.2, HOP=.3, win=new Float32Array(64).map((_,i)=>.5*Math.sin(Math.PI*i/63)**2);
    const CALM=[3.55,5.35], RUSH=[5.7,7.5];   /* 음이 없는 구간(초): 잔잔한 기내, 구름을 지나는 바람 */
    const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
    const armed={open:true,land:true};
    const once=(key,from,len,inn,out)=>{
      armed[key]=false;const s=ac.createBufferSource(), g=ac.createGain(), t=ac.currentTime+.03;s.buffer=buf;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+inn);g.gain.setValueAtTime(1,t+len-out);g.gain.linearRampToValueAtTime(0,t+len);
      s.connect(g).connect(notes);s.start(t,from,len);
    };
    const load=()=>loading||(loading=new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/intro-sound.js?v=16';s.onload=ok;s.onerror=no;document.head.append(s)})
      .then(()=>ac.decodeAudioData(Uint8Array.from(atob(window.INTRO_SOUND),c=>c.charCodeAt(0)).buffer)).then(b=>{buf=b}));
    const grain=([from,to],vol)=>{
      const s=ac.createBufferSource(), g=ac.createGain(), v=ac.createGain();s.buffer=buf;v.gain.value=vol;
      g.gain.value=0;g.gain.setValueCurveAtTime(win,when,LEN);s.connect(g).connect(v).connect(gain);
      s.start(when,from+Math.random()*(to-from-LEN),LEN);
    };
    const grains=()=>{
      if(!buf||!on)return;
      if(pos>.5)armed.open=true;if(pos<.6)armed.land=true;
      if(armed.open&&pos<.08)once('open',0,2.6,.05,1.3);
      if(armed.land&&pos>.88)once('land',8.5,1.5,.05,.8);
      if(fade<=0)return;
      if(when<ac.currentTime)when=ac.currentTime+.02;
      while(when<ac.currentTime+.5){
        const rush=Math.min(1,.55*bump(pos,.44,.11)+bump(pos,.9,.12));
        grain(CALM,1.5*(1-.5*rush));if(rush>.03)grain(RUSH,rush);
        when+=HOP;
      }
    };
    const level=()=>{if(!gain)return;const a=on&&!document.hidden;gain.gain.setTargetAtTime(a?fade:0,ac.currentTime,.12);notes.gain.setTargetAtTime(a?1:0,ac.currentTime,.08)};
    const show=()=>{btn.setAttribute('aria-pressed',on);label.textContent=on?'소리 끄기':'소리 켜기'};
    const set=async v=>{
      on=v;show();
      if(v){
        if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);notes=ac.createGain();notes.gain.value=0;notes.connect(ac.destination)}
        try{await ac.resume();await load()}catch(e){on=false;show();return}
        if(on&&!timer)timer=setInterval(grains,80);
      }else{clearInterval(timer);timer=0}
      level();
    };
    const save=v=>{try{localStorage.setItem(KEY,v?'on':'off')}catch(e){}};
    let pref;try{pref=localStorage.getItem(KEY)}catch(e){}
    btn.onclick=()=>{save(!on);first();set(!on)};
    /* 브라우저는 누르기 전에는 소리를 막으므로, 인트로에서 처음 누르거나 키를 칠 때 자동으로 켬 */
    const start=e=>{if(e.target.closest&&e.target.closest('.film-ctl'))return;if(e.type==='keydown'&&/^(Tab|Escape|Shift|Control|Alt|Meta)$/.test(e.key))return;if(film.classList.contains('off'))return;first();set(true)};
    const first=()=>{removeEventListener('click',start);removeEventListener('keydown',start)};
    if(pref!=='off'){addEventListener('click',start);addEventListener('keydown',start)}
    document.addEventListener('visibilitychange',level);
    return {at(p,out){pos=p;const f=1-out;if(f!==fade){fade=f;level()}}};
  })();
  const loop=t=>{
    raf=0;const dt=Math.min(64,t-last||16);last=t;
    const to=clamp(target());cur+=(to-cur)*(1-Math.exp(-dt/110));if(Math.abs(to-cur)<.0004)cur=to;
    const p=clamp(cur/.78), mv=clamp((cur-.68)/.26), out=clamp((cur-.8)/.13), dn=clamp((cur-.78)/.22), want=Math.round(p*(N-1));
    ahead(want);const i=nearest(want);
    if(i>=0&&i!==shown){cx.drawImage(ready.get(i),0,0,cv.width,1080);shown=i;cv.classList.add('on')}
    film.style.setProperty('--fx',at(p).toFixed(1)+'%');
    film.style.setProperty('--out',(out*out*(3-2*out)).toFixed(3));
    film.style.setProperty('--mv',(mv*mv*(3-2*mv)).toFixed(3));
    op.style.setProperty('--dn',(1-(1-dn)**3).toFixed(4));
    film.style.setProperty('--ui',clamp(1-cur/.07).toFixed(2));
    film.classList.toggle('off',out>=1);film.classList.toggle('moved',cur>=.07);
    op.classList.toggle('near',cur>.66);
    op.classList.toggle('landed',out>.55);bar.classList.toggle('away',cur<.8);
    sound.at(p,out);
    if(cur!==to)wake();
  };
  const wake=()=>{if(!raf)raf=requestAnimationFrame(loop)};
  const land=()=>scrollTo({top:range()});
  for(let k=0;k<6;k++)next();
  addEventListener('scroll',wake,{passive:true});addEventListener('resize',wake);
  $('.film-cue').onclick=()=>scrollBy({top:innerHeight*.9,behavior:'smooth'});
  $('.film-skip').onclick=()=>{cur=.78;land()};
  $$('a[href="#top"]').forEach(a=>a.onclick=e=>{e.preventDefault();land()});
  cur=clamp(target());bar.classList.toggle('away',cur<.8);wake();
})();

/* 히어로: 사진 속 물만 골라 일렁이게 하는 셰이더 */
(function water(){
  const cv=$('#water'), box=$('#heroMedia');
  if(still||!window.HERO_SRC)return;
  const gl=cv.getContext('webgl2',{antialias:false,alpha:false}); if(!gl)return;
  const vs=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`;
  const fs=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D t;uniform vec2 scale,off;uniform float time;uniform vec4 drops[8];
float wet(vec2 u,float l){vec3 c=textureLod(t,u,l).rgb;return smoothstep(.10,.24,c.g-c.r)*smoothstep(-.03,.03,c.g-c.b);}
void main(){
  vec2 u=vec2(v.x,1.-v.y)*scale+off, q=u*vec2(1.7778,1.);
  float m=wet(u,3.)*wet(u,1.);
  vec2 d=vec2(sin(q.y*46.+time*1.3+sin(q.x*17.+time*.6)*1.7),cos(q.x*39.-time*1.1+sin(q.y*21.-time*.5)*1.9))*.0021;
  d+=vec2(sin((q.x+q.y)*83.+time*2.),cos((q.x-q.y)*71.-time*1.7))*.0009;
  float glow=0.;
  for(int i=0;i<8;i++){float a=time-drops[i].z;if(drops[i].z<0.||a>3.)continue;
    vec2 r=q-drops[i].xy;float L=length(r)+1e-4,w=L-a*.11;
    float k=sin(w*150.)*exp(-w*w*900.)*exp(-a*1.5);d+=r/L*k*.007;glow+=k*.09;}
  vec2 s=u+d*m; m*=wet(s,1.);
  vec3 c=texture(t,u+d*m).rgb;
  float ca=sin(q.x*31.+time*.7+sin(q.y*27.-time*.5)*2.2)*sin(q.y*34.-time*.6+sin(q.x*23.+time*.4)*2.);
  c+=m*(pow(max(ca,0.),5.)*.09+glow);
  o=vec4(c,1);}`;
  const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
  gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(pr,n), uS=U('scale'),uO=U('off'),uT=U('time'),uD=U('drops');
  const drops=new Float32Array(32).fill(-1);let di=0,last=0,S=[1,1],O=[0,0],on=true,raf=0;
  const now=()=>performance.now()/1000;
  const im=new Image();
  im.onload=()=>{
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
    const fit=()=>{const w=box.clientWidth,h=box.clientHeight,r=Math.min(devicePixelRatio||1,1.5);
      cv.width=w*r;cv.height=h*r;gl.viewport(0,0,cv.width,cv.height);
      const ia=im.width/im.height,ba=w/h;S=ba>ia?[1,ia/ba]:[ba/ia,1];
      const pos=getComputedStyle(cv).objectPosition.split(' ').map(x=>parseFloat(x)/100);O=[(1-S[0])*pos[0],(1-S[1])*pos[1]]};
    new ResizeObserver(fit).observe(box);fit();
    const draw=()=>{raf=0;gl.uniform2fv(uS,S);gl.uniform2fv(uO,O);gl.uniform1f(uT,now());gl.uniform4fv(uD,drops);gl.drawArrays(gl.TRIANGLES,0,3);if(on)raf=requestAnimationFrame(draw)};
    draw();cv.classList.add('on');
    new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on&&!raf)draw()}).observe(cv);
    $('.hero').addEventListener('pointermove',e=>{const t=now();if(t-last<.16)return;last=t;
      const b=box.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*S[0]+O[0])*1.7778,y=(e.clientY-b.top)/b.height*S[1]+O[1];
      drops.set([x,y,t,0],di*4);di=(di+1)%8});
  };
  im.src=window.HERO_SRC;
})();

/* 선언문: 단어가 읽는 속도로 진해짐 */
const fill=$('#fill');
fill.innerHTML=fill.textContent.trim().split(/\s+/).map(w=>`<span>${w}</span>`).join(' ');
const words=$$('span',fill), walk=$('#walk'), path=$('#deck'), rev=$('.reveal-path'), stops=$$('.stops li');
const len=path.getTotalLength();rev.style.strokeDasharray=len;
/* 데크 끝의 화면 높이로 길이를 찾는 표 */
const ys=Array.from({length:241},(_,i)=>path.getPointAtLength(len*i/240).y);
const lenAt=y=>{const i=ys.findIndex(v=>v>=y);if(i<0)return len;if(i<1)return 0;return len*(i-1+(y-ys[i-1])/(ys[i]-ys[i-1]))/240};
const island=$('#island'), shots=$$('.island-bg img'), stopY=stops.map(s=>parseFloat(s.style.getPropertyValue('--y'))/100);
const ease=x=>x*x*(3-2*x);
const day=$('#day'), scenes=$$('.scene'), rail=$('.rail');
function onScroll(){
  const vh=innerHeight;
  const f=fill.getBoundingClientRect(), wr=walk.getBoundingClientRect(), desk=innerWidth>860;
  const p=still?1:desk?clamp((vh*.95-wr.top)/(vh*.62)):clamp((vh*.85-f.top)/(vh*.6));
  words.forEach((w,i)=>w.style.setProperty('--o',(.28+.72*clamp(p*(words.length+4)-i,0,4)/4).toFixed(2)));
  /* 데크 끝은 화면 72% 높이를 따라가고, 장소가 화면에 올라온 만큼 배경 사진이 진해짐 */
  const tip=vh*.72-wr.top;
  rev.style.strokeDashoffset=still?0:len-lenAt(tip/wr.height*2750);
  const span=Math.min(vh*.43,wr.height*.2*.72);
  let first=0;
  stopY.forEach((y,i)=>{
    const at=wr.top+wr.height*y, o=ease(clamp((vh*.85-at)/span));
    if(!i)first=o;
    shots[i].style.setProperty('--o',o.toFixed(3));
    stops[i].classList.toggle('in',still||tip>=wr.height*y-20);
  });
  island.style.setProperty('--t',ease(clamp((first-.2)/.5)).toFixed(3));
  const r=day.getBoundingClientRect(), q=clamp(-r.top/(r.height-vh));
  rail.style.setProperty('--p',q);
  const n=Math.min(3,Math.floor(q*4));scenes.forEach((s,i)=>s.classList.toggle('on',i===n));
}
let tick=0;const req=()=>{if(!tick)tick=requestAnimationFrame(()=>{tick=0;onScroll()})};
addEventListener('scroll',req,{passive:true});addEventListener('resize',req);onScroll();

/* 빌라 선택 */
const V=[
 {n:'라군 빌라',d:'침대 위 지붕이 버튼 하나로 열립니다. 아침에는 풀에서 계단 몇 칸만 내려가면 바로 바다입니다.',s:'411㎡',p:'성인 2, 아동 2',c:'14채'},
 {n:'비치 빌라',d:'문을 열면 바로 모래입니다. 높은 목조 천장 아래 바람이 지나가, 에어컨을 끄고 자는 분이 많습니다.',s:'368㎡',p:'성인 2, 아동 1',c:'8채'},
 {n:'숲 레지던스',d:'야자수 숲 한가운데 지은 두 층짜리 집. 넓은 테라스와 큰 풀이 있어 두 가족이 함께 쓰기 좋습니다.',s:'1,120㎡',p:'성인 6, 아동 4',c:'2채'}];
const tabs=$$('.panels button');
const pick=i=>{const v=V[i];tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});
  $('#villaInfo').setAttribute('aria-labelledby','t'+i);$('#vDesc').textContent=v.d;$('#vSize').textContent=v.s;$('#vPax').textContent=v.p;$('#vCount').textContent=v.c;$('#vCta').dataset.villa=v.n};
tabs.forEach((t,i)=>{t.onclick=()=>pick(i);t.onkeydown=e=>{const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(k){e.preventDefault();const n=(i+k+3)%3;pick(n);tabs[n].focus()}}});
/* 마우스를 올리면 펼침. 스쳐 지나갈 때는 움직이지 않게 잠깐 기다림 */
let hoverT=0;
tabs.forEach((t,i)=>{
  t.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;clearTimeout(hoverT);hoverT=setTimeout(()=>{if(t.getAttribute('aria-selected')!=='true')pick(i)},70)});
  t.addEventListener('pointerleave',()=>clearTimeout(hoverT));
});
$('#vCta').addEventListener('click',e=>{const r=$(`input[name=villa][value="${e.currentTarget.dataset.villa}"]`);if(r)r.checked=true});

})();
