// One bubble, including the existing answer buttons. A new line cancels the previous sequence.
let bubState = {txt:"мрр?", side:"alisa", type:"speech"};
let bubbleAt = 0, bubT = 0, bubHide = 0, bubReply = 0, bubPage = 0;
const bubbleEl = $("#bubble"), bubbleSlot = $("#bslot");
const bubbleLine = bubbleEl.querySelector(".bline");

function cancelBubbleReply(){
  clearTimeout(bubReply);
  bubReply = 0;
}
function hideBubble(){
  clearTimeout(bubT);
  clearTimeout(bubHide);
  clearTimeout(bubPage);
  cancelBubbleReply();
  bubbleEl.classList.add("hush");
  delete bubbleSlot.dataset.speaking;
  app.classList.remove("asking");
}

// Seven overlapping round lobes. Use a single silhouette so there are no internal seams.
function cloudOutline(w,h){
  // The drawing uses fractions of the measured box, including two-line thoughts.
  const p=(x,y)=>(x*w).toFixed(2)+" "+(y*h).toFixed(2);
  return `M ${p(.125,.225)}
    C ${p(.16,.05)} ${p(.285,.005)} ${p(.36,.165)}
    C ${p(.42,-.036)} ${p(.59,-.036)} ${p(.65,.165)}
    C ${p(.73,-.014)} ${p(.86,.08)} ${p(.875,.225)}
    C ${p(1.05,.18)} ${p(1.035,.89)} ${p(.85,.835)}
    C ${p(.764,1.055)} ${p(.585,1.03)} ${p(.508,.866)}
    C ${p(.412,1.062)} ${p(.205,1.007)} ${p(.15,.835)}
    C ${p(-.05,.864)} ${p(-.032,.17)} ${p(.125,.225)} Z`;
}

function speechOutline(w,h,tail,tip,bend){
  const r = Math.min((bubState.side==="alisa" ? .39 : .49)*h, w*.34, 24);
  const a = Math.max(r+9, Math.min(w-r-9,tip-bend));
  // One continuous rim around the tapered point, even when avoiding the moon.
  return `M ${r} .5 H ${w-r} Q ${w-.5} .5 ${w-.5} ${r} V ${h-r}
    Q ${w-.5} ${h} ${w-r} ${h} H ${a+9}
    C ${a+4} ${h} ${a+4} ${h+tail*.56} ${tip} ${h+tail}
    C ${a-5} ${h+tail*.58} ${a-4} ${h} ${a-9} ${h}
    H ${r} Q .5 ${h} .5 ${h-r} V ${r} Q .5 .5 ${r} .5 Z`;
}

function bubbleWords(text,type){
  if(text==="…"){
    bubbleLine.innerHTML='<span class="dots" aria-label="думает"><i></i><i></i><i></i></span>';
    return;
  }
  const typed = type==="thought";
  const parts = document.createDocumentFragment();
  let i=0;
  for(const word of text.split(" ")){
    if(parts.childNodes.length) parts.append(" ");
    const span=document.createElement("span");
    if(typed){
      span.className="syllable";
      for(const letter of word){
        const glyph=document.createElement("span");
        glyph.className="w";
        glyph.textContent=letter;
        glyph.style.animationDelay=(310 + i++*39)+"ms";
        span.append(glyph);
      }
    }else{
      span.className="w";
      span.style.animationDelay=(90 + i++*38)+"ms";
      span.textContent=word;
    }
    parts.append(span);
  }
  bubbleLine.replaceChildren(parts);
}

// Shorten the box to the narrowest two-line fit. Longer lines continue on the next page
// without ellipses or changes to the saved dialogue. Never recreate the question buttons.
function fitBubbleText(){
  const b=bubbleEl, line=bubbleLine;
  b.style.width="";
  clearTimeout(bubPage);
  const text=bubState.page || bubState.txt;
  if(line.textContent!==text && text!=="…") bubbleWords(text,bubState.type);
  const lh=parseFloat(getComputedStyle(line).lineHeight);
  if(line.offsetHeight>2*lh+1){
    const words=text.split(" ");
    let lo=1, hi=words.length;
    while(hi-lo>1){
      const mid=Math.floor((lo+hi)/2);
      line.textContent=words.slice(0,mid).join(" ");
      if(line.offsetHeight>2*lh+1) hi=mid; else lo=mid;
    }
    bubbleWords(words.slice(0,lo).join(" "),bubState.type);
    if(lo<words.length){
      bubPage=setTimeout(()=>{
        bubState.page=words.slice(lo).join(" ");
        placeBubble();
      },3300);
    }
  }
  if(line.offsetHeight>lh+1 && !b.classList.contains("question")){
    let lo=0, hi=b.offsetWidth;
    while(hi-lo>3){
      const mid=Math.floor((hi+lo)/2);
      b.style.width=mid+"px";
      if(line.offsetHeight>2*lh+1) lo=mid; else hi=mid;
    }
    b.style.width=(hi+1)+"px";
  }
}

