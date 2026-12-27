(()=>{
"use strict";
const doc=document.documentElement,select=s=>document.querySelector(s),
  menu=select(".menu"),pref=matchMedia("(prefers-reduced-motion: reduce)"),
  media=matchMedia("(hover:hover) and (pointer:fine)"),toggle=select(".motion"),
  close=(back=false)=>{menu.open=false;if(back)menu.querySelector("summary").focus({preventScroll:true})};
document.addEventListener("click",e=>{
 if(menu.open&&(!menu.contains(e.target)||e.target.closest(".shade, .drawer a")))close();
});
document.addEventListener("focusin",e=>{if(menu.open&&!menu.contains(e.target))close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){e.preventDefault();close(true)}});
window.addEventListener("pageshow",()=>close());
// Let the type settle before aligning a direct chapter link. Keep browser Back intact.
const entryHash=location.hash;
if(entryHash.length>1&&performance.getEntriesByType("navigation")[0]?.type!=="back_forward"){
 let touched=false;
 for(const event of ["wheel","pointerdown","keydown","touchstart"])
   addEventListener(event,()=>{touched=true},{once:true,passive:true});
 addEventListener("pageshow",e=>{
   if(e.persisted)return;
   document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
     const target=document.getElementById(entryHash.slice(1));
     if(!target||touched||location.hash!==entryHash)return;
     if(scrollY<2||Math.abs(target.getBoundingClientRect().top)<innerHeight/2)
       target.scrollIntoView({block:"start",behavior:"instant"});
   })));
 },{once:true});
}
addEventListener("pageshow",()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>doc.classList.add("ready")))));
const net=select(".network");
if(net){
 const keys=[...net.querySelectorAll(".switch button")];
 const go=i=>{
   keys.forEach((button,j)=>{
    button.setAttribute("aria-pressed",String(i===j));
    document.getElementById(button.getAttribute("aria-controls")).hidden=i!==j;
   });
   net.style.setProperty("--turn",i*119+"deg");
 };
 keys.forEach((button,i)=>{
   button.onclick=()=>{button.focus({preventScroll:true});go(i)};
   button.onkeydown=e=>{
      if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
      e.preventDefault();
      const n=(i+(e.key==="ArrowRight"?1:-1)+keys.length)%keys.length;
      go(n);keys[n].focus();
   };
 });
 go(0);net.classList.add("live");
}
let paused=false,calm=pref.matches,raf=0,x=0,y=0,tx=0,ty=0,prev=0;
const hero=select(".essay"),parts=[...document.querySelectorAll("[data-depth]")],clamp=t=>Math.min(1,Math.max(0,t));
function frame(now){
 raf=0;
 const scroll=Math.max(scrollY,0),h=innerHeight,heroH=hero.offsetHeight,progress=clamp(scroll/Math.max(1,doc.scrollHeight-h));
 const values=calm?[]:parts.map(a=>a.getBoundingClientRect());
 doc.style.setProperty("--progress",progress.toFixed(5));
 hero.classList.toggle("inview",!calm&&scroll<heroH);
 if(calm)return;
 const k=clamp(1-Math.exp(-Math.min(65,now-prev)/125));
 prev=now;x+=(tx-x)*k;y+=(ty-y)*k;
 hero.style.setProperty("--q",clamp(scroll/heroH).toFixed(4));
 if(scroll<heroH){
   hero.style.setProperty("--x",x.toFixed(4));hero.style.setProperty("--y",y.toFixed(4));
   if(Math.abs(tx-x)+Math.abs(ty-y)>.001)request();
 }
 values.forEach((rect,i)=>{
   if(rect.top<h+100&&rect.bottom>-100)parts[i].style.setProperty("--d",clamp((h-rect.top)/(h+rect.height)).toFixed(4));
 });
}
function request(){if(!raf)raf=requestAnimationFrame(frame)}
function reset(){
 calm=paused||pref.matches;doc.classList.toggle("still",calm);
 toggle.hidden=pref.matches;
 toggle.textContent=paused?"Включить движение":"Остановить движение";
 if(calm){
   for(const key of ["--x","--y","--q"])hero.style.removeProperty(key);
   for(const el of parts)el.style.removeProperty("--d");
   x=y=tx=ty=0;
 }
 request();
}
toggle.addEventListener("click",()=>{paused=!paused;reset()});
pref.addEventListener("change",reset);
hero.addEventListener("pointermove",e=>{
 if(!media.matches||calm||e.pointerType!=="mouse")return;
 tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;request();
});
hero.addEventListener("pointerleave",()=>{tx=ty=0;request()});
addEventListener("scroll",request,{passive:true});
addEventListener("resize",request);
addEventListener("pageshow",request);
if("ResizeObserver" in window)new ResizeObserver(request).observe(document.body);
reset();
})();
