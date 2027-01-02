function initializePeople(region) {
  if(!region || region.dataset.ready) return;
  region.dataset.ready='true';
  const track=region.querySelector('.people-track');
  const cards=[...track.children], total=cards.length;
  const controls=region.querySelector('.people-controls');
  const prev=controls.querySelector('[data-step="-1"]'), next=controls.querySelector('[data-step="1"]');
  const live=region.querySelector('.people-status');
  const calmer=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const end=()=>Math.max(0,track.scrollWidth-track.clientWidth);
  const width=()=>cards[0].getBoundingClientRect().width;
  const bound=x=>Math.max(0,Math.min(end(),x));
  let restoring=false;
  let frame=0, timer=0, glide=0, drag=null;
  // Move only the cards within a fixed gutter on the first downward entry.
  // The browser owns scrollLeft throughout, even during the first wheel delta.
  function cueOnEntry(){
    if(total<2 || calmer())return;
    track.classList.add('has-lead');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let scan=0,tween=0,entryWidth=0,started=false,done=false,lastY=Math.max(0,scrollY);
    const visible=()=>{
      if(!track.isConnected||document.hidden||!track.clientWidth)return false;
      const box=track.getBoundingClientRect();
      const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head'))||0;
      const exposed=Math.min(innerHeight,box.bottom)-Math.max(top,box.top);
      return exposed>=Math.min(232,box.height*.42,(innerHeight-top)*.42);
    };
    const input={capture:true,passive:true};
    function cancel(){
      if(done)return;
      done=true;
      cancelAnimationFrame(scan);cancelAnimationFrame(tween);
      removeEventListener('scroll',watch);
      removeEventListener('pagehide',cancel);
      removeEventListener('resize',resize);
      for(const event of ['pointerdown','touchstart'])region.removeEventListener(event,pointer,true);
      for(const event of ['keydown','focusin','click'])region.removeEventListener(event,cancel,true);
      region.removeEventListener('wheel',wheel,true);
      track.removeEventListener('scroll',manual);
      reduce.removeEventListener('change',cancel);
    }
    function wheel(event){if(event.deltaX || event.shiftKey)cancel()}
    // Mobile browser chrome can change the height mid-scroll.
    function resize(){if(started && track.clientWidth!==entryWidth)cancel()}
    function pointer(event){
      // A downward swipe can start on the heading or on a sliver of the strip.
      // Its native horizontal scroll, if any, is detected separately below.
      if(started || event.pointerType==='mouse' || event.target.closest('button,a,summary'))cancel();
    }
    function manual(){if(Math.abs(track.scrollLeft)>1)cancel()}
    function enter(){
      scan=0;
      const y=Math.max(0,scrollY),down=y>lastY;
      lastY=y;
      if(done||started||!down||y<5||!visible())return;
      if(end()<2||Math.abs(track.scrollLeft)>1||region.contains(document.activeElement))return cancel();
      if(calmer()){track.classList.remove('has-lead');return cancel()}
      started=true;entryWidth=track.clientWidth;
      removeEventListener('scroll',watch);
      const start=performance.now()+95;
      function step(now){
        if(done||calmer()||!visible()||Math.abs(track.scrollLeft)>1)return cancel();
        if(now>=start){
          const t=Math.min((now-start)/780,1);
          if(t===1){
            track.classList.remove('has-lead');
            track.style.removeProperty('--remaining');
            return cancel();
          }
          const left=(1-t)**3*(1+3*t);
          track.style.setProperty('--remaining',left.toFixed(5));
        }
        tween=requestAnimationFrame(step);
      }
      tween=requestAnimationFrame(step);
    }
    function watch(){if(!scan)scan=requestAnimationFrame(enter)}
    addEventListener('scroll',watch,{passive:true});
    addEventListener('pagehide',cancel);
    addEventListener('resize',resize,{passive:true});
    for(const event of ['pointerdown','touchstart'])region.addEventListener(event,pointer,input);
    for(const event of ['keydown','focusin','click'])region.addEventListener(event,cancel,input);
    region.addEventListener('wheel',wheel,input);
    track.addEventListener('scroll',manual,{passive:true});
    reduce.addEventListener('change',cancel);
  }
  cueOnEntry();
  function update() {
    frame=0;
    if(!track.isConnected||!track.clientWidth)return;
    const x=bound(track.scrollLeft);
    prev.setAttribute('aria-disabled',String(x<=1));
    next.setAttribute('aria-disabled',String(x>=end()-1));
    controls.hidden=end()<2;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      const w=width();
      if(!w)return;
      const left=track.getBoundingClientRect().left-cards[0].getBoundingClientRect().left;
      const visible=cards.filter((c,i)=>Math.min((i+1)*w,left+track.clientWidth)-Math.max(i*w,left)>=w*.49);
      const label=visible.map(c=>c.querySelector('h3').textContent).join(', ');
      if(live.textContent!==label)live.textContent=label;
    },260);
  }
  function stop(){cancelAnimationFrame(glide);glide=0}
  function show(x,instant=false) {
    stop();
    // Fractional card widths can leave a 1px remainder on a control step.
    const target=x<=2?0:x>=end()-2?end():bound(x);
    track.scrollTo({left:target,behavior:instant||calmer()?'instant':'smooth'});
  }
  function stepTo(direction){
    const w=width(),x=bound(track.scrollLeft);
    if(!w)return;
    // Only correct fractional rounding on controls. Never align a free swipe.
    const aligned=Math.round(x/w)*w;
    show(Math.round((Math.abs(x-aligned)<=1?aligned:x)+direction*w));
  }
  function reveal(card) {
    const bounds=track.getBoundingClientRect(), item=card.getBoundingClientRect();
    const d=item.left<bounds.left?item.left-bounds.left:Math.max(0,item.right-bounds.right);
    if(Math.abs(d)>.03*width())show(track.scrollLeft+d,true);
  }
  controls.addEventListener('click',e=>{
    const arrow=e.target.closest('.people-turn');
    if(arrow&&arrow.getAttribute('aria-disabled')!=='true')stepTo(Number(arrow.dataset.step));
  });
  track.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
  region.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const person=e.target.closest('.person');
    if(!person&&!e.target.closest('.people-controls')&&e.target!==track)return;
    e.preventDefault();
    const direction=e.key==='ArrowLeft'?-1:1;
    if(person){
      const i=e.key==='Home'?0:e.key==='End'?total-1:Math.min(total-1,Math.max(0,cards.indexOf(person)+direction));
      const goal=cards[i].querySelector('.person-more');
      goal.focus({preventScroll:true});reveal(cards[i]);
    } else if(e.key==='Home'||e.key==='End')show(e.key==='Home'?0:end());
    else stepTo(direction);
  });
  track.addEventListener('focusin',e=>{
    const c=e.target.closest('.person');
    if(c&&e.target.matches(':focus-visible')&&e.target.getAttribute('aria-expanded')!=='true'&&!restoring)reveal(c);
  });
  // Touch screens and trackpads scroll natively. Only a mouse drag needs a velocity curve.
  track.addEventListener('wheel',stop,{passive:true});
  track.addEventListener('pointerdown',e=>{
    stop();
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,summary,a'))return;
    drag={id:e.pointerId,x:e.clientX,prev:e.clientX,t:e.timeStamp,left:track.scrollLeft,v:0,active:false};
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX;
    if(!drag.active&&Math.abs(dx)<4)return;
    drag.active=true;track.classList.add('dragging');
    const dt=Math.max(6,e.timeStamp-drag.t);
    drag.v=.3*drag.v+.7*(drag.prev-e.clientX)/dt;
    drag.prev=e.clientX;drag.t=e.timeStamp;
    track.scrollLeft=bound(drag.left+dx);
  });
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;track.classList.remove('dragging');
    if(e.type!=='pointerup'||!d.active||calmer()||e.timeStamp-d.t>100)return;
    const v=Math.max(-3.8,Math.min(d.v,3.8)), start=performance.now(),origin=track.scrollLeft;
    function coast(now){
      if(!track.isConnected||calmer())return;
      const decay=Math.exp(-Math.max(0,now-start)/274);
      const x=origin+v*274*(1-decay);
      track.scrollLeft=bound(x);
      if(x>0&&x<end()&&Math.abs(v)*decay>.018)glide=requestAnimationFrame(coast);
    }
    glide=requestAnimationFrame(coast);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(name,finish);
  if('ResizeObserver' in window)new ResizeObserver(update).observe(track);
  else addEventListener('resize',update);
  update();
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  for(const card of cards){
    const fold=card.querySelector('details'), content=fold.querySelector('.full-story');
    const summary=fold.querySelector('summary'), trigger=document.createElement('button');
    trigger.className='person-more';trigger.type='button';trigger.append(...summary.childNodes);
    const dialog=document.createElement('dialog');
    dialog.className='portrait-story';dialog.id=content.id+'-dialog';
    trigger.setAttribute('aria-controls',dialog.id);trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-expanded','false');dialog.setAttribute('aria-labelledby',content.querySelector('h2').id);
    dialog.innerHTML='<div class="portrait-exit"><span aria-hidden="true">Люди Сказки</span><button type="button" class="portrait-close" aria-label="Закрыть историю" autofocus><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 4L20 20M20 4L4 20"/></svg></button></div>';
    dialog.append(content);region.after(dialog);fold.replaceWith(trigger);
    const close=dialog.querySelector('button');
    trigger.addEventListener('click',()=>{
      stop(); document.documentElement.classList.add('reading');
      trigger.setAttribute('aria-expanded','true');dialog.showModal();dialog.scrollTop=0;
      close.focus({preventScroll:true});
    });
    close.onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{
      const r=dialog.getBoundingClientRect();
      if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
    });
    dialog.addEventListener('close',()=>{
      document.documentElement.classList.remove('reading');
      trigger.setAttribute('aria-expanded','false');
      if(trigger.isConnected){restoring=true;trigger.focus({preventScroll:true});restoring=false;}
    });
    dialog.addEventListener('keydown',e=>{
      const h=dialog.clientHeight;
      const step={ArrowDown:48,ArrowUp:-48,PageDown:h*.83,PageUp:-h*.83,Home:-dialog.scrollHeight,End:dialog.scrollHeight}[e.key];
      if(typeof step==='number'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();dialog.scrollBy(0,step)}
    });
  }
}
initializePeople(document.querySelector('.people'));
