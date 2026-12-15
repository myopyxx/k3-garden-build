// Набор открыток ограничен шестью рисунками. Картинка создаётся по требованию.
// В хранилище попадают значения яркости игрового света, без снимков, имён и координат ввода.
const PRINTS = [
  {id:"sun",level:7,title:"Тёплый след",clue:"В «Без кольца» первым поймай солнце и доберись до дома.",
    note:"По лужам мы бежали в разном темпе. Солнце добежало первым.",
    path:"M-54 18 C-89 16 -86 -25 -51 -22 C-28 -49 1 -49 20 -26 C59 -39 83 -7 63 18 C43 46 -14 40 -16 6 C-19 -16 12 -23 23 -6 Q34 15 11 19 Q-4 19 -1 5"},
  {id:"moon",level:7,title:"Лунная тропа",clue:"В «Без кольца» поймай сначала месяц, потом солнце.",
    note:"Лапуля поймала месяц. Из лужи он оказался совсем не холодным.",
    path:"M-79 14 Q-39 -67 0 -7 T79 -9 M-81 23 Q-39 -46 0 7 T80 0"},
  {id:"film",level:9,title:"Полумесяц",clue:"Пройди «Длинную выдержку». На разрывах отпускай палец.",
    note:"Пока Лапуля держала фотоаппарат, я повесила месяц пониже.",
    path:"M22 -42 C-58 -53 -64 50 9 44 Q44 42 51 9 C15 41 -36 -13 22 -42Z"},
  {id:"cat",level:9,title:"Ушки в небе",clue:"Получи 74% за третий кадр и пройди «Длинную выдержку».",
    note:"В небе проявились уши. Лапуля уверяет, что её. Но у меня такие же.",
    path:"M-52 -7 L-58 -41 Q-41 -42 -26 -23 Q0 -30 24 -23 Q40 -41 57 -41 L52 -5 C78 57 -74 61 -52 -7 Z"},
  {id:"loop",level:10,title:"Два огонька",clue:"Пройди «Лазерную точку». Дай Алисе поймать свет трижды.",
    note:"Лапуля сказала, что это две звезды. По-моему, одна просто очень быстро бегает.",
    path:"M0 0 C-107 -111 -109 111 0 0 C109 -111 107 111 0 0Z"},
  {id:"heart",level:10,title:"Одно сердце",clue:"Передай свет и в финале «Лазерной точки» замкни петлю.",
    note:"Я рисовала левую половинку. Лапуля правую. Посередине мы столкнулись носами.",
    path:"M0 45 C-124 -13 -45 -76 0 -25 C45 -76 124 -13 0 45Z"}
];
const printKind = id => PRINTS.find(kind=>kind.id===id);
function validPrints(list){
  return Array.isArray(list) && list.length<=PRINTS.length && list.every(p=>
    p && printKind(p.id) && Number.isInteger(p.score) && p.score>=0 && p.score<=({7:6,9:100,10:150})[printKind(p.id).level] &&
    [1,2,3].includes(p.stars) && ["","rain","snow"].includes(p.weather) &&
    Array.isArray(p.light) && p.light.length===24 && p.light.every(v=>Number.isInteger(v)&&v>=0&&v<=15)
  ) && new Set(list.map(p=>p.id)).size===list.length;
}
if(!validPrints(S.keepsakes)){delete S.keepsakes;delete S.gardenPrint;}
const findPrint = id => S.keepsakes?.find(p=>p.id===id);
const latestPrint = () => S.keepsakes?.[S.keepsakes.length-1];
function recordPrint(outcome,stars){
  const fresh=!findPrint(outcome.id);
  const add=({id,light,score})=>{
    const item={id,light,score,stars,weather:weatherNow()};
    if(!validPrints([item])) return;
    if(!findPrint(id)) noteList("prints",id);
    S.keepsakes=(S.keepsakes||[]).filter(p=>p.id!==id).concat(item);
  };
  // За сложный рисунок открывается также основной, без намеренного ухудшения результата.
  if(outcome.id==="heart" && !findPrint("loop")) add({...outcome,id:"loop"});
  if(outcome.id==="cat" && !findPrint("film")) add({...outcome,id:"film",light:outcome.film});
  add(outcome);
  save();
  renderSkyPrint();
  return fresh;
}
function printIsMorning(){
  const h=new Date().getHours();
  return h>=5 && h<18;
}
function printSign(kind,twinkle=false){
  return '<svg aria-hidden="true" viewBox="-90 -52 180 104" class="print-sign"><path d="'+kind.path+'"/>'+
    (twinkle?'<path class="twinkle" pathLength="100" d="'+kind.path+'"/>':'')+'</svg>';
}
function renderSkyPrint(){
  const btn=$("#skyPrint"), p=findPrint(S.gardenPrint)||latestPrint();
  btn.hidden=!p || gardenLayout.matches;
  if(btn.hidden) return;
  const kind=printKind(p.id), morning=printIsMorning();
  btn.classList.toggle("dew",morning);
  const pattern=p.light.join("-");
  if(btn.dataset.id===p.id && btn.dataset.pattern===pattern) return;
  btn.dataset.id=p.id;
  btn.dataset.pattern=pattern;
  btn.setAttribute("aria-label","Открыть созвездие «"+kind.title+"»");
  btn.innerHTML=printSign(kind,true);
  const svg=btn.firstElementChild, curve=svg.firstElementChild;
  const length=curve.getTotalLength();
  for(const [i,level] of p.light.entries()){
    const star=document.createElementNS(svg.namespaceURI,"circle");
    const point=curve.getPointAtLength(length*i/p.light.length);
    star.setAttribute("cx",point.x);star.setAttribute("cy",point.y);
    star.setAttribute("r",1.3+level/8);
    svg.append(star);
  }
  btn.onclick=()=>openPrint(kind.id,btn);
}
function paintPrintLink(b,id,title){
  const kind=printKind(id);
  b.className="print-link";
  b.hidden=false;
  b.innerHTML=printSign(kind)+'<span><small>'+title+' · '+S.keepsakes.length+' из 6</small><strong>'+kind.title+'</strong></span><i aria-hidden="true">›</i>';
  b.onclick=()=>openPrint(id,b);
}
function renderPrintShelf(shelf){
  const last=latestPrint();
  shelf.hidden=!last||gardenLayout.matches;
  if(shelf.hidden) return;
  const btn=document.createElement("button");
  paintPrintLink(btn,last.id,"Открытки");
  shelf.replaceChildren(btn);
}

