// Рисунки на письмах — гравюры. То же изображение появляется рядом с объяснением ошибки.
const MAIL_INK={
  moon:"M41 6A27 27 0 1 0 70 41A25 25 0 0 1 41 6ZM56 10v17M48 18h16",
  sun:"M39 19a20 20 0 1 0 2 0ZM40 3v9M40 66v9M4 39h9M67 39h9M14 13l7 7M59 58l7 7M14 65l7-7M59 20l7-7",
  yarn:"M63 40a26 26 0 1 1-52 0a26 26 0 1 1 52 0ZM17 24Q45 21 54 59M28 16Q53 19 61 48M11 38Q28 29 38 34M14 52Q26 43 43 42M22 61Q26 52 48 50M44 54L39 66Q71 57 70 69",
  fish:"M23 39Q47 5 72 39Q47 72 23 39L7 56L10 39L7 22ZM50 23Q39 39 50 55M57 35h1M27 33L33 17L45 22M26 45L33 61L45 56",
  box:"M39 7L69 20L40 35L10 20ZM10 20L4 33L31 48L40 35L49 48L76 33L69 20M11 37V55L40 71L69 55V37M40 35V71",
  sleep:"M8 55V19M8 47H72V61M7 56H71M8 30Q19 27 27 34V46M28 37Q64 25 70 46M41 12H54L40 26H54M59 6H68L59 16H68",
  music:"M29 56V17L65 8V47M29 27L65 18M29 56A10 8 -20 1 1 10 61A10 8 -20 1 1 29 56ZM65 47A10 8 -20 1 1 46 52A10 8 -20 1 1 65 47Z",
  ring:"M26 30a22 22 0 1 0 28 0M28 17L34 9H47L53 17L40 34ZM28 17H53M40 30V17L46 10",
  book:"M14 13Q14 8 21 8H62V61H20Q9 64 16 70H63M14 15V66M23 8V61M43 19L46 29L55 32L46 35L43 44L40 35L31 32L40 29Z",
  milk:"M21 25L33 13V7H59V14L70 26V69H21ZM21 25H70M48 26L59 14H33M48 26V69M42 47A7 7 0 1 1 28 47L35 35Z",
  plant:"M18 69Q38 44 50 16M30 50Q28 26 10 23Q10 45 30 50ZM31 48Q40 67 62 45Q45 39 31 48ZM47 24C24 18 42 0 50 12C59 -3 73 18 59 20C72 34 47 39 47 24Z",
  lemon:"M9 65Q5 62 9 54C6 27 29 12 50 14Q67 7 64 26C72 50 49 69 24 65Q16 72 9 65ZM17 44Q18 32 30 26M49 14Q30 18 22 5Q39 0 49 14Z",
  water:"M40 7C31 23 17 35 17 49A23 23 0 0 0 63 49C63 33 48 21 40 7ZM26 47Q26 59 36 61",
  door:"M14 70V10H65V70M14 10L47 20V75L14 70M38 43v6M47 70H70",
  dog:"M21 21Q40 7 59 21Q69 41 58 59Q39 73 22 59Q12 44 21 21ZM20 16Q-2 23 10 46L20 26M61 16Q82 22 70 46L59 26M30 34v2M50 34v2M35 44H45L40 50ZM29 52Q35 59 40 51Q45 59 51 52",
  garlic:"M37 9H45V23C76 30 77 63 50 64Q41 71 30 64C0 65 6 29 33 23ZM32 31Q14 53 31 64M46 30Q66 54 50 64M38 28Q31 54 38 65",
  tea:"M10 27H57Q58 60 43 62H25Q8 60 10 27ZM57 31C77 19 78 54 53 51M10 69H62M26 6Q35 11 26 19M41 6Q50 11 41 19",
  key:"M47 40A18 18 0 1 0 39 32L8 62L18 72L25 65L21 61L28 54L32 58L39 51L35 47ZM61 20a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
  umbrella:"M6 39C9 0 71 0 74 39Q66 31 58 39Q49 31 40 39Q30 31 22 39Q14 31 6 39ZM40 6V12M40 39V61Q40 75 28 65M22 39Q22 22 40 12Q58 23 58 39",
  mask:"M6 16Q25 12 40 28Q52 12 74 16Q75 51 54 49L40 62L26 49Q5 51 6 16ZM16 27Q33 28 33 39Q17 40 16 27ZM64 27Q47 28 47 39Q63 40 64 27Z"
};
function mailIcon(id){
  return '<svg aria-hidden="true" viewBox="0 0 80 80" class="mail-icon"><path d="'+MAIL_INK[id]+'"/></svg>';
}
const MAIL_RULES=[
  ["moon","Гулять ночью",true,"Ночью солнце не достанет."],
  ["yarn","Гонять клубок",true,"Разминка перед охотой."],
  ["fish","Поймать рыбку",true,"Лапуля поделится уловом."],
  ["box","Залезть в коробку",true,"Уютный дом для двух кошек."],
  ["sleep","Спать до заката",true,"К рассвету кошки как раз устали."],
  ["music","Слушать музыку",true,"В шкатулке их любимая песня."],
  ["ring","Надеть кольцо",true,"Кольцо защитит от солнца."],
  ["book","Вести свой дневник",true,"Есть что вспомнить."],
  ["water","Пить воду",true,"Свежая вода кошкам нужна."],
  ["sun","На солнце без кольца",false,"Только кольцо защитит от лучей."],
  ["milk","Пить молоко",false,"У кошек может заболеть живот."],
  ["plant","Трогать вербену",false,"У вампиров от неё ожог."],
  ["lemon","Грызть лимон",false,"Цитрусы кошкам вредны."],
  ["door","Войти без спроса",false,"Сначала нужно приглашение."],
  ["garlic","Съесть чеснок",false,"Чеснок для кошек ядовит."],
  ["tea","Пить кофе",false,"Кофеин опасен для кошек."],
  ["book","Читать чужой дневник",false,"Сначала спроси разрешения."],
  ["dog","Дразнить пса",false,"Не стоит злить соседа."]
];
// Предмет один на двоих. Ответ определяется в момент выбора, после передачи он меняется.
const MOON_MAIL=[
  {icon:"ring",name:"кольцо",rule:"На солнце можно только с кольцом",task:["На крышу днём","В сад днём"],picture:"sun"},
  {icon:"key",name:"ключ",rule:"Дверь откроет та, у кого ключ",task:["Войти в башню","Открыть чердак"],picture:"door"},
  {icon:"mask",name:"маска",rule:"На бал пускают только в маске",task:["На маскарад","На ночной бал"],picture:"music"},
  {icon:"umbrella",name:"зонт",rule:"В дождь гуляют только с зонтом",task:["Выйти во двор","Пойти в парк"],picture:"water"}
];
function mailShuffle(list){
  list=list.slice();
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function lvlRules(area,done){
  const wrap=document.createElement("div");
  wrap.className="salon-room sorter";
  wrap.innerHTML='<div class="so-task"><strong></strong><div role="status" class="salon-say"></div></div>'+
    '<div class="so-lane"></div><div class="so-time" aria-hidden="true"><i></i></div>'+
    '<div class="so-guide"></div><div class="so-chests">'+
    '<button class="so-chest no" aria-label="Нельзя"><i>×</i>Нельзя</button>'+
    '<button class="so-chest yes" aria-label="Можно"><i>✓</i>Можно</button></div>'+
    '<div class="so-decision" hidden><button>Лапку</button><button>Сердце</button></div>';
  area.append(wrap);
  const scene=salonScene(wrap), task=wrap.querySelector(".so-task strong"), say=wrap.querySelector(".salon-say");
  const lane=wrap.querySelector(".so-lane"), bar=wrap.querySelector(".so-time i"), guide=wrap.querySelector(".so-guide");
  const chests=wrap.querySelector(".so-chests"), [no,yes]=chests.children;
  const decision=wrap.querySelector(".so-decision"), [keep,risk]=decision.children;
  const bonus=extraRound(area,done,"Разбирай письма ещё 10 секунд. За каждое верное решение получишь каплю.");
  const ordinary=mailShuffle(MAIL_RULES), moon=[MOON_MAIL[0],...mailShuffle(MOON_MAIL.slice(1))];
  const holders=mailShuffle([0,1,1,0]);
  let alive=false,phase="idle",pair=-1,right=0,errs=0,skips=0,combo=0,best=0,lit=0,passes=0;
  let context=null,owner=-1,items=[],selected=null,drag=null,wait=0,raf=0,forgive=setOn("ball");
  let endAt=0,span=0,bonusAt=0,seal="",attempt=0,bonusDeck=[];
  const practice=()=>pair===-1;
  function hud(){
    if(bonus.active) bonus.hud((bonusAt-levelTime.now())/1000);
    else stat("✓",right+"/24","✉️",Math.max(1,pair+1)+"/12");
  }
  function report(text,icon){
    say.replaceChildren();
    if(icon) say.innerHTML=mailIcon(icon);
    say.append(document.createTextNode(text));
  }
  function after(ms,fn){
    levelTime.cancel(wait);
    wait=levelTime.delay(()=>{if(alive) fn();},ms);
  }
  function setPhase(next){
    phase=next;
    no.disabled=yes.disabled=next!=="play";
    for(const it of items) it.el.disabled=next!=="play" || it.gone;
  }
  function focusCard(it){
    selected=it;
    for(const card of items) card.el.setAttribute("aria-pressed",String(it===card));
    scene.look(it.side?1:-1);
  }
  function guideText(){
    if(practice()) return "Попробуй смахнуть письмо вправо →";
    if(bonus.active) return "За верный ответ ещё одна капля";
    if(attempt) return attempt===2?"Для сердца нужны два верных ответа":"Для сердца нужен ещё один верный ответ";
    if(context) return "Начни с "+(owner?"Алисы":"Лапули")+" — она поделится (+1 с)";
    if(pair<2) return "Свайп по письму или касание сундука";
    return (combo?"Подряд · "+combo+"   ✦   ":"")+"Выбери любое письмо";
  }
  function createCard(d,side){
    const el=document.createElement("button"), it={el,side,icon:d[0],name:d[1],reason:d[3],gone:false,
      get x(){return lane.offsetLeft+el.offsetLeft+el.offsetWidth/2;},
      get accept(){return context?owner===side:d[2];}};
    el.className="so-card";
    el.innerHTML='<span>'+SALON_CATS[side]+'</span>'+mailIcon(it.icon)+'<b>'+it.name+'</b><i aria-hidden="true"></i>';
    el.setAttribute("aria-label",SALON_CATS[side]+". "+it.name);
    el.onclick=()=>{if(phase==="play"&&!it.gone&&items.includes(it)) focusCard(it);};
    el.onpointerdown=e=>{
      if(phase!=="play" || drag || !e.isPrimary || e.button!==0) return;
      focusCard(it);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,it};
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove=e=>{
      if(drag?.id!==e.pointerId || drag.it!==it) return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)>7) el.style.transform="translateX("+Math.max(-80,Math.min(80,dx))+"px) rotate("+dx*.06+"deg)";
      no.classList.toggle("aim",dx < -30);
      yes.classList.toggle("aim",dx > 30);
    };
    el.onpointerup=e=>{
      if(drag?.id!==e.pointerId || drag.it!==it) return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      clearDrag();
      if(Math.abs(dx)>30 && Math.abs(dx)>Math.abs(dy)*.55) toss(dx>0);
    };
    el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId) clearDrag();};
    lane.append(el);
    return it;
  }
  function clearDrag(){
    if(drag) drag.it.el.style.transform="";
    drag=null;
    no.classList.remove("aim");yes.classList.remove("aim");
  }
  function deal(){
    if(pair>=12 && !bonus.active) return finishLetters();
    context=!bonus.active && pair>=6 && pair<10 ? moon[pair-6] : null;
    owner=context?holders[pair-6]:-1;
    wrap.classList.toggle("moon-mail",!!context);
    let cards;
    if(practice()) cards=[["fish","Поймать рыбку",true]];
    else if(context) cards=context.task.map(t=>[context.picture,t]);
    else if(bonus.active){
      if(!bonusDeck.length) bonusDeck=mailShuffle(MAIL_RULES);
      cards=bonusDeck.splice(0,2);
    }else cards=ordinary.splice(0,2);
    scene.give();
    if(context) scene.give(owner,mailIcon(context.icon),context.name);
    lane.replaceChildren();items=cards.map(createCard);
    task.textContent=practice()?"Пробное письмо":bonus.active?"Ещё по письму":context?"Письма под луной":pair>=10?"Последние письма":"Два письма";
    report(practice()?"Рыбку можно поймать.":context?context.rule+".":"Что можно кошкам, а что нельзя?");
    guide.textContent=guideText();
    focusCard(items[0]);setPhase("play");hud();
    startTimer(practice()?4300:bonus.active?Math.max(0,bonusAt-levelTime.now()):context?6150:pair<2?5500:4600);
  }
  function startTimer(duration){
    levelTime.cancel(raf);
    span=duration;
    endAt=levelTime.now()+duration;
    frame();
  }
  function frame(){
    if(!alive || phase!=="play") return;
    const left=endAt-levelTime.now();
    const portion=left/Math.max(1,bonus.active?10000:span);
    bar.style.transform="scaleX("+Math.max(0,portion)+")";
    if(bonus.active) hud();
    if(left<=0){
      clearDrag();
      if(bonus.active) return finishLetters();
      if(practice()) return toss(true);
      const missed=items.filter(i=>!i.gone).length;
      skips+=missed;
      combo=0;attempt=0;
      setPhase("feedback");
      report(missed===1?"Письмо осталось без ответа.":"Оба письма остались без ответа.");
      guide.textContent="Пропуск не приносит очков";
      after(750,nextPair);
      return;
    }
    raf=levelTime.frame(frame);
  }
  function nextPair(){
    setPhase("between");pair++;
    if(pair!==10 || best<4 || bonus.active) return deal();
    scene.give();scene.look();lane.replaceChildren();
    wrap.classList.remove("moon-mail");
    chests.hidden=true;decision.hidden=false;
    setPhase("choose");task.textContent="Печать в альбом";
    report("Четыре подряд уже есть. Сохрани лапку или рискни ради сердца.");
    guide.textContent="Для сердца нужны два верных ответа подряд";
    for(const id of ["paw","heart"]){
      const button=document.createElement("button"),kind=salonSeal(id);
      button.className="so-seal";
      button.innerHTML=waxArt(kind);
      button.setAttribute("aria-label","Печать «"+kind.name+"»");
      button.onclick=()=>decide(id==="heart");
      lane.append(button);
    }
    bar.style.transform="scaleX(1)";
    keep.focus({preventScroll:true});
  }
  function decide(takeRisk){
    if(phase!=="choose" || !alive || levelTime.paused) return;
    seal=takeRisk?"":"paw";attempt=takeRisk?2:0;
    chests.hidden=false;decision.hidden=true;
    area.focus({preventScroll:true});
    deal();
  }
  keep.onclick=()=>decide(false);risk.onclick=()=>decide(true);
  function toss(accepted){
    if(!alive || levelTime.paused || phase!=="play" || drag || !selected || selected.gone) return;
    const card=selected, ok=accepted===card.accept;
    const shield=!ok && !practice() && !bonus.active && forgive;
    const timeLeft=Math.max(0,endAt-levelTime.now());
    levelTime.cancel(raf);
    setPhase("feedback");
    const chest=accepted?yes:no;
    const pass=ok && context && owner===card.side && items.every(i=>!i.gone);
    let delay=ok?260:930;
    if(practice()){
      delay=790;
      report(ok?"Верно! Теперь два письма.":"Рыбку можно. Сундук справа.",card.icon);
    }else if(bonus.active){
      if(!ok) return finishLetters();
      bonus.gain(1);hud();
    }else if(ok){
      right++;combo++;best=Math.max(best,combo);
      if(context) lit++;
      if(attempt && --attempt===0) seal="heart";
      report("Верно!",card.icon);
    }else{
      if(shield){forgive=false;report("Маска спасла письмо. Попробуй ещё раз.",card.icon);}
      else{
        errs++;combo=0;attempt=0;
        report(context?context.rule+".":card.reason,card.icon);
      }
    }
    if(ok){snd.combo();haptic(6);}else{snd.wrong();snd.resetCombo();haptic(22);}
    if(!shield){
      card.gone=true;
      card.el.setAttribute("aria-pressed","false");
      card.el.classList.add(ok?"sent":"wrong");
      card.el.querySelector("i").textContent=ok?"✓":"×";
      if(!reduced()){
        const a=card.el.getBoundingClientRect(),b=chest.getBoundingClientRect();
        const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top-a.top-a.height*.3;
        const to="translate("+dx+"px,"+dy+"px) scale(.25)";
        card.el.animate([{transform:"none"},{transform:"translate("+dx*.46+"px,-10px) rotate("+(accepted?8:-8)+"deg)",offset:.35},
          {transform:to,opacity:.2}],{duration:245,easing:"ease-in",fill:"forwards"});
      }
    }
    if(pass){
      owner=1-owner;passes++;delay=650;
      scene.give(owner,mailIcon(context.icon),context.name);
      report(SALON_CATS[card.side]+" передаёт "+context.name+". +1 с",context.icon);
    }
    hud();
    after(delay,()=>{
      if(bonus.active && levelTime.now()>=bonusAt) return finishLetters();
      const other=items.find(i=>!i.gone);
      if(!other) return nextPair();
      if(!shield){
        card.el.hidden=true;
        const receipt=document.createElement("div");
        receipt.className="so-receipt";
        receipt.textContent=ok?"✓":"×";
        receipt.setAttribute("aria-label",ok?"Верно":"Ошибка");
        card.el.before(receipt);
      }
      focusCard(shield?card:other);
      report(context?context.rule+".":shield?"Маска даёт вторую попытку.":"Теперь второе письмо.");
      guide.textContent=attempt || bonus.active?guideText():context?
        (context.name[0].toUpperCase()+context.name.slice(1)+" у "+(owner?"Алисы":"Лапули")+(pass?"  ·  +1 с":"")):
        "Свайп в сторону сундука или касание";
      setPhase("play");
      const remaining=shield?Math.max(2300,timeLeft):timeLeft+(pass?1000:0);
      endAt=bonus.active?bonusAt:levelTime.now()+remaining;
      span=Math.max(span,remaining);
      frame();
    });
  }
  function finishLetters(){
    alive=false;setPhase("done");clearDrag();levelTime.cancel(raf);levelTime.cancel(wait);
    if(bonus.active) return bonus.end();
    const stars=right>=22 && lit>=6?3:right>=18?2:right>=12?1:0;
    if(seal && stars) earnSeal(area,seal);
    const msg="Верно "+right+" из 24. Под луной — "+lit+" из 8."+(skips?" Пропущено — "+skips+".":"");
    bonus.offer(stars,msg,()=>{
      alive=true;bonusAt=levelTime.now()+10000;
      deal();
    });
  }
  const key=e=>{
    if(!alive || phase!=="play" || e.repeat || levelTime.paused) return;
    if(e.key==="ArrowLeft" || e.key==="ArrowRight"){e.preventDefault();toss(e.key==="ArrowRight");}
  };
  // Пока палец на сундуке, у пары может закончиться время. Старое касание не отвечает за новое письмо.
  for(const button of [no,yes]){
    let pressed=null;
    button.onpointerdown=e=>{
      if(e.isPrimary && e.button===0 && !drag) pressed={card:selected,id:e.pointerId};
    };
    button.onpointercancel=()=>{pressed=null;};
    // После быстрого свайпа браузер может не прислать click для следующего касания.
    button.onpointerup=e=>{
      if(pressed?.id!==e.pointerId) return;
      const current=pressed.card===selected;
      pressed=null;
      if(current && button.contains(document.elementFromPoint(e.clientX,e.clientY))) toss(button===yes);
    };
    button.onclick=e=>{if(!e.detail) toss(button===yes);}; // Enter, VoiceOver, .click()
  }
  addEventListener("keydown",key);
  area.__sort={get items(){return items;},get selected(){return selected;},get alive(){return alive;},get phase(){return phase;},
    get pair(){return pair;},get right(){return right;},get errs(){return errs;},get skips(){return skips;},
    get lit(){return lit;},get passes(){return passes;},get owner(){return owner;},get seal(){return seal;},toss};
  hud();
  intro(area,LEVELS[3],"Смахни любое письмо влево, если нельзя, вправо, если можно. Или выбери письмо и коснись сундука. Нужно 12 верных ответов из 24.",()=>{
    alive=true;deal();
  });
  return ()=>{alive=false;clearDrag();levelTime.cancel(wait);levelTime.cancel(raf);removeEventListener("keydown",key);};
}
