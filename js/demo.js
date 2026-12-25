/* 갤러리·소식의 분류와 검색, 로그인·가입 체험. 어떤 입력값도 저장하거나 보내지 않음 */
(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
/* 분류·검색 */
const items=$$('[data-t]').filter(x=>x.matches('li,tr'));
if(items.length){
  const q=new URLSearchParams(location.search), sca=q.get('sca')||'', stx=(q.get('stx')||'').trim(), sfl=q.get('sfl')||'wr_subject', k=stx.toLowerCase();
  let n=0;
  for(const x of items){
    const t=(sfl.includes('wr_subject')?x.dataset.t:'')+' '+(sfl.includes('wr_content')?x.dataset.c:'');
    x.hidden=!((!sca||x.dataset.s===sca)&&(!k||t.toLowerCase().includes(k)));n+=!x.hidden}
  $('#bo_list_total span').textContent=(stx?`'${stx}' 검색 `:'총 ')+n+'건';
  if(!n){const p=document.createElement('p');p.className='demo-empty';p.textContent='찾는 글이 없습니다.';(items[0].closest('table')||items[0].parentNode).after(p)}
  for(const a of $$('#bo_cate_ul a')){const on=(new URL(a.href).searchParams.get('sca')||'')===sca;a.id=on?'bo_cate_on':'';if(on)a.setAttribute('aria-current','true')}
  const w=$('.bo_sch_wrap'), show=o=>{w.style.display=o?'block':'none';if(o)$('#stx').focus()};
  $('.btn_bo_sch').onclick=()=>show(true);$('.bo_sch_bg').onclick=$('.bo_sch_cls').onclick=()=>show(false);
  addEventListener('keydown',e=>{if(e.key==='Escape')show(false)});
  $('#stx').value=stx;if(stx)$('#sfl').value=sfl;
}
/* 설명 풍선 */
document.addEventListener('click',e=>{const b=e.target.closest('.tooltip_icon');$$('.tooltip').forEach(t=>{const own=b&&t.previousElementSibling===b;t.style.display=own&&t.style.display!=='inline-block'?'inline-block':'none'})});
/* 로그인·가입 */
const f=$('[data-demo]');if(!f)return;
const msg=$('.demo-msg',f), say=(t,el)=>{msg.textContent=t;if(el)el.focus();return false};
if(f.dataset.demo==='agree'){const all=$('#chk_all'),two=[$('#agree11'),$('#agree21')];all.onchange=()=>two.forEach(x=>x.checked=all.checked);two.forEach(x=>x.onchange=()=>all.checked=two.every(y=>y.checked))}
f.onsubmit=e=>{e.preventDefault();
  if(f.dataset.demo==='login'){f.reset();say('체험용 화면이라 실제로 로그인되지는 않습니다.')}
  else if(f.dataset.demo==='agree'){const x=$$('#agree11,#agree21').find(x=>!x.checked);x?say('두 가지 약관에 모두 동의하셔야 가입할 수 있습니다.',x):location.href='register-form.html'}
  else{const id=$('#reg_mb_id'),p=$('#reg_mb_password'),p2=$('#reg_mb_password_re'),m=$('#reg_mb_email');
    if(!/^\w{3,20}$/.test(id.value))return say('아이디는 영문자, 숫자, _ 로 3자 이상 적어 주세요.',id);
    if(p.value.length<3)return say('비밀번호를 3자 이상 적어 주세요.',p);
    if(p.value!==p2.value)return say('비밀번호가 서로 다릅니다.',p2);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim()))return say('이메일 주소를 확인해 주세요.',m);
    f.reset();const d=document.createElement('div');d.className='demo-done';d.tabIndex=-1;
    d.innerHTML='<h2>가입 화면을 끝까지 체험하셨습니다</h2><p>체험용이라 회원 정보는 저장하지 않았습니다. 실제 홈페이지에서는 여기서 가입이 완료됩니다.</p><a class="btn_submit" href="index.html">홈으로</a>';
    f.replaceWith(d);d.focus();scrollTo(0,0)}
};
})();
