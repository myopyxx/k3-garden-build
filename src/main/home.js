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

// One active pair mood. The last attempt is transient and never overwrites
// the saved star record or the story state.
const gardenMoods={
  bright:{bpm:80, type:"speech"},
  sleepy:{bpm:68, type:"whisper", line:"ещё пять минуточек"},
  offended:{bpm:72, type:"exclamation", line:"я ещё дуюсь!"},
  loving:{bpm:88, type:"thought", line:"хорошо, когда мы рядом"}
};
const starMood=["offended","sleepy","bright","loving"];
let feeling=null, lastRound=null;
function currentMood(){
  if(S.event==="quarrel") return "offended";
  if(idle.sleeping || idle.lapNap) return "sleepy";
  if(feeling && performance.now()<feeling.until) return feeling.name;
  return performance.now()-idle.last>45000 ? "sleepy" : "bright";
}
function syncMood(){
  const mood=currentMood(), duo=$("#duo");
  if(duo.dataset.mood!==mood) duo.dataset.mood=mood;
  return gardenMoods[mood];
}
function feel(name,ms){
  feeling={name,until:performance.now()+ms};
  syncMood();
}
function moodLine(who,fallback){
  const mood=syncMood();
  return mood.line ? {text:mood.line,who:mood.type==="thought" ? "both" : who,type:mood.type} : fallback;
}
function showRoundReaction(area,stars){
  const row=$("#rReaction"), text=area.remark;
  row.hidden=!text;
  if(!text) return;
  const mood=starMood[stars];
  lastRound={mood,text};
  row.dataset.mood=mood;
  row.innerHTML='<div class="round-pair" aria-hidden="true">'+catBox("l")+catBox("a")+'</div><span></span>';
  row.lastChild.textContent=text;
}
function greetAfterRound(){
  if(!lastRound || !homeLive()) return;
  const {mood,text}=lastRound;
  lastRound=null;
  idle.last=performance.now();
  if(idle.sleeping) wakeCats("alisa",true);
  if(idle.lapNap) unNap(false);
  feel(mood,12000);
  if(S.fxMakeup || S.fxQuarrel || S.fxQInfo) return;
  hideBubble();
  setBubble(text,"both",gardenMoods[mood].type);
}
