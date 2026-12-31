// Match the five-colour, rounded CSS tiles already painted by the page head.
function garland(){
 const root=document.documentElement,bar=document.querySelector(".reading-progress");
 let bulbs=[],lit=0,timer,paused=true;
 function cancel(b){
  b.animation?.cancel();
  b.animation=null;
 }
 function stop(){
  clearTimeout(timer);
  for(const b of bulbs){cancel(b);b.remove()}
  bulbs=[];
  lit=0;
  if(bar)delete bar.lamps;
 }
 // Anchor each cycle to the clock so navigation resumes the same brief glints.
 function schedule(){
  clearTimeout(timer);
  if(paused)return;
  const now=Date.now();
  let next=Infinity;
  for(let i=0;i<bulbs.length;i++){
   const b=bulbs[i],on=i<lit;
   const period=b.cycle*(on?4:1);
   const elapsed=(now+b.phase)%period;
   if(elapsed<3000&&!b.animation&&b.animate){
    const sequence=on?[1,0,1]:[0,1,0];
    b.animation=b.animate(sequence.map(opacity=>({opacity,easing:"ease-in-out"})),3000);
    b.animation.currentTime=elapsed;
    b.animation.onfinish=()=>{b.animation=null};
   }
   next=Math.min(next,period-elapsed);
  }
  timer=setTimeout(schedule,next+5);
 }
 function paint(){
  const n=5*Math.max(1,Math.round(root.clientWidth/120));
  const changed=n!==bulbs.length;
  while(bulbs.length>n){
   const b=bulbs.pop();
   cancel(b);b.remove();
  }
  while(bulbs.length<n){
   const b=document.createElement("i"),i=bulbs.length+1;
   b.cycle=25000+(i*7919)%23003;
   b.phase=(i*17389)%190019;
   bulbs.push(b);bar.append(b);
  }
  lit=Math.min(lit,n);
  const target=Math.round((bar.value||0)*n);
  for(let i=Math.min(lit,target);i<Math.max(lit,target);i++){
   const b=bulbs[i];
   cancel(b);b.classList.toggle("lit",i<target);
  }
  if(changed||lit!==target){lit=target;schedule()}
 }
 function sync(){
  if(!bar||!root.hasAttribute("data-lights")){
   if(bulbs.length)stop();
   return;
  }
  if(!bar.lamps){
   bar.lamps=paint;
   paint();
  }
  const still=document.hidden||root.hasAttribute("data-still");
  if(still===paused)return;
  paused=still;
  if(paused){clearTimeout(timer);bulbs.forEach(cancel)}
  else schedule();
 }
 sync();
 return {sync,stop};
}
export function mount(){
 const css=document.createElement("link");
 css.rel="stylesheet";
 css.href="/assets/css/winter.css?v="+new URL(import.meta.url).searchParams.get("v");
 document.head.append(css);
 const snow=document.createElement("div");
 if(!document.body.matches(".rid-map-body")){
  snow.className="winter-snow";
  snow.setAttribute("aria-hidden","true");
  for(let i=0;i<Math.min(52,Math.ceil(innerWidth/31)+10);i++){
   const flake=document.createElement("i");
   Object.assign(flake.style,{left:Math.random()*100+"%",width:1+Math.random()*2.6+"px",
    opacity:.2+Math.random()*.55,animationDuration:16+Math.random()*23+"s",
    animationDelay:-Math.random()*42+"s"});
   snow.append(flake);
  }
  document.body.prepend(snow);
 }
 const lights=garland();
 return {sync:lights.sync,stop(){lights.stop();snow.remove();css.remove()}};
}
