(() => {
const SELF=document.currentScript.src;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* 모바일 메뉴 */
const burger=$('.burger'), menu=$('#menu');
const setMenu=o=>{menu.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기');document.body.style.overflow=o?'hidden':'';};
burger.onclick=()=>setMenu(!menu.classList.contains('open'));
menu.onclick=e=>{if(e.target.closest('a'))setMenu(false)};
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
matchMedia('(min-width:861px)').addEventListener('change',()=>setMenu(false));

/* 방문자 수: 밖에서 들어오거나 새로고침할 때마다 1씩 더함(재방문 포함). 홈페이지 안에서 페이지를 옮길 때는 더하지 않음 */
const cnt=$('.cnt');
if(cnt){
  let inside=false;try{inside=new URL(document.referrer).host===location.host}catch{}
  const nav=performance.getEntriesByType('navigation')[0], type=nav?nav.type:'navigate';
  const hit=type==='reload'||(type==='navigate'&&!inside);
  /* 외부 카운터 Abacus. 내 컴퓨터에서 미리 볼 때는 더하지 않음 */
  const API='https://abacus.jasoncameron.dev/', NS='miura-resort-portfolio-5e81c4', local=/^(localhost|127\.|$)/.test(location.hostname);
  const day=new Date(Date.now()+324e5).toISOString().slice(0,10);
  const ask=async(k,c)=>{const r=await fetch(API+(hit&&!local?'hit/':'get/')+NS+'/'+k,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
    if(!r.ok&&r.status!==404)throw r.status;const v=r.ok?(await r.json()).value:0;if(!Number.isSafeInteger(v))throw 0;$(`[data-c=${c}]`,cnt).textContent=v.toLocaleString('ko-KR')};
  Promise.allSettled([ask('day-'+day,'today'),ask('total','total')]).then(o=>{if(o.some(x=>x.status==='rejected'))cnt.hidden=true});
}

/* 문의 폼: 메인과 문의 페이지가 같은 코드를 씀 */
if($('#form')){
const form=$('#form'), status=$('#status'), dIn=$('#in'), dOut=$('#out');
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
dIn.min=iso(new Date());dIn.onchange=()=>{dOut.min=dIn.value||dIn.min};dOut.min=dIn.min;
const err=(el,m)=>{$('#e-'+el.id).textContent=m;el.setAttribute('aria-invalid',!!m);return !m};
form.onsubmit=e=>{e.preventDefault();status.textContent='';
  const c=form.contact.value.trim(), okC=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)||c.replace(/\D/g,'').length>=9;
  const ok=[err(dOut,dIn.value&&dOut.value&&dOut.value<=dIn.value?'출발일을 도착일 이후로 골라 주세요.':''),
    err($('#name'),$('#name').value.trim()?'':'성함을 적어 주세요.'),
    err($('#contact'),okC?'':'답변받으실 전화번호나 이메일을 확인해 주세요.'),
    err($('#agree'),$('#agree').checked?'':'동의해 주셔야 답변을 드릴 수 있습니다.')];
  if(ok.includes(false)){$('[aria-invalid=true]',form).focus();return}
  form.reset();dOut.min=dIn.min;status.textContent='체험용 화면이라 문의는 저장되거나 전송되지 않았습니다. 실제 홈페이지에서는 여기서 접수됩니다.'};
const want=new URLSearchParams(location.search).get('villa'), r=want&&$$('input[name=villa]').find(x=>x.value===want);if(r)r.checked=true;
}
})();
