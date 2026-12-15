// Последние две секунды жеста в координатах поля. В сохранение не попадают движения пальца.
function duetTrail(){
  const samples = [];
  let stroke = 0, down = false;
  function sample(t, x, y, active){
    while (samples.length>1 && samples[1].t < t-2) samples.shift();
    if (!down && samples.length===1 && samples[0].t<t-2) samples.length=0;
    if (!active && !down) return;
    if (active && !down) stroke++;
    down = active;
    const prev = samples[samples.length-1];
    if (prev && prev.down === down && t-prev.t < .016) return;
    samples.push({t,x,y,down,stroke});
  }
  function at(t){
    if (!samples.length || t < samples[0].t) return null;
    let i = samples.length-1;
    while (i && samples[i].t > t) i--;
    const p = samples[i], q = samples[i+1];
    if (!p.down) return null;
    if (!q || !q.down || p.stroke !== q.stroke) return p;
    const k = (t-p.t)/(q.t-p.t);
    return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,stroke:p.stroke};
  }
  return {sample,at};
}

function meetDuo(){
  const root = $("#splash"), duo = $("#splashDuo"), start = $("#btnStart");
  app.classList.add("meeting");
  root.classList.add("meeting");
  $("#stage").inert = true;
  const pair = document.createElement("div");
  pair.className = "meet-pair";
  duo.before(pair);
  pair.append(duo);
  const pets = [...duo.querySelectorAll(".pet")];
  pets.forEach(p => {p.tabIndex=-1; p.removeAttribute("role");});
  pair.insertAdjacentHTML("beforeend", `
    <svg class="meet-orbit" viewBox="0 0 360 100" aria-hidden="true">
      <path class="meet-guide" d="M101 50 Q180 94 259 50"/>
      <path class="meet-path"/>
    </svg>
    <button class="meet-dot" data-side="0" aria-label="Лапуля, огонёк у левой лапки"></button>
    <button class="meet-dot lit" data-side="1" aria-label="Алиса, огонёк у правой лапки"></button>
    <svg class="meet-fish" viewBox="0 0 72 52" hidden aria-hidden="true">
      <defs><linearGradient id="wishGold" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#ffab49"/></linearGradient></defs>
      <path d="M20 24Q7 14 2 15L6 26L2 38Q8 38 20 29 Q44 54 68 26 Q46 0 20 24Z" fill="url(#wishGold)" stroke="#ffeca1" stroke-width="1.5"/>
      <path d="M29 17Q30 9 44 6L46 13M34 35Q39 46 49 44L45 38" fill="#ffbf60"/>
      <path d="M48 17Q41 26 48 35M38 20Q32 26 38 32" stroke="#fff9db" stroke-width="2" fill="none"/>
      <circle cx="55" cy="24" r="3" fill="#522b39"/>
    </svg>`);
  const note = document.createElement("p"), actions = document.createElement("div");
  note.className = "meet-note"; note.setAttribute("role","status");
  note.textContent = "Соедини огоньки под лапками";
  actions.className = "meet-actions";
  start.before(note,actions);
  start.classList.add("ghost");
  start.lastChild.textContent = "Сразу в сад";
  actions.append(start);
  actions.insertAdjacentHTML("beforeend", '<button class="btn" id="catchWish" hidden>Поймать</button><button class="btn ghost" id="stayWish" hidden>Остаться</button>');
  const dots = [...pair.querySelectorAll(".meet-dot")], line = pair.querySelector(".meet-path");
  let from = null, pointer = null, connected = false, stroke = [], rect;
  const point = side => [side ? 259 : 101, 50];
  const draw = () => line.setAttribute("d","M"+stroke.join(" L"));
  function ring(f){
    if (ensureRunning()) voice({f,type:"sine",lp:3000,send:.23,envOpts:{a:.008,d:.48,peak:.1}});
    haptic(8);
  }
  function source(side){
    from = side; stroke=[point(side)]; draw();
    pets.forEach((p,i)=>p.classList.toggle("offering",i!==from));
    dots.forEach((d,i)=>d.classList.toggle("lit",i!==from));
    note.textContent = from ? "Проведи свет к Лапуле или коснись её огонька" : "Проведи свет к Алисе или коснись её огонька";
    ring(523.25);
  }
  function join(){
    if (connected) return;
    connected=true;
    const end=point(1-from);
    if (stroke.length<3) line.setAttribute("d","M"+point(from)+" Q180 94 "+end);
    else {stroke.push(end);draw();}
    ring(783.99);
    for(const pet of pets){
      pet.classList.add("offering");
      if (!reduced()) pet.animate([{transform:"translateY(0)"},{transform:"translateY(-9px)"},{transform:"translateY(0)"}],{duration:420,easing:"ease-out"});
    }
    note.textContent="Из двух искр родилась рыбка!";
    pair.querySelector(".meet-fish").removeAttribute("hidden");
    dots.forEach(d=>d.hidden=true);
    start.hidden=true;
    $("#catchWish").hidden=$("#stayWish").hidden=false;
    $("#catchWish").focus({preventScroll:true});
  }
  function track(e){
    if (connected || e.pointerId!==pointer) return;
    const x=(e.clientX-rect.left)*360/rect.width,y=(e.clientY-rect.top)*100/rect.height;
    const [ex,ey]=point(1-from), last=stroke[stroke.length-1];
    if (Math.hypot(x-ex,y-ey)<38) return join();
    if (Math.hypot(x-last[0],y-last[1])<3) return;
    stroke.push([Math.round(Math.max(0,Math.min(360,x))),Math.round(Math.max(-65,Math.min(98,y)))]);
    if (stroke.length>100) stroke=stroke.filter((_,i)=>!(i%2));
    draw();
  }
  dots.forEach((b,i)=>{
    b.onpointerdown=e=>{
      if (connected || pointer!==null || !e.isPrimary || e.button!==0) return;
      if (from!==null && i!==from) return join();
      pointer=e.pointerId;
      rect=pair.querySelector(".meet-orbit").getBoundingClientRect();
      b.setPointerCapture(pointer);
      source(i);
    };
    b.onpointermove=track;
    b.onpointerup=e=>{track(e); if (pointer===e.pointerId) pointer=null;};
    b.onlostpointercapture=b.onpointercancel=e=>{
      if (pointer===e.pointerId){
        pointer=null;
        if (!connected){stroke=[point(from)];draw();}
      }
    };
    // VoiceOver, клавиатура и два обычных касания дают ту же рыбку.
    b.onclick=()=>{if (connected || pointer!==null) return; if(from===null) source(i); else if(i!==from) join();};
  });
  $("#catchWish").onclick=()=>enterGarden(true);
  $("#stayWish").onclick=()=>enterGarden();
}

