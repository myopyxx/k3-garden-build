const GOBLET_SVG = '<svg viewBox="0 0 80 104" aria-hidden="true"><defs>'
  + '<linearGradient id="gbRuby" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a0712"/><stop offset=".28" stop-color="#9c1a32"/><stop offset=".5" stop-color="#c8324d"/><stop offset=".78" stop-color="#7a1024"/><stop offset="1" stop-color="#2c050e"/></linearGradient>'
  + '<linearGradient id="gbSilver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d6676"/><stop offset=".45" stop-color="#f1ebf4"/><stop offset="1" stop-color="#5d5667"/></linearGradient></defs>'
  + '<ellipse cx="40" cy="9" rx="21" ry="5" fill="url(#gbSilver)"/><rect x="36.5" y="9" width="7" height="25" fill="url(#gbSilver)"/><ellipse cx="40" cy="35" rx="8" ry="4" fill="url(#gbSilver)"/>'
  + '<path d="M11 97 C11 70 21 43 40 41 C59 43 69 70 69 97 Z" fill="url(#gbRuby)"/>'
  + '<path d="M19 90 C19 70 25 54 34 47" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="3" stroke-linecap="round"/>'
  + '<ellipse cx="40" cy="97" rx="29" ry="5.5" fill="#3a0a14"/><ellipse cx="40" cy="96" rx="29" ry="5" fill="none" stroke="#f3d27a" stroke-opacity=".55" stroke-width="1.4"/></svg>';
const RING_SVG = '<svg viewBox="0 0 44 30" aria-hidden="true"><ellipse cx="22" cy="19" rx="15" ry="7.5" fill="none" stroke="#f5c84c" stroke-width="4.4"/><ellipse cx="22" cy="17.6" rx="15" ry="7.5" fill="none" stroke="#fff1c2" stroke-opacity=".6" stroke-width="1.2"/>'
  + '<path d="M16 11 L22 3 L28 11 L22 15 Z" fill="#2f6fd8"/><path d="M22 3 L28 11 L22 9 Z" fill="#7fb2ff"/></svg>';

