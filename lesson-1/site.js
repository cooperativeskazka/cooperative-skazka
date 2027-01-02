(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const pages = all('.page');
  const byId = id => pages.find(p => p.id === id);
  const key = 'ks.sobesednik.1.v1';
  const storageError = () => {
    const msg = $('.error');
    msg.hidden = false;
    msg.textContent = 'В этом браузере не получилось сохранить шаги. Пока вкладка открыта, можно продолжать.';
  };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { storageError(); }
  const start = byId(location.hash.slice(1)) || byId(saved?.page) || pages[0];
  const name = $('#name'), progress = $('progress'), menu = $('#contents');
  const state = {
    page: start.id, name: typeof saved?.name === 'string' ? saved.name.slice(0,50) : '',
    checks: Array.from({ length: 7 }, (_,i) => saved?.checks?.[i] === true),
    introduced: typeof saved?.introduced === 'string' ? saved.introduced : '',
    still: saved?.still === true
  };
  let now = start;
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { storageError(); }
  }
  function paint() {
    const count = state.checks.filter(Boolean).length;
    progress.value = count;
    progress.setAttribute('aria-valuetext', 'Выполнено ' + count + ' из 7 задач');
    $('.progress-count').textContent = count+' / 7';
    $('#route').setAttribute('aria-label', 'Маршрут. Выполнено '+count+' из 7 задач');
    for (const el of all('[data-check]')) el.checked = state.checks[el.dataset.check];
    for (const el of all('.who')) el.textContent = state.name.trim() || 'Имя собеседника';
    let result = $('#result');
    result.replaceChildren();
    const complete = count === state.checks.length;
    const heading = $('#finish h2');
    heading.textContent = complete ? 'Урок 1 завершён' : 'Итоги урока';
    if (now.id === 'finish') document.title = heading.textContent + ' · Собери собеседника';
    $('#outcome').textContent = complete
      ? 'У твоего собеседника есть имя и личное пространство. В «Архиве» две расшифровки — знакомство и первое погружение. «Голова» пока пуста. А у тебя есть опыт разговора, в котором каждый ответ открывает новый вопрос.'
      : 'Сверь свой результат с тем, что получилось на Диске и в разговоре.';
    if(complete) result.textContent = 'Урок 1 завершён. Все семь действий отмечены.';
    else if(state.checks.slice(0,5).includes(false)){
      const a = document.createElement('a'); a.href='#ready'; a.textContent='Проверить пространство';
      result.append('В первом шаге остались открытые пункты. ',a);
    } else result.textContent = 'Отметь, что удалось сделать в разговоре и в архиве.';
    const index = pages.indexOf(now);
    const step = index ? (index >= 9 ? 3 : index >= 7 ? 2 : index === 6 ? 1 : 0)
      : state.checks.slice(0,5).includes(false) ? 0 : state.checks[5] ? 3 : 1;
    all('.route a').forEach((a,i)=>a.classList.toggle('active',i===step));
  }
  const local = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function dates(){
    const today = local(new Date());
    const date = $('#introduced');
    if (document.activeElement !== date) {
      date.value=state.introduced;
      if (!date.value) date.value=today;
    }
    for(const el of all('[data-date]')){
      el.textContent = (el.dataset.date === 'intro' ? date.value || today : today).split('-').reverse().join('-');
    }
  }
  $('#introduced').addEventListener('change', e=>{state.introduced = e.target.value;dates();persist();});
  addEventListener('pageshow',dates);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) dates()});
  setInterval(dates,60000);
  name.value=state.name;
  name.addEventListener('input',()=>{
    state.name=name.value;
    state.checks[0]=!!state.name.trim();
    paint();persist();
  });
  for(const b of all('[data-name]')) b.addEventListener('click',()=>{
    name.value=b.textContent;name.dispatchEvent(new Event('input'));name.focus();
  });
  for(const el of all('[data-check]')) el.addEventListener('change',()=>{
    state.checks[Number(el.dataset.check)] = el.checked;
    paint();persist();
  });
  $('#route').addEventListener('click',()=>{ menu.showModal();menu.scrollTop=0; });
  $('#close').addEventListener('click',()=>menu.close());
  menu.addEventListener('click',e=>{if(e.target===menu && e.clientX<menu.getBoundingClientRect().left)menu.close();});
  const prefers = matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>prefers.matches || state.still;
  const motion=$('#motion');
  const stop=()=> {
    motion.checked=still();motion.disabled=prefers.matches;
    document.body.classList.toggle('still',still());
    if(still()) {
      for(const a of document.getAnimations?.()||[]) a.cancel();
      for(const v of ['--turn','--roll','--wave']) $('.stage').style.removeProperty(v);
    }
  };
  motion.addEventListener('change',()=>{state.still=motion.checked;stop();persist();});
  prefers.addEventListener?.('change',stop);
  let pending=false;
  function wind(){
    if(now!==pages[0] || still() || pending) return;
    pending=true;
    requestAnimationFrame(()=>{
      pending=false;if(still()) return;
      const n=Math.min(scrollY,980);
      const style=$('.stage').style;
      style.setProperty('--turn',n*.17+'deg');
      style.setProperty('--roll',n*.28+'deg');
      style.setProperty('--wave',String(1-Math.sin(n/94)*.08));
    });
  }
  addEventListener('scroll',wind,{passive:true});
  function animate(el,frames,duration=400){
    if(!still() && el?.animate) return el.animate(frames,{duration,easing:'cubic-bezier(.2,.78,.16,1)'});
  }
  function dial(){
    const i=all('[data-turn]').findIndex(el=>el.open);
    all('[data-stop]').forEach((n,j)=>n.setAttribute('aria-pressed',String(j===i)));
    all('.node').forEach((n,j)=>n.classList.toggle('live',j===i));
  }
  for(const el of all('[data-turn]'))el.addEventListener('toggle',()=>{
    if(el.open) for(const other of all('[data-turn]')) if(other!==el) other.open=false;
    dial();
  });
  function enter(dest,first=false){
    const from=now, back=pages.indexOf(from)>pages.indexOf(dest);
    now=dest;
    const isCover=from===pages[0] && dest!==from;
    let ring,box;
    if(!first && isCover && !still()){
      box=$('.watch').getBoundingClientRect();
      if(box.bottom>70 && box.width>0) ring=$('.watch').cloneNode(true);
    }
    for(const p of pages) p.hidden=p!==dest;
    state.page=dest.id;paint();dates();persist();
    for(const a of all('dialog nav a')) {
      if(a.hash==='#'+dest.id) a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    }
    const heading = dest.querySelector('h1,h2');
    document.title = dest===pages[0] ? 'Урок 1. Я здесь. Что происходит? · Кооператив Сказка' : heading.textContent+' · Собери собеседника';
    if(!first) {
      window.scrollTo(0,0);heading.tabIndex=-1;heading.focus({preventScroll:true});
      animate(dest,[{opacity:.42,transform:'perspective(1100px) translate3d(0,'+(back?-15:22)+'px,'+(back?48:-58)+'px)'},{opacity:1,transform:'none'}],isCover?560:335);
      animate($('.seal'),[{transform:'rotate(0)'},{transform:'rotate('+(back?-90:90)+'deg)'}],520);
      if(ring && ring.animate){
        const end=$('.seal').getBoundingClientRect();
        ring.setAttribute('aria-hidden','true');
        Object.assign(ring.style,{position:'fixed',width:box.width+'px',left:box.x+'px',top:box.y+'px',transform:'none',zIndex:7,pointerEvents:'none'});
        document.body.append(ring);
        animate(ring.querySelector('.pointers'),[{transform:'rotate(0)'},{transform:'rotate(215deg)'}],510);
        const x=end.x+end.width/2-box.x-box.width/2, y=end.y+end.height/2-box.y-box.height/2;
        const tween=animate(ring,[{transform:'none'},{transform:'translate('+x+'px,'+y+'px) scale('+(end.width/box.width)+')',opacity:.2}],540);
        tween.onfinish=tween.oncancel=()=>ring.remove();
      }
    }
    if(dest.id==='method') animate($('.curve'),[{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],1200);
    if(dest===pages[0])wind();
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;
    const dest=byId(a.hash.slice(1));if(!dest)return;
    e.preventDefault();
    if(menu.open)menu.close();
    if(dest!==now)history.pushState(null,'',a.hash);
    enter(dest);
  });
  if('scrollRestoration' in history) history.scrollRestoration='manual';
  function restore(){
    const p=byId(location.hash.slice(1))||pages[0];
    if(now!==p && location.hash!=='#content') enter(p);
  }
  addEventListener('popstate',restore);addEventListener('hashchange',restore);
  if(!location.hash || !byId(location.hash.slice(1))){
    try{history.replaceState(null,'','#'+start.id)}catch{}
  }
  stop();dial();enter(start,true);
  // Prepare local Blob URLs so that the two downloads also work in an offline copy.
  if(typeof URL.createObjectURL === 'function'){
    for(const link of all('a.filelink')){
      const source = link.getAttribute('download').startsWith('Промпт') ? $('#prompt') : $('#guide');
      link.href=URL.createObjectURL(new Blob([source.textContent],{type:'text/plain;charset=utf-8'}));
    }
  }
  for (const b of all('[data-stop]')) b.addEventListener('click',()=>{
    const d=all('[data-turn]')[Number(b.dataset.stop)];
    for(const turn of all('[data-turn]')) turn.open = turn===d;
    dial();
    d.scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'});
  });
  const copy=$('#copy'),status=$('#copy-state');
  let reset;
  copy.addEventListener('click',async()=>{
    clearTimeout(reset);status.textContent='';
    const text=$('#prompt').textContent;
    let done=false;
    try{ await navigator.clipboard.writeText(text);done=true; }
    catch {
      const area=document.createElement('textarea');area.value=text;
      area.setAttribute('readonly','');area.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(area);
      area.select();area.setSelectionRange(0,area.value.length);
      try { done=document.execCommand('copy'); } catch {}
      area.remove();copy.focus({preventScroll:true});
    }
    if(done) {
      copy.textContent='Скопировано';status.textContent='Весь промпт в буфере обмена.';
    } else {
      $('#full').open=true;
      const range=document.createRange();range.selectNodeContents($('#prompt'));
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
      status.textContent='Браузер запретил копирование. Скопируй выделенный текст вручную или скачай TXT.';
    }
    reset=setTimeout(()=>{copy.textContent='Скопировать промпт';if(done)status.textContent=''},5500);
  });
})();