// У каждого маршрута свой рекорд. Прежние звёзды и снимки остаются в основных хранилищах.
function keepDuet(key, value){
  const old = S.duet || {};
  const best = k => Number.isSafeInteger(old[k]) && old[k]>0 ? old[k] : 0;
  S.duet = {echo:best("echo"), streak:best("streak"), passes:best("passes"), heart:old.heart===true,
    route:old.route==="echo" || old.route==="streak" ? old.route : null};
  S.duet[key] = Math.max(S.duet[key],value);
  if (key !== "passes") S.duet.route=key;
}

function huntChoice(area){
  const box=document.createElement("div");
  box.className="duet-choice"; box.hidden=true;
  box.setAttribute("role","group");
  box.setAttribute("aria-label","Кому отдать рыбку?");
  box.innerHTML=`<strong>Кому отдать рыбку?</strong>
    <button data-route="echo">Лапуле<small>Ловим вдвоём</small></button>
    <button data-route="streak">Алисе<small>Серия дольше</small></button>
    <i aria-hidden="true"></i>`;
  area.appendChild(box);
  const bar=box.querySelector("i");
  let route="";
  function choose(id){
    if (route) return;
    route=id;
    if (box.contains(document.activeElement)) area.focus({preventScroll:true});
    box.remove();
    haptic(8); snd.collect(true);
  }
  for(const button of box.querySelectorAll("button")){
    const best = S.duet?.[button.dataset.route];
    if (Number.isSafeInteger(best) && best>0){
      const record=document.createElement("small");
      record.textContent="Рекорд "+best;
      button.append(record);
    }
    button.onclick=()=>{
      const id=button.dataset.route;
      choose(id);
      flashBanner(area,id==="echo"?"Рыбка для Лапули":"Рыбка для Алисы",1350);
    };
  }
  return {
    get route(){return route;},
    update(e,arrival){
      if (route || e<arrival-5.5) return;
      if (e>=arrival){choose("echo");return;}
      box.hidden=false;
      bar.style.transform="scaleX("+((arrival-e)/5.5)+")";
    }
  };
}

