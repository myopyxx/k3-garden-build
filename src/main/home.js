// Preferences affect spontaneous garden scenes only. Story events and rewards
// keep their original triggers, regardless of the selected pace.
function sceneRate(){
  return S.scenePace==="rare" ? .45 : S.scenePace==="often" ? 1.6 : 1;
}
function applyHomePreferences(){
  app.classList.toggle("show-names",!!S.showNames);
  requestAnimationFrame(placeBubble);
}
function homeSettings(){
  const box=group();
  const names=swEl(!!S.showNames,"Имена котят",v=>{
    S.showNames=v; applyHomePreferences(); save();
  });
  const chatter=swEl(S.idleTalk!==false,"Разговоры в тишине",v=>{
    S.idleTalk=v; save();
  });
  const pace=document.createElement("div");
  pace.className="scene-pace";
  pace.setAttribute("role","group");
  pace.setAttribute("aria-label","Частота событий в саду");
  const row=li("#i-moon:#f4dca0","События в саду","Игры котят, мотыльки и маленькие сценки");
  const field=document.createElement("div");
  for(const [id,text] of [["rare","Реже"],["normal","Обычно"],["often","Чаще"]]){
    const b=document.createElement("button");
    b.type="button"; b.textContent=text;
    b.setAttribute("aria-pressed",(S.scenePace||"normal")===id);
    b.onclick=()=>{
      S.scenePace=id;
      for(const item of pace.children) item.setAttribute("aria-pressed",item===b);
      save(); snd.toggle(true); haptic(10);
    };
    pace.append(b);
  }
  field.append(row,pace);
  box.append(li("#i-cat:#d8c5ff","Имена котят","На заставке видны всегда",names),
    li("#i-heart:#ffbace","Разговоры в тишине","Когда котята ждут тебя",chatter),field);
  return box;
}

// Show the facts from the last round without changing the garden state.
function showRoundReaction(area){
  const row=$("#rReaction"), text=area.remark;
  row.hidden=!text;
  if(!text) return;
  row.innerHTML='<div class="round-pair" aria-hidden="true">'+catBox("l")+catBox("a")+'</div><span></span>';
  row.lastChild.textContent=text;
}

/* Живой трофей на краю сцены, тык в носик и стук по террасе */
let trinketTaps=0;
function syncTrinket(){
  const duo=$("#duo"); if(!duo) return;
  const ids=Object.keys(S.giftBox||{}).map(Number).filter(i=>GIFTS[i]);
  let btn=$("#trinket");
  if(!ids.length){ if(btn) btn.remove(); return; }
  if(typeof S.trinketIdx!=="number" || !(S.trinketIdx in (S.giftBox||{}))) S.trinketIdx=ids[ids.length-1];
  const G=GIFTS[S.trinketIdx];
  if(!btn){
    btn=document.createElement("button"); btn.id="trinket"; btn.type="button"; btn.className="trinket";
    btn.addEventListener("pointerdown",e=>e.stopPropagation());
    btn.onclick=e=>{e.stopPropagation();trinketTap(btn);};
    duo.appendChild(btn);
  }
  btn.textContent=G.e;
  btn.setAttribute("aria-label","Трофей: "+G.t);
}
function trinketTap(btn){
  if(!homeLive() || idle.sleeping) return;
  const ids=Object.keys(S.giftBox||{}).map(Number).filter(i=>GIFTS[i]);
  if(!ids.length) return;
  trinketTaps++;
  const [x,y]=centerOf(btn);
  if(!reduced()){
    btn.animate([{transform:"none"},{transform:"translateY(-18px) rotate(-18deg) scale(1.22)",offset:.38},{transform:"translateY(3px) scale(.94)",offset:.74},{transform:"none"}],{duration:540,easing:"ease-out"});
    FX.burst(x,y,{emojis:["✨"],n:3,size:[9,13],grav:90});
  }
  if(ensureRunning()) fmBell({f:PENTA[4+(trinketTaps%5)],dur:.35,peak:.055,send:.28});
  haptic(8);
  lookAt(x,y);
  const lap=catOf("lapula");
  if(lap){ lap.classList.add("paws"); clearTimeout(lap._tk); lap._tk=setTimeout(()=>lap.classList.remove("paws"),700); }
  if(trinketTaps%4===0 && ids.length>1){
    S.trinketIdx=ids[(ids.indexOf(S.trinketIdx)+1)%ids.length];
    btn.textContent=GIFTS[S.trinketIdx].e;
    save();
  }
}

function handleNoseBoop(cat,who,rx,ry){
  if(reduced() || S.event==="quarrel" || cat.classList.contains("sleep")) return false;
  if(Math.abs(rx-.5)>=.075 || ry<.42 || ry>.55) return false;
  const now=performance.now();
  if(now-(cat._boopAt||0)<1800) return false;
  cat._boopAt=now;
  restartClass(cat,"boop");
  const fk=rx<.5?"flickL":"flickR"; restartClass(cat,fk);
  setTimeout(()=>{cat.classList.remove("boop",fk);},480);
  if(ensureRunning() && canPlay("boop",240)) fmBell({f:who==="alisa"?1568:1174,dur:.2,peak:.055,send:.22});
  haptic([7,18,7]);
  if(Math.random()<.35){ setBubble(pick(["нос!","мф!","щекотно"]),who); return true; }
  return false;
}

let boxKnockAt=0, boxKnockCool=0;
function handleBoxKnock(e,onVg){
  if(!homeLive() || S.event==="quarrel" || idle.sleeping) return;
  const now=performance.now();
  if(now-boxKnockCool<2400) return;
  if(!onVg){
    const dt=now-boxKnockAt; boxKnockAt=now;
    if(dt>420) return;
  }
  boxKnockCool=now; boxKnockAt=0;
  snd.pat(); setTimeout(()=>snd.pat(),95);
  haptic([8,45,10]);
  if(!reduced()){
    const bx=document.querySelector(".vg-box");
    if(bx) bx.animate([{transform:"none"},{transform:"translateY(3px) scale(1.01,.98)",offset:.35},{transform:"none"}],{duration:360,easing:"ease-out"});
  }
  ["alisa","lapula"].forEach(w=>{
    const c=catOf(w); if(!c || c.classList.contains("sleep")) return;
    setGaze(c,0,3.2);
    const fk=w==="alisa"?"flickR":"flickL"; restartClass(c,fk);
    setTimeout(()=>c.classList.remove(fk),460);
  });
  clearTimeout(gazeT); gazeT=setTimeout(lookHome,1600);
  if(Math.random()<.45) setTimeout(()=>setBubble(pick(["тук-тук?","кто там?","мы дома"]),Math.random()<.5?"alisa":"lapula"),220);
}