function openPrint(id,origin){
  const v=$("#viewer");
  if(!findPrint(id) || v.classList.contains("on")) return;
  const oldLabel=v.getAttribute("aria-label");
  const covered=[$("#stage"),$("#game"),openSh].filter(Boolean).map(el=>[el,el.inert]);
  for(const [el] of covered) el.inert=true;
  const icon=i=>'<svg class="ico" aria-hidden="true"><use href="#i-'+i+'"/></svg>';
  v.classList.add("on","print-on");
  v.setAttribute("aria-label","Открытки из сада");
  v.innerHTML='<header><div class="print-phase" role="group" aria-label="Свет на открытке"><button>Утро</button><button>Вечер</button></div>'+
    '<button class="print-close" aria-label="Закрыть открытку">'+icon('x')+'</button></header>'+
    '<div class="print-window"><div class="print-paper"><canvas width="1080" height="1920" role="img"></canvas>'+
    '<svg class="print-shimmer" aria-hidden="true" viewBox="0 0 360 640"></svg></div></div>'+
    '<div class="print-shelf" role="group" aria-label="Выбрать открытку"></div>'+
    '<p class="print-hint" role="status"></p><footer><button class="print-pin"></button><button class="print-share" disabled>Сохранить</button></footer>';
  const canvas=v.querySelector("canvas"), shine=v.querySelector(".print-shimmer");
  const phases=[...v.querySelectorAll(".print-phase button")], hint=v.querySelector(".print-hint");
  const pin=v.querySelector(".print-pin"), send=v.querySelector(".print-share"), close=v.querySelector(".print-close");
  let morning=printIsMorning(), active=true, generation=0, file=null, canShare=false;
  const pickers=PRINTS.map(kind=>{
    const b=document.createElement("button"), got=findPrint(kind.id);
    b.innerHTML=got?printSign(kind):icon("lock");
    b.setAttribute("aria-label",got?kind.title:"Как открыть «"+kind.title+"»");
    b.classList.toggle("locked",!got);
    b.onclick=()=>{
      if(!got){
        hint.textContent=kind.clue;
        pickers.forEach(item=>item.classList.toggle("hinted",item===b));
        return;
      }
      id=kind.id;
      draw();
    };
    v.querySelector(".print-shelf").appendChild(b);
    return b;
  });
  function pinState(){
    const fixed=S.gardenPrint===id;
    pin.setAttribute("aria-pressed",String(fixed));
    pin.textContent=fixed?"✓ В небе":"На небо";
    pin.setAttribute("aria-label",fixed?"Снова показывать последнюю открытку в саду":"Закрепить это созвездие в саду");
  }
  pin.onclick=()=>{
    if(S.gardenPrint===id) {delete S.gardenPrint;hint.textContent="В саду появится след последней игры.";}
    else {S.gardenPrint=id;hint.textContent="Созвездие «"+printKind(id).title+"» теперь в саду.";}
    pinState();renderSkyPrint();save();haptic(8);
  };
  function action(){
    send.innerHTML=icon("share")+(canShare?"Поделиться":"Сохранить");
    send.disabled=false;
  }
  send.onclick=async()=>{
    if(!file || send.disabled) return;
    if(!canShare) {downloadPhoto(file);return;}
    const ticket=generation;
    send.disabled=true;
    try{ await navigator.share({files:[file]}); }
    catch(err){
      if(active && generation===ticket && err.name!=="AbortError"){
        canShare=false;
        hint.textContent="Отправка недоступна. Можно сохранить открытку на устройство.";
      }
    }finally{if(active && generation===ticket) action();}
  };
  async function draw(){
    const ticket=++generation, p=findPrint(id), kind=printKind(id);
    const valid=()=>active && generation===ticket;
    file=null;send.disabled=true;
    pinState();
    phases.forEach((b,i)=>b.setAttribute("aria-pressed",String(morning===(i===0))));
    pickers.forEach((b,i)=>{
      b.classList.remove("hinted");
      b.setAttribute("aria-pressed",String(PRINTS[i].id===id));
    });
    const result=kind.level===7?p.score+" из 6 огоньков":kind.level===9?"Точность "+p.score+"%":"Передач света — "+p.score;
    const label=kind.title+" · "+result;
    canvas.setAttribute("aria-label",label+(morning?" · утро":" · вечер"));
    hint.textContent=label;
    shine.replaceChildren();
    // Готовим файл заранее. На iPhone системное меню можно открыть только в самом обработчике касания.
    try{
      await Promise.all([document.fonts.ready,levelCats.alisa.ready,levelCats.lapula.ready]);
      if(!valid()) return;
      drawPostcard(canvas,p,kind,morning);
      shine.innerHTML='<path class="twinkle" pathLength="100" transform="translate(180 199) scale(1.48)" d="'+kind.path+'"/>';
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.94));
      if(!valid()) return;
      if(!blob) throw Error("canvas");
      file=new File([blob],"alisa-"+id+(morning?"-dawn":"-dusk")+".jpg",{type:"image/jpeg"});
      canShare=false;
      try{canShare=Boolean(navigator.share && navigator.canShare?.({files:[file]}));}catch(_){}
      action();
    }catch(error){
      if(valid()) hint.textContent="Не удалось создать файл. Попробуй выбрать открытку ещё раз.";
    }
  }
  phases.forEach((b,i)=>b.onclick=()=>{morning=i===0;draw();});
  function dismiss(){
    if(!active) return;
    active=false;file=null;
    v.classList.remove("on","print-on"); v.onclick=null;
    v.setAttribute("aria-label",oldLabel);
    canvas.width=canvas.height=1;
    v.replaceChildren();
    for(const [el,previous] of covered) el.inert=previous;
    if(origin?.isConnected) origin.focus({preventScroll:true});
  }
  close.onclick=dismiss;
  v.onclick=e=>{if(e.target===v || e.target.classList.contains("print-window"))dismiss();};
  draw();close.focus({preventScroll:true});
}