// Та же золотая рыбка, что родилась на линии между лапками.
function wishSprite(){
  const fish=document.createElement("canvas");
  fish.width=168;fish.height=128;
  const g=fish.getContext("2d");g.scale(2,2);g.translate(6,6);
  const fill=g.createLinearGradient(0,8,0,45);
  fill.addColorStop(0,"#fff9c9");fill.addColorStop(1,"#ffaa46");
  g.fillStyle=fill;g.shadowColor="#ffaa32";g.shadowBlur=14;
  g.fill(new Path2D("M20 24Q7 14 2 15L6 26L2 38Q8 38 20 29 Q44 54 68 26 Q46 0 20 24Z"));
  g.shadowBlur=0;g.fillStyle="#ffbf60";g.fill(new Path2D("M29 17Q30 9 44 6L46 13M34 35Q39 46 49 44L45 38"));
  g.lineWidth=2;g.strokeStyle="#fff9db";g.stroke(new Path2D("M48 17Q41 26 48 35M38 20Q32 26 38 32"));
  g.fillStyle="#522b39";g.beginPath();g.arc(55,24,3,0,Math.PI*2);g.fill();
  return fish;
}

// Неподвижные детали ночного сада перерисовываются только при изменении размера поля.
function huntSky(C){
  const layer=document.createElement("canvas");
  return ()=>{
    if (layer.width===C.cv.width && layer.height===C.cv.height) return layer;
    const w=C.W,h=C.H,g=layer.getContext("2d");
    layer.width=C.cv.width;layer.height=C.cv.height;
    g.scale(C.dpr,C.dpr);
    const x=w*.79, y=h*.185, r=Math.min(w*.084,36);
    const glow=g.createRadialGradient(x,y,0,x,y,r*3.8);
    glow.addColorStop(0,"#ffdfae48");glow.addColorStop(1,"#ffb89000");
    g.fillStyle=glow;g.fillRect(0,0,w,h);
    g.fillStyle="#ffe6bf9e";g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    g.globalCompositeOperation="destination-out";g.beginPath();g.arc(x-r*.43,y-r*.22,r*.91,0,Math.PI*2);g.fill();g.globalCompositeOperation="source-over";
    const base=h-20, horizon=h*.72;
    for(let i=0;i<3;i++){
      g.fillStyle=["#6442689c","#482a56b3","#2c1a42ca"][i];
      g.beginPath();g.moveTo(0,h);
      for(let j=0;j<w+8;j+=6){
        const ridge=horizon-50+i*44+Math.sin(j*.012+i*2)*27+Math.sin(j*.036+i)*6;
        g.lineTo(j,ridge);
      }
      g.lineTo(w,h);g.fill();
    }
    const water=g.createLinearGradient(0,horizon,0,h);
    water.addColorStop(0,"#cf8c9a");water.addColorStop(.4,"#724d77");water.addColorStop(1,"#281c3b");
    g.fillStyle=water;g.fillRect(0,horizon,w,h-horizon);
    const rnd=mulberry32(718);
    for(let i=0;i<82;i++){
      g.fillStyle=i%4?"#f6d2c344":"#fff7dd88";
      g.fillRect(i%2?rnd()*w:x+(rnd()-.5)*68,horizon+2+rnd()*(h-horizon-25),5+17*rnd(),1.1);
    }
    for(let i=0;i<w+40;){
      const size=20+rnd()*24, top=horizon-10-rnd()*22;
      g.fillStyle="#35223f";g.beginPath();g.moveTo(i,top);
      g.lineTo(i+size*.45,top-size*.31);g.lineTo(i+size,top);g.lineTo(i+size,horizon);g.lineTo(i,horizon);g.fill();
      if(rnd()<.6)g.fillRect(i+6,top-12,4,14);
      g.fillStyle="#ffcc86b0";
      for(let j=i+5;j<i+size-4;j+=8)if(rnd()<.55)g.fillRect(j,top+4,3.8,5);
      i+=size;
    }
    g.fillStyle="#2a172e";g.fillRect(0,base,w,20);
    g.fillStyle="#ad7386";g.fillRect(0,base,w,2);
    g.fillStyle="#4a2d49";g.fillRect(0,base+3,w,7);
    for(let i=0;i<w;i+=33){g.fillStyle="#140e236b";g.fillRect(i,base+2,2,9);}
    return layer;
  };
}