function placeBubble(){
  const b=bubbleEl;
  if(b.classList.contains("hush")) return;
  const sr=bubbleSlot.getBoundingClientRect();
  if(!sr.width || !$("#v-home").classList.contains("on")) return;
  const {side,type}=bubState;
  const head=id=>catOf(id)?.querySelector(".head")?.getBoundingClientRect();
  const l=head("lapula"), a=head("alisa");
  if(!l || !a) return;
  fitBubbleText();
  const w=b.offsetWidth, h=b.offsetHeight;
  const face=side==="lapula" ? l : a;
  const center=rect=>rect.left+rect.width/2;
  const target=side==="both" ? sr.width/2 : center(face)-sr.left;
  // Approach the inner ear beside the lettering. The tip, not the box centre, tracks the head.
  const dir=side==="lapula" ? 1 : side==="alisa" ? -1 : 0;
  const shoulder=Math.min(92,face.width*.46);
  const names=!!S.showNames;
  const pointed=type==="speech" || type==="exclamation";
  const aim=target+dir*shoulder*(names ? 1 : .42);
  // The slot and heads already share the same translation. Allow a full tilt
  // reversal against the fixed HUD (2 × 10 × .42) and the slower moon
  // (2 × 16 × (.62 - .08)) without measuring the scene on every frame.
  const moving=!reduced() && !glassOff();
  const headTop=side==="both" ? Math.min(l.top,a.top) : face.top;
  const bottom=names ? sr.bottom-9 : Math.min(sr.bottom+32,headTop-(pointed ? 26 : 34));
  const top=Math.max($(".hud").getBoundingClientRect().bottom+(moving ? 18 : 12),bottom-h);
  const tail=pointed ? Math.max(12,Math.min(26,(headTop-top-h)*.64)) : 0;
  const bound=x=>Math.max(1,Math.min(sr.width-w-1,x));
  let left=bound(target+dir*(names ? Math.max(18,shoulder+28-w/2) : 7)-w/2);
  const moon=$("#moon").getBoundingClientRect();
  const gap=moving ? 20 : 9;
  if(moon.width && moon.bottom>top-9 && moon.top<top+h+tail+9){
    const before=moon.left-sr.left-w-gap, after=moon.right-sr.left+gap;
    if(left>before && left<after){
      // On short screens neither side may fit the full margin. Keep the
      // better clearance instead of jumping to the far edge under the moon.
      const roomLeft=before, roomRight=sr.width-w-after;
      const useLeft=roomLeft<0 || roomRight<0 ? roomLeft>=roomRight : left-before<after-left;
      left=bound(useLeft ? before : after);
    }
  }
  const bend=-dir*Math.min(15,face.width*.13);
  const tip=Math.max(6,Math.min(w-6,aim-left));
  b.style.left=left.toFixed(1)+"px";
  b.style.bottom=(sr.bottom-top-h).toFixed(1)+"px";
  b.style.setProperty("--tail",tail+"px");
  b.style.setProperty("--tip-x",(pointed ? tip : tip-bend)+"px");
  b.style.setProperty("--bend",bend+"px");
  if(type!=="whisper" && type!=="sleep"){
    const d=type==="thought" ? cloudOutline(w,h) : speechOutline(w,h,tail,tip,bend);
    b.style.setProperty("--outline",'path("'+d.replace(/\s+/g," ")+'")');
    for(const rim of b.querySelectorAll(".brim path")) rim.setAttribute("d",d);
  }
  bubbleSlot.dataset.speaking=side;
  app.classList.toggle("moonpill",pillHitsBubble());
}

// Legacy calls: setBubble(text, who, callback). A data record may also carry type and reply.
function setBubble(txt, side, extra, type="speech"){
  if(typeof extra==="string"){ type=extra; extra=null; }
  const record=typeof txt==="string" ? {text:txt} : txt;
  txt=record.text;
  type=record.type || type;
  if(type==="sleep") txt="z-z-z";
  else if(type!=="thought" && type!=="exclamation" && !(type==="whisper" && txt.trim().split(/\s+/).length<=4)) type="speech";
  if(!extra && app.classList.contains("asking")) return;
  const b=bubbleEl;
  const immediate=b.classList.contains("hush") || reduced() || !$("#v-home").classList.contains("on");
  hideBubble();
  if(extra) app.classList.add("asking");
  bubbleAt=Date.now();
  function show(){
    bubState={txt,side:record.who || side || "both",type};
    b.classList.remove("quick","pop","hush");
    b.classList.toggle("question",!!extra);
    b.dataset.type=type;
    b.dataset.side=bubState.side;
    bubbleWords(txt,type);
    const t=$("#bubbleT");
    t.replaceChildren(bubbleLine);
    if(extra) extra(t);
    placeBubble();
    if(!reduced()) b.classList.add("pop");
    if(type==="speech" || type==="exclamation"){
      speakFx(bubState.side);
      speakBubble(txt,bubState.side);
    }
    if(type!=="sleep" || !idle.sleeping) bubHide=setTimeout(hideBubble,extra ? 16000 : 9000);
    if(record.reply){
      const reply=record.reply, pause=Math.max(1000,Math.min(1400,reply.pause ?? 1200));
      const enter=reduced() ? 0 : type==="thought" ? 410+txt.replace(/\s/g,"").length*39 : 500;
      bubReply=setTimeout(()=>{
        if(homeLive() && !document.hidden && !idle.sleeping) setBubble(reply);
      }, enter+pause);
    }
  }
  if(immediate) show();
  else{
    b.classList.add("quick");
    bubT=setTimeout(show,150);
    // Leaving the garden during the outgoing line must cancel the pending pair too.
    if(record.reply) bubReply=bubT;
  }
}
document.fonts.addEventListener("loadingdone",()=>requestAnimationFrame(placeBubble));
// A change of orientation can move the dock after the window resize callback.
if(window.ResizeObserver){
  const layoutObserver=new ResizeObserver(()=>placeBubble());
  layoutObserver.observe(bubbleSlot);
  layoutObserver.observe($("#duo"));
}
document.addEventListener("visibilitychange",()=>{if(document.hidden) cancelBubbleReply();});
