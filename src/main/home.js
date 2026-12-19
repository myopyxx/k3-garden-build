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
