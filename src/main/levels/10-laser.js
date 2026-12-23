/* ---------- 10: лазерная точка (ивент «Ссора», начало) ---------- */
const LASER_NEED = 3;
function lvlLaser(area, done){
  const C = setupCanvas(area), {cv, g} = C;
  const DUR = 40, PH = [6, 20, 30], GOLD_AT = [13, 25, 35];
  let goldIndex = 0, goldUntil = 0, catches = 0;
  const trail=duetTrail(), DELAY=.8, PASS_WINDOW=2.2;
  const glints=[];
  let previous="", lastCatch=-10, passes=0, directions=0, echo=null, echoOff=0, heart=null;
  let warned=false, fingerId=null;
  const traceAt = tm => {
    const p=trail.at(tm);
    return p && {x:p.x*C.W,y:p.y*C.H,stroke:p.stroke};
  };
  let t = 0, last = 0, raf, alive = false, ended = false, A = 0, Lp = 0, phase = 0, updT = 0;
  const mk = (c, x, y, ang) => ({c, x, y, vx:0, vy:0, ang, cd:0, bored:0, pounce:0, pvx:0, pvy:0, sq:0, joy:0});
  const cats = {a: mk(CONFIG.alisa, 0, 0, -Math.PI/2), l: mk(CONFIG.lapula, 0, 0, Math.PI/2)};
  const dot = {x:0, y:0, on:false, off:0, sp:0, px:0, py:0};
  const M = 26, bound = o => { o.x = Math.max(M, Math.min(C.W - M, o.x)); o.y = Math.max(M + 40, Math.min(C.H - M, o.y)); };
  const reset = () => { cats.a.x = C.W*.3; cats.a.y = C.H*.66; cats.l.x = C.W*.7; cats.l.y = C.H*.34; };
  reset();
  const floor = document.createElement("canvas");
  const scriptFont = getComputedStyle(document.documentElement).getPropertyValue("--script");
  let floorWidth = 0, floorHeight = 0, floorDpr = 0;
  function buildFloor(){
    const dpr = Math.min(2, devicePixelRatio||1);
    if (floorWidth === C.W && floorHeight === C.H && floorDpr === dpr) return;
    floorWidth = C.W; floorHeight = C.H; floorDpr = dpr;
    floor.width = Math.round(C.W*dpr); floor.height = Math.round(C.H*dpr);
    const f = floor.getContext("2d"); f.setTransform(dpr,0,0,dpr,0,0);
    const bg = f.createLinearGradient(0, 0, 0, C.H); bg.addColorStop(0, "#33201f"); bg.addColorStop(1, "#1d1114"); f.fillStyle = bg; f.fillRect(0, 0, C.W, C.H);
    for (let y = 0, row = 0; y < C.H; y += 24, row++){ f.fillStyle = row % 2 ? "rgba(255,220,190,.045)" : "rgba(0,0,0,.08)"; f.fillRect(0, y, C.W, 24);
      f.fillStyle = "rgba(0,0,0,.3)"; f.fillRect(0, y, C.W, 1); for (let x = (row % 3)*47; x < C.W; x += 140) f.fillRect(x, y, 1, 24); }
    const mg = f.createLinearGradient(0, 0, C.W*.8, C.H*.7); mg.addColorStop(0, "rgba(160,180,255,.16)"); mg.addColorStop(1, "rgba(160,180,255,0)");
    f.fillStyle = mg; f.beginPath(); f.moveTo(C.W*.05, 40); f.lineTo(C.W*.45, 40); f.lineTo(C.W*.85, C.H*.75); f.lineTo(C.W*.3, C.H*.8); f.fill();
    const rx = C.W/2, ry = C.H*.52, rr = Math.min(C.W, C.H)*.3;
    f.fillStyle = "rgba(110,18,36,.55)"; f.beginPath(); f.ellipse(rx, ry, rr, rr*.78, 0, 0, 7); f.fill();
    f.strokeStyle = "rgba(245,200,76,.25)"; f.lineWidth = 2; f.beginPath(); f.ellipse(rx, ry, rr*.86, rr*.66, 0, 0, 7); f.stroke();
    f.beginPath(); f.ellipse(rx, ry, rr*.5, rr*.38, 0, 0, 7); f.stroke();
    const v = f.createRadialGradient(C.W/2, C.H/2, Math.min(C.W, C.H)*.3, C.W/2, C.H/2, Math.max(C.W, C.H)*.75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); f.fillStyle = v; f.fillRect(0, 0, C.W, C.H);
  }
  const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top - (e.pointerType==="touch"?56:0)]; };
  let finger = null;
  C.layout=old=>{
    const sx=C.W/old.W, sy=C.H/old.H;
    for(const o of [cats.a,cats.l,dot]){o.x*=sx; o.y*=sy; bound(o);}
    dot.px=dot.x; dot.py=dot.y;
    if(finger){finger[0]*=sx;finger[1]*=sy;}
    if(echo) echo=traceAt(t-DELAY);
    if(heart){ heart.x*=sx; heart.y*=sy; }
    draw();
  };
  fieldKey(area,key=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];
    if(!d && key!==" " && key!=="Enter") return false;
    if(!d && finger){finger=null;dot.on=false;return;}
    if(!finger) finger=[C.W/2,C.H/2];
    dot.on=true;
    if(d){
      finger[0]=Math.max(M,Math.min(C.W-M,finger[0]+d[0]*C.W*.028));
      finger[1]=Math.max(40+M,Math.min(C.H-M,finger[1]+d[1]*C.H*.04));
    }
  });
  cv.addEventListener("pointerdown", e => { if (!alive || fingerId!==null) return; fingerId=e.pointerId; finger = loc(e); dot.on = true; dot.x = finger[0]; dot.y = finger[1]; dot.px = dot.x; dot.py = dot.y; try { cv.setPointerCapture(e.pointerId); } catch(_){} });
  cv.addEventListener("pointermove", e => { if (e.pointerId===fingerId) finger = loc(e); });
  const up = e => {
    if (fingerId!==e.pointerId) return;
    fingerId=null; finger=null; dot.on=false;
    trail.sample(t,0,0,false);
  };
  cv.addEventListener("lostpointercapture",up);
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  const hint = document.createElement("div"); hint.className = "ghint"; hint.textContent = gardenLayout.matches ? "Веди точку мышью с зажатой кнопкой или стрелками" : "Веди точку перед Алисой"; area.appendChild(hint);
  const upd = () => stat("🐾", catches < LASER_NEED ? catches + "/" + LASER_NEED : catches, "⇄", passes, "⏱️", Math.ceil(Math.max(0, DUR - t)));
  upd();
  const vis = () => dot.on && dot.off <= 0;
  const steer = (o, tx, ty, maxv, acc, dt) => { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy) || 1; const dvx = dx/d*maxv - o.vx, dvy = dy/d*maxv - o.vy, dl = Math.hypot(dvx, dvy) || 1, k = Math.min(1, acc*dt/dl); o.vx += dvx*k; o.vy += dvy*k; };
  const brake = (o, k, dt) => { const f = Math.pow(k, dt*60); o.vx *= f; o.vy *= f; };
  function caught(who, target){
    const gold = t < goldUntil, mult = (phase === 3 ? 2 : 1) + (gold ? 1 : 0), o=cats[who];
    const pass=previous && who!==previous && t-lastCatch<=PASS_WINDOW;
    if (pass){
      passes++;
      directions |= who==="l" ? 1 : 2;
      if (ensureRunning()) voice({type:"sine",f:who==="l"?659:784,send:.24,envOpts:{a:.01,d:.3,peak:.08}});
    }
    previous=who; lastCatch=t;
    if (who==="a"){ catches++; A+=mult; snd.combo(); }
    else { Lp+=mult; snd.land(.6); }
    if (gold){ goldUntil=0; snd.collect(true); }
    haptic(pass?15:7);
    if (!reduced()){
      const rect=cv.getBoundingClientRect();
      FX.burst(rect.left+target.x,rect.top+target.y,{emojis:pass?["✨","💗"]:["🐾"],n:pass?5:3,size:[12,18],grav:96});
    }
    o.reward=pass?"⇄ "+passes:"+"+mult;
    o.cd=.65; o.joy=.6; o.sq=1;
    if (target===dot) dot.off=.48;
    else echoOff=.48;
    // Одна поимка за такт. Второй огонёк не гаснет при передаче.
    const other=cats[who==="a"?"l":"a"];
    other.cd=Math.max(other.cd,.28);
    upd();
  }
  function drawTrace(){
    if (phase<2) return;
    g.save();
    // Отпускание пальца разрывает линию. После ресайза точки остаются на своих долях поля.
    let prev=null;
    for(let i=40;i>=0;i--){
      const p=traceAt(t-i*.05);
      if (p && prev && prev.stroke===p.stroke){
        g.strokeStyle=i>16?"#ffd896":"#ff93a1";
        g.lineWidth=i===16?4:2.4;
        g.globalAlpha=.72-i*.013;g.lineCap="round";
        g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(p.x,p.y);g.stroke();
      }
      prev=p;
    }
    g.globalAlpha=1;
    if(echo){
      if(echoOff<=0) goldDot(echo.x,echo.y);
      else g.globalAlpha=.5;
      g.strokeStyle="#ffe399";g.lineWidth=1.5;
      g.beginPath();g.arc(echo.x,echo.y,12,0,2*Math.PI);g.stroke();
    }
    g.restore();
  }
  function drawLink(){
    const age=t-lastCatch;
    if(phase===0 || age>PASS_WINDOW) return;
    const a=cats.a,l=cats.l,c=previous==="a"?l:a;
    g.save();
    g.beginPath();g.arc(c.x,c.y,39,-Math.PI/2,Math.PI*(1.5-2*age/PASS_WINDOW));
    g.strokeStyle="#ffe298ba";g.lineWidth=2;g.stroke();
    if (passes && age<.5 && !reduced()){
      g.beginPath();g.moveTo(a.x,a.y);
      g.quadraticCurveTo((a.x+l.x)/2,(a.y+l.y)/2-36,l.x,l.y);
      g.globalAlpha=.9-age*1.7;g.stroke();
    }
    g.restore();
  }
  const redDot = levelGlow(g,0,22,"rgba(255,40,60,.95)",true);
  const goldDot = levelGlow(g,0,22,"#ffd05a",true);
  function drawCatTop(o, name, sleeping){
    const sp = Math.hypot(o.vx,o.vy), sprite = levelCats[o.c.id];
    if (sp > 20) o.ang = Math.atan2(o.vy, o.vx);
    g.save(); g.translate(o.x, o.y); g.scale(1.25, 1.25);
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(4, 6, 28, 20, 0, 0, 7); g.fill();
    if (sleeping){
      sprite.paint(g,"nap");
      g.restore(); g.font = "400 21px " + scriptFont; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.6)"; g.fillText(name, o.x, o.y + 44); return;
    }
    g.rotate(o.ang);
    const st = 1 + o.sq*.18 + Math.min(.12, sp/2600), sw = 1/(1 + o.sq*.12);
    g.scale(st, sw);
    const wag = Math.sin(t*(sp > 60 ? 14 : 4))*.5;
    g.save(); g.translate(-18,0); g.rotate(-wag);
    sprite.paint(g,"wag"); g.restore();
    const step = Math.min(1,sp/120)*Math.sin(t*18)*4;
    for (let side=-1;side<=1;side+=2){
      sprite.paint(g,"foot",13+step*side,side*10);
      sprite.paint(g,"foot",-14-step*side,side*9);
    }
    sprite.paint(g,"spine");
    sprite.paint(g,"top",19,0);
    g.restore();
    // Учитываем и вытяжение при рывке, и направление носа. Подпись не закрывает глаза.
    const along = Math.sin(o.ang)*st;
    const bottom = 1.25*Math.max(20,19*along+18*st,-18*along-25*Math.sin(o.ang-wag)*st+4);
    const x=Math.max(38,Math.min(C.W-38,o.x)), other=o===cats.a?cats.l:cats.a;
    const clear=y=>y>=132 && y<C.H-6 && Math.hypot(x-other.x,y-other.y)>65 &&
      (!echo || Math.hypot(x-echo.x,y-echo.y)>37) && (!dot.on || Math.hypot(x-dot.x,y-dot.y)>37);
    let y=o.y+bottom+21;
    if(!clear(y)) y=o.y-73;
    if(!clear(y)) return;
    g.save();
    g.font=o.joy>0 ? "600 15px Unbounded, sans-serif" : "400 21px "+scriptFont;
    g.textAlign="center";g.fillStyle=o.joy>0?"#ffe09a":"#fff2e4";
    const txt = o.joy>0?o.reward:name;
    g.lineWidth=3;g.lineJoin="round";g.strokeStyle="rgba(20,11,24,.75)";g.strokeText(txt,x,y);
    g.fillText(txt,x,y);
    g.restore();
  }
  function draw(){
    buildFloor();
    g.drawImage(floor, 0, 0, C.W, C.H);
    drawTrace(); drawLink();
    const sleeping = phase === 0;
    drawCatTop(cats.l, CONFIG.lapula.name, sleeping);
    drawCatTop(cats.a, CONFIG.alisa.name, false);
    if (sleeping){ g.font = "600 13px Unbounded, sans-serif"; g.fillStyle = "rgba(255,255,255,.55)"; g.textAlign = "left"; const z = (t*1.2) % 1;
      g.globalAlpha = 1 - z; g.fillText("z", cats.l.x + 18 + z*10, cats.l.y - 22 - z*18); g.globalAlpha = 1; }
    if (vis()){
      (t < goldUntil ? goldDot : redDot)(dot.x,dot.y);
    } else if (dot.off > 0){ g.strokeStyle = `rgba(255,60,80,${dot.off})`; g.lineWidth = 2; g.beginPath(); g.arc(dot.x, dot.y, 26*(1.4 - dot.off), 0, 7); g.stroke(); }
    if (heart && t-heart.t<2){
      g.save();g.fillStyle="#ffbbc0";g.font="bold 38px system-ui";g.textAlign="center";
      g.fillText("♥",heart.x,heart.y-(reduced()?0:14*(t-heart.t)));g.restore();
    }
    // табло
    const cx = C.W/2, y0 = 90;
    g.textAlign = "center"; g.textBaseline = "middle";
    const tally=A + " : " + Lp;
    g.font = "600 26px Unbounded, sans-serif"; g.fillStyle = "#fff"; g.fillText(tally, cx, y0);
    const offset=g.measureText(tally).width/2+14;
    g.font = "400 22px " + scriptFont;
    g.fillStyle = "rgba(255,255,255,.9)"; g.textAlign = "right"; g.fillText(CONFIG.alisa.name, cx - offset, y0 + 2); g.textAlign = "left"; g.fillText(CONFIG.lapula.name, cx + offset, y0 + 2);
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    if (phase === 3){ g.font = "600 11px Unbounded, sans-serif"; g.fillStyle = "#f5c84c"; g.textAlign = "center"; g.fillText("×2", cx, y0 + 26); g.textAlign = "left"; }
  }
  function frame(now){ try { frameBody(now); } catch(err){ console.warn(err); if (!ended) raf = levelTime.frame(frame); } }
  function frameBody(now){
    const dt = Math.min(.04, (now - last)/1000); last = now;
    if (alive){
      t += dt;
      if (t>=5 && hint.isConnected){
        if (t>=5.9 || reduced()) hint.remove();
        else hint.style.opacity=String((5.9-t)/.9);
      }
      const np = t < PH[0] ? 0 : t < PH[1] ? 1 : t < PH[2] ? 2 : 3;
      if (!warned && t>=PH[1]-1.6){
        warned=true;
        flashBanner(area,"Сейчас Лапуля побежит по твоему следу",1450);
      }
      if (np !== phase){ phase = np; snd.collect(true);
        flashBanner(area, ["", "Замри рядом с Лапулей и передай ей точку", "Веди дугу. Лапуля ловит золотой след", "Сведи огоньки в сердце. Очки ×2"][phase],3100);
        if (phase === 1){ cats.l.sq = 1; } }
      if (goldIndex < GOLD_AT.length && t >= GOLD_AT[goldIndex]){
        goldIndex++; goldUntil = t + 3; flashBanner(area, "Золотая точка даёт ещё одно очко",1900); snd.collect(true);
      }
      if (finger){ const nx = Math.max(M, Math.min(C.W - M, finger[0])), ny = Math.max(M + 40, Math.min(C.H - M, finger[1])); dot.x = nx; dot.y = ny; }
      const ins = Math.hypot(dot.x - dot.px, dot.y - dot.py)/Math.max(dt, .001); dot.sp = dot.sp*.8 + ins*.2; dot.px = dot.x; dot.py = dot.y;
      if (dot.off > 0) dot.off -= dt;
      echoOff=Math.max(0,echoOff-dt);
      trail.sample(t,dot.x/C.W,dot.y/C.H,dot.on);
      echo=phase>=2 ? traceAt(t-DELAY) : null;
      if(phase===3 && !heart && passes>0 && echo && dot.on &&
         Math.hypot(dot.x-echo.x,dot.y-echo.y)<=48){
        const mid=traceAt(t-DELAY/2);
        if (mid && mid.stroke===echo.stroke && mid.stroke===trail.at(t)?.stroke && Math.hypot(dot.x-mid.x,dot.y-mid.y)>70){
          heart={x:dot.x,y:dot.y,t};snd.collect(true);haptic(16);
          flashBanner(area,"Получилось сердце!",1800);
        }
      }
      const a = cats.a, l = cats.l;
      // Алиса: бежит за убегающей точкой, скучает от замершей
      a.cd -= dt; a.sq = Math.max(0, a.sq - dt*4); a.joy = Math.max(0, a.joy - dt);
      if (vis() && a.cd <= 0){
        a.bored = dot.sp > 45 ? 0 : a.bored + dt;
        if (a.bored < 1.3) steer(a, dot.x, dot.y, 320 + phase*17, 1220, dt); else brake(a, .9, dt);
      } else brake(a, .88, dt);
      a.x += a.vx*dt; a.y += a.vy*dt; bound(a);
      // Лапуля
      l.cd -= dt; l.sq = Math.max(0, l.sq - dt*4); l.joy = Math.max(0, l.joy - dt);
      if (phase === 0){ l.vx = l.vy = 0; }
      else if (phase>=2){
        l.pounce=0;
        if (echo && l.cd<=0) steer(l,echo.x,echo.y,phase===3?346:308,1300,dt);
        else brake(l,.88,dt);
      }
      else if (l.pounce > 0){ l.pounce -= dt; l.x += l.pvx*dt; l.y += l.pvy*dt; l.vx = l.pvx; l.vy = l.pvy; if (l.pounce <= 0){ l.cd = .8; l.vx *= .2; l.vy *= .2; } }
      else if (vis() && l.cd <= 0){
        const d = Math.hypot(dot.x - l.x, dot.y - l.y);
        steer(l, dot.x, dot.y, 155, 650, dt);
        if (dot.sp < 70 && d < 150 && d > 30){ const k = 560/d; l.pounce = .3; l.pvx = (dot.x - l.x)*k; l.pvy = (dot.y - l.y)*k; l.sq = 1; if (ensureRunning()) noise({type:"bandpass", freq:1400, Q:1, envOpts:{a:.005, d:.08, peak:.05}}); }
      } else brake(l, .9, dt);
      if (l.pounce <= 0){ l.x += l.vx*dt; l.y += l.vy*dt; }
      bound(l);
      // не налезают друг на друга
      const sx = l.x - a.x, sy = l.y - a.y, sd = Math.hypot(sx, sy);
      if (glints.length<24 && t>=(glints.length+1)*DUR/24)
        glints.push(Math.round(15*(1-Math.min(1,sd/Math.min(C.W,C.H)))));
      if (sd < 70){
        const push = (70 - sd)/2, ux = sd ? sx/sd : 1, uy = sd ? sy/sd : 0;
        a.x -= ux*push; a.y -= uy*push; l.x += ux*push; l.y += uy*push;
        bound(a); bound(l);
      }
      // поимка
      if (vis()){
        const da = Math.hypot(dot.x - a.x - Math.cos(a.ang)*18, dot.y - a.y - Math.sin(a.ang)*18), sa = Math.hypot(a.vx, a.vy);
        const dl = Math.hypot(dot.x - l.x - Math.cos(l.ang)*18, dot.y - l.y - Math.sin(l.ang)*18), sl = Math.hypot(l.vx, l.vy);
        if (a.cd <= 0 && da < 24 && sa > 110 && a.bored<1.3) caught("a",dot);
        else if (phase===1 && l.cd <= 0 && dl<30 && sl>70) caught("l",dot);
      }
      if (echo && echoOff<=0 && l.cd<=0){
        const back=traceAt(t-DELAY-.20);
        const moving=back && back.stroke===echo.stroke && Math.hypot(back.x-echo.x,back.y-echo.y)>5;
        if (moving && Math.hypot(echo.x-l.x-Math.cos(l.ang)*18,echo.y-l.y-Math.sin(l.ang)*18)<29)
          caught("l",echo);
      }
      updT -= dt; if (updT <= 0){ upd(); updT = .25; }
      if (t >= DUR) return end();
    }
    draw();
    if (!ended) raf = levelTime.frame(frame);
  }
  function end(){
    if (ended) return; ended = true; alive = false; levelTime.cancel(raf); upd(); draw();
    // Золотая точка и финальный множитель дают очки, но только одну поимку.
    const st = catches<LASER_NEED ? 0 : catches>=8 && passes>=3 && directions===3 ? 3 : catches>=6 && passes ? 2 : 1;
    const txt = `Алиса поймала точку ${catches} ${plural(catches,"раз","раза","раз")}. Передач — ${passes}.` + (heart?" Вместе зажгли сердце!":"");
    levelTime.delay(() => {
      if (st){
        keepDuet("passes",passes);
        if (heart) S.duet.heart=true;
        area.keepsake={id:heart?"heart":"loop",light:glints,score:passes};
      }
      area.remark=heart ? "У нас получилось сердце!" : passes ? "Передали огонёк "+passes+" "+plural(passes,"раз","раза","раз")+"!" : catches ? "Я поймала точку!" : "Точка ускользнула…";
      done(st,txt);
    },500);
  }
  area.__laser = { cats, dot, C, get t(){ return t; }, get phase(){ return phase; }, get alive(){ return alive; }, get score(){ return [A, Lp]; }, get duet(){return {catches, passes, directions, echo, heart};} };
  raf = levelTime.frame(tt => { last = tt; frame(tt); });
  intro(area, LEVELS[9], "Веди свет перед Алисой. Дай ей поймать его трижды. Для передачи смени кошку за 2,2 секунды. Когда свет раздвоится, Лапуля побежит по твоему следу.", () => {
    alive = true;
  });
  return () => { alive = false; ended = true; levelTime.cancel(raf); };
}