// Маршрут хранит номера мест, а не координаты или ответы. Он же используется на тренировке.
const RING_GOALS=[3,5,6];
const SHELL_ROUNDS=[
  {n:2,steps:1,ms:960}, {n:3,steps:3,ms:680}, {n:3,steps:4,ms:570}, {n:3,steps:5,ms:510},
  {n:3,steps:3,ms:750,mirror:true}, {n:4,steps:4,ms:640,mirror:true}, {n:4,steps:6,ms:510,final:true}
];
function ringRoute({n,steps}){
  const start=Math.floor(Math.random()*n), moves=[], pairs=[];
  for(let i=0;i<n;++i) for(let j=i+1;j<n;++j) pairs.push([i,j]);
  let at=start;
  for(let i=0;i<steps;i++){
    const choices=pairs.filter(p=>p!==moves[i-1]);
    // Кольцо обязательно движется в начале и в конце, без двойного возврата.
    const move=pick(i===0 || i===steps-1 ? choices.filter(p=>p.includes(at)) : choices);
    if(move.includes(at)) at=move[0]+move[1]-at;
    moves.push(move);
  }
  return {start,moves};
}
function lvlShell(area,done){
  const wrap=document.createElement("div");
  wrap.className="salon-room shell";
  wrap.innerHTML='<div class="sh-board"><div class="sh-rail"></div><div class="sh-cloth" hidden><span>✦</span></div>'+
    '<div class="sh-ring">'+RING_SVG+'</div><div class="sh-gleam">'+RING_SVG+'</div><div class="sh-paw">'+shellPaw()+'</div></div>'+
    '<div class="sh-bottom"><div class="salon-say" role="status"></div><div class="sh-controls"><button></button><button></button></div></div>';
  area.append(wrap);
  const scene=salonScene(wrap), board=wrap.querySelector(".sh-board"), cloth=wrap.querySelector(".sh-cloth");
  const ring=wrap.querySelector(".sh-ring"), glow=wrap.querySelector(".sh-gleam"), paw=wrap.querySelector(".sh-paw");
  const say=wrap.querySelector(".salon-say"), [left,right]=wrap.querySelectorAll(".sh-controls button");
  const gobs=[];
  let round=0,found=0,mirrors=0,used=false,practice=false,early=false,wonSeal=false,warm=true;
  let state="idle",route,selected=null,step=0,alive=true,wait=0,glint=0;
  let w=0,h=0,gw=0,pitch=0;
  const target=()=>gobs.find(g=>g.ring);
  const rules=()=>SHELL_ROUNDS[round];
  function update(){
    stat("💍",found+"/7","🍷",(round+1)+"/7");
  }
  function after(ms,fn){
    levelTime.cancel(wait);
    wait=levelTime.delay(()=>{if(alive) fn();},ms);
  }
  function label(msg){
    say.textContent=msg;
  }
  function action(b,text,fn){
    b.textContent=text;
    b.disabled=!fn;
    b.onclick=fn?()=>{if(alive&&!levelTime.paused) fn();}:null;
  }
  function controls(){
    const available=state==="pick" || state==="early";
    board.classList.toggle("lifting",state==="show" || state==="reveal");
    for(const g of gobs){
      g.el.disabled=!available;
      g.el.setAttribute("aria-label","Бокал "+(g.slot+1)+(g.el.classList.contains("ringhint")?", здесь кольцо":""));
      g.el.setAttribute("aria-pressed",String(g===selected));
    }
    if(state==="review"){
      action(left,"Повторить ход",()=>start(true));
      action(right,round===6?"К результату":"Дальше",advance);
    }else if(state==="early"){
      action(left,"Ждать обмена",lastMove);
      action(right,"Открыть сейчас",selected?()=>reveal(selected):null);
    }else{
      action(left,practice?"Тренировка":used?"Блик потрачен":"Блик Алисы · 1",
        available&&!used&&!practice ? hint : null);
      action(right,round===6?"Лапуля, открой":"Открыть",available&&selected?()=>reveal(selected):null);
    }
  }
  function place(g){
    const x=(w-gw)/2+(g.at-(gobs.length-1)/2)*pitch;
    const ground=h*.66;
    g.x=x+gw/2;
    g.el.style.transform="translate3d("+x+"px,"+(ground-gw*(1.3+g.lift))+"px,0)";
    // Отражаем вокруг края стола. Поднятый бокал отдаляется и в зеркале.
    g.ref.style.transform="translate3d("+x+"px,"+(ground+3+gw*(1.3+Math.max(0,g.lift))*.58)+"px,0) scaleY(-.58)";
    if(g.ring){
      ring.style.transform="translate3d("+(x+gw*.22)+"px,"+(ground-gw*.36)+"px,0)";
      glow.style.transform="translate3d("+(x+gw*.25)+"px,"+(ground+gw*.24)+"px,0)";
    }
  }
  function layout(){
    w=board.clientWidth;h=board.clientHeight;
    pitch=Math.min((w-18)/gobs.length,h*.52,152);
    gw=Math.min(pitch*.96,h*.333,128);
    board.style.setProperty("--gw",gw+"px");
    gobs.forEach(place);
  }
  function build(n){
    for(const g of gobs){g.el.remove();g.ref.remove();}
    gobs.length=0;
    for(let i=0;i<n;i++){
      const el=document.createElement("button"), ref=document.createElement("div");
      const g={el,ref,at:i,slot:i,ring:false,lift:0};
      el.className="gob";ref.className="sh-ref";
      // Каждая копия градиента имеет собственный id, включая зеркальные бокалы.
      const svg=id=>GOBLET_SVG.replaceAll("gbRuby","ruby"+id+i).replaceAll("gbSilver","silver"+id+i);
      el.innerHTML=svg("glass")+'<i aria-hidden="true"></i>';ref.innerHTML=svg("echo");
      ref.setAttribute("aria-hidden","true");el.onclick=()=>choose(g);
      board.append(ref,el);gobs.push(g);
    }
    layout();
  }
  function start(replay=false){
    practice=replay;
    const R=rules();
    state="show";early=false;selected=null;step=0;
    if(!replay) route=ringRoute(R);
    levelTime.cancel(glint);
    wrap.classList.remove("mirror","calling");
    cloth.hidden=true;ring.hidden=false;glow.hidden=true;
    build(R.n);update();
    const g=gobs[route.start];
    g.ring=true;g.lift=.6;place(g);
    scene.give();scene.look(Math.sign(route.start-(R.n-1)/2));
    label(replay?"Тот же ход. Счёт не изменится.":R.mirror?"Лапуля смотрит вниз. Следи за кольцом в отражении.":
      R.final?"В финале Лапуля откроет бокал по твоему знаку.":round?"Запомни бокал с кольцом.":"Под каким бокалом кольцо? Следи за ним.");
    controls();
    if(ensureRunning()) fmBell({f:1620,ratio:3.2,index:1.2,dur:.5,peak:.055,send:.25});
    after(round===0?1220:930,()=>{
      g.lift=0;place(g);
      scene.look(0,R.mirror);
      after(reduced()?30:200,()=>{
        ring.hidden=true;
        if(R.mirror){
          wrap.classList.add("mirror");cloth.hidden=false;glow.hidden=false;
          label("Следи за золотым кольцом в отражении на столе.");
          after(1200,shuffleStep);
        }else shuffleStep();
      });
    });
  }
  function shuffleStep(){
    const R=rules();
    if(step===R.steps){
      after(R.mirror?570:130,ask);
      return;
    }
    if(R.final && step===R.steps-1 && !early && !practice){
      state="early";
      label("Нашли кольцо до хода Лапули? За точный ответ — печать в альбом.");
      controls();
      return;
    }
    state="shuffle";
    board.classList.remove("lifting");
    const [x,y]=route.moves[step++];
    const a=gobs.find(g=>g.slot===x), b=gobs.find(g=>g.slot===y);
    const origin=levelTime.now(), duration=practice?R.ms*1.35:R.ms;
    if(!R.mirror && !early) label(reduced()?"Меняются бокалы "+(x+1)+" и "+(y+1)+".":"Следи за бокалом с кольцом.");
    if(ensureRunning()) noise({type:"bandpass",freq:760+70*step,Q:1.2,envOpts:{a:.02,d:.12,peak:.045}});
    a.el.style.zIndex=3;
    if(reduced()){a.el.classList.add("moving");b.el.classList.add("moving");}
    function frame(){
      if(!alive) return;
      const t=Math.min(1,Math.max(0,(levelTime.now()-origin)/duration));
      const f=reduced()?Math.floor(t):.5-.5*Math.cos(t*Math.PI);
      const arc=reduced()?0:Math.sin(t*Math.PI);
      a.at=x+(y-x)*f;b.at=y-(y-x)*f;
      a.lift=-arc*.17;b.lift=arc*.36;
      place(a);place(b);
      if(t<1){wait=levelTime.frame(frame);return;}
      a.slot=y;b.slot=x;a.el.style.zIndex="";
      a.el.classList.remove("moving");b.el.classList.remove("moving");
      after(65,shuffleStep);
    }
    frame();
  }
  function lastMove(){
    early=true;selected=null;state="shuffle";
    controls();label("Последний обмен. Лапуля двигает бокалы.");
    paw.classList.add("out");snd.meow("lapula");
    after(380,()=>{paw.classList.remove("out");shuffleStep();});
  }
  function showHint(){
    const g=target();
    g.el.classList.add("ringhint");
    scene.look(Math.sign(g.slot-(gobs.length-1)/2),true);
    controls();
    glint=levelTime.delay(()=>{
      g.el.classList.remove("ringhint");scene.look();
      if(state==="pick") controls();
    },1450);
  }
  function hint(){
    used=true;haptic(8);snd.meow("alisa");
    label("Алиса подсветила бокал "+(target().slot+1)+".");
    showHint();
  }
  function ask(){
    state="pick";scene.look();
    wrap.classList.remove("mirror");cloth.hidden=true;glow.hidden=true;
    label(practice?"Повтор без звёзд. Где кольцо?":rules().mirror?"Где блеснуло кольцо?":round===0?
      "Выбери бокал. Первый промах простим.":"Коснись бокала. Ещё одно касание откроет его.");
    haptic(5);controls();
    if(rules().final && perk("ring",2)) showHint();
  }
  function choose(g){
    if(!alive || levelTime.paused || !(state==="pick" || state==="early")) return;
    if(selected===g) return reveal(g);
    selected=g;
    label("Бокал "+(g.slot+1)+". "+(state==="early"?"Угадай сейчас ради печати или жди обмена.":"Коснись ещё раз или выбери другой."));
    controls();haptic(5);
  }
  function reveal(g){
    const risk=state==="early", ok=g.ring;
    if(!ok && round===0 && warm && !practice){
      warm=false;selected=null;controls();
      label("Пусто. Осталась ещё одна попытка.");
      return;
    }
    state="reveal";selected=null;controls();
    levelTime.cancel(glint);target().el.classList.remove("ringhint");
    if(risk && !ok){
      label("Пусто. Печать ускользнула, но раунд продолжается.");
      g.lift=.54;place(g);snd.thump();
      after(1160,()=>{g.lift=0;place(g);after(220,lastMove);});
      return;
    }
    if(ok){
      if(!practice){found++;if(rules().mirror)mirrors++;wonSeal=risk||wonSeal;}
      update();snd.collect(true);haptic(12);
      label(practice?"Теперь верно! Счёт прежний.":risk?"Вы с Лапулей нашли кольцо до обмена!":"Нашли! Кольцо у Алисы.");
    } else {
      snd.wrong();haptic(22);label("Кольцо под бокалом "+(target().slot+1)+".");
    }
    ring.hidden=false;
    scene.look(Math.sign(g.slot-(gobs.length-1)/2),true);
    if(round===6) wrap.classList.add("calling");
    for(const cup of gobs) if(cup===g || cup.ring){cup.lift=.59;place(cup);}
    if(ok){
      scene.give(1,RING_SVG,"кольцо");
      after(risk?1430:860,advance);
    }else{
      after(660,()=>{
        state="review";controls();
        label("Повторить эти же ходы медленнее? За тренировку счёт не меняется.");
      });
    }
  }
  function advance(){
    if(round<6){round++;start();return;}
    alive=false;state="end";controls();
    const stars=found>=RING_GOALS[2]&&mirrors?3:found>=RING_GOALS[1]?2:found>=RING_GOALS[0]?1:0;
    if(wonSeal&&stars) earnSeal(area,"mirror");
    done(stars,"Верно — "+found+" из 7. По отражению — "+mirrors+" из 2.");
  }
  area.__shell={gobs,get state(){return state;},get round(){return round;},get found(){return found;},
    get practice(){return practice;},get mirrors(){return mirrors;},get used(){return used;}};
  build(2);update();controls();ring.hidden=true;glow.hidden=true;
  watchField(area,layout);
  intro(area,LEVELS[1],"Следи за кольцом. Коснись бокала, затем подтверди выбор. Алиса может один раз подсветить ответ. Найди кольцо 3 раза из 7.",()=>start());
  return ()=>{alive=false;levelTime.cancel(wait);levelTime.cancel(glint);};
}
