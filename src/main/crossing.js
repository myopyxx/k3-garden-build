// Пока туча закрывает солнце, Алиса повторяет его движение, а мы ведём Лапулю.
// Все времена заданы в секундах эпизода. Никаких фоновых таймеров.
function sunCrossing(area, C){
  const marks = [344, 988, null, null, 1970, 2395].map(x=>({x,shade:0,done:false,got:false}));
  const sides = [0.25, 0.75];
  const trace = duetTrail(), glints = [];
  let phase = -1, pos = .34, first = -1, aim = -1, dwell = 0, facing = 1, total = 0;
  let changeAt = -1, lastLight = -1;
  const lane = document.createElement('div');
  lane.className = "crossing"; lane.hidden = true;
  lane.setAttribute("role","group");
  lane.setAttribute("aria-label","Куда вести Лапулю");
  lane.innerHTML = '<button><span>☾</span>Месяц</button><button><span>☀︎</span>Солнце</button><i></i>';
  const buttons = [...lane.querySelectorAll("button")], bar = lane.querySelector("i");
  buttons.forEach((b,i)=>b.onclick=()=>steer(i));
  area.append(lane);
  function steer(i){
    if (phase!==0 || i===first || marks[3].done) return;
    if (aim!==i) dwell=0;
    aim=i;
    buttons.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));
  }
  function mark(m,ok,t){
    if (m.done) return;
    m.done = true;
    if (!ok) return;
    total++;
    m.got = true;
    lastLight=t;
    haptic(8);
    if(ensureRunning()) voice({f:[392,440,523,587,659,784][total-1],type:"sine",lp:3000,envOpts:{a:.012,d:.38,peak:.075}});
  }
  function step(t,dt,storm,sun){
    if (storm<0){
      trace.sample(t,sun,0,true);
      return null;
    }
    if (phase<0){
      phase=0;
      lane.hidden=false;
      flashBanner(area,"Алиса ведёт солнце. Выбери отражение для Лапули",3400);
    }
    if (phase===0){
      bar.style.transform="scaleX("+Math.max(0,1-storm/6)+")";
      const to = aim<0 ? .50 : sides[aim];
      if (Math.abs(to-pos)>.01) facing=to<pos?-1:1;
      pos += Math.sign(to-pos)*Math.min(Math.abs(to-pos),dt*.86);
      if (!marks[3].done && aim>=0 && aim!==first && Math.abs(pos-to)<.045){
        dwell+=dt;
        if (dwell>=.42){
          const second = first>=0;
          mark(marks[second?3:2],true,t);
          buttons[aim].querySelector("span").textContent="✓";
          buttons[aim].disabled=true;
          dwell=0;
          if (!second){
            first=aim;
            flashBanner(area,first===0?"Теперь к солнцу →":"← Теперь к месяцу",2700);
          } else {
            changeAt=storm+1.15;
            flashBanner(area,"Оба отражения с нами!",1100);
          }
        }
      }
      if (storm>=6 || (changeAt>0 && storm>=changeAt)){
        phase=1;
        if (lane.contains(document.activeElement)) area.focus({preventScroll:true});
        lane.hidden=true;
        for(const m of marks.slice(2,4)) m.done=true;
        flashBanner(area,"← Снова веди солнце влево",2300);
      } else {
        // Сначала видим прежний ход солнца, затем Алиса повторяет переход Лапули.
        trace.sample(t,1-pos,0,true);
        const back = trace.at(t-2);
        return back ? back.x : sun;
      }
    }
    pos+=(.34-pos)*Math.min(1,dt*6);
    facing=1;
    return null;
  }
  function shade(x,dt,t,protectedNow,angle){
    for (const m of marks){
      if(m.x===null || m.done || x<m.x-64) continue;
      if (protectedNow) m.shade+=dt;
      if (x>=m.x) mark(m,m.shade>=.55,t);
    }
    // На открытку идут лишь 24 значения света, упавшего на правую сторону тропы.
    if (glints.length<24 && x>=-70+2650*glints.length/24)
      glints.push(Math.round(7.5*(1+Math.cos(angle))));
  }
  function draw(camX,ground,storm){
    const {W,g}=C;
    g.save();
    for(const m of marks){
      if (m.x===null) continue;
      const x=m.x-camX;
      if (x < -32 || x>W+32) continue;
      const y=ground-23, r=13;
      g.beginPath();g.arc(x,y,r,0,Math.PI*2);
      g.fillStyle="#21162fdd";g.fill();
      g.strokeStyle=m.done&&!m.got?"#c1929a":"#ffdc90";g.lineWidth=1.5;g.stroke();
      g.fillStyle="#ffedbc";g.font="bold 17px system-ui";g.textAlign="center";g.textBaseline="middle";
      g.fillText(m.got?"✓":m.done?"·":"✦",x,y);
      if (!m.done && m.shade>0){
        g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.arc(x,y,r+3,-Math.PI/2,Math.min(1,m.shade/.55)*Math.PI*2-Math.PI/2);g.stroke();
      }
    }
    if (phase===0){
      // Два отражения остаются над кнопками при изменении высоты Safari.
      for(let i=0;i<2;++i){
        const x=W*sides[i], y=ground+10;
        g.fillStyle=i?"#ffcf83":"#b9dfff";
        for(let j=0;j<4;j++){
          g.globalAlpha=.7-j*.14;
          g.beginPath();g.ellipse(x,y+j*4,40-j*7+(reduced()?0:3*Math.sin(storm*4+j)),2.8,0,0,2*Math.PI);g.fill();
        }
        g.globalAlpha=1;
        g.fillStyle=i?"#ffe09b":"#c5edff";g.shadowBlur=15;g.shadowColor=g.fillStyle;
        g.font="bold 29px system-ui";g.textAlign="center";
        g.fillText(i===first || marks[3].got ? "✦" : i?"☀︎":"☾",x,ground-74);
        g.shadowBlur=0;
        if(aim===i && dwell){
          g.strokeStyle="#fff2b0";g.lineWidth=3;g.beginPath();
          g.arc(x,ground-84,22,-Math.PI/2,dwell/.42*Math.PI*2-Math.PI/2);g.stroke();
        }
      }
    }
    // Виден каждый пройденный участок, даже если экран без звука.
    const y=Math.min(94,ground*.26), half=66;
    g.translate(W/2,y);
    g.fillStyle="#241831eb";g.beginPath();rrect(g,-half,-14,half*2,28,14);g.fill();
    marks.forEach((m,i)=>{
      const x=(i-2.5)*20;
      g.strokeStyle=m.done&&!m.got?"#e8acb6":"#ffe6b4";g.lineWidth=1.4;
      if(m.got){
        g.fillStyle="#ffdf91";g.font="bold 17px system-ui";g.textAlign="center";g.textBaseline="middle";
        g.fillText("✦",x,.5);
      }else{
        g.beginPath();
        if (m.done){g.moveTo(x-3,0);g.lineTo(x+3,0);}
        else g.arc(x,0,3.8,0,Math.PI*2);
        g.stroke();
      }
    });
    g.restore();
  }
  return {
    step,shade,steer,draw,
    get active(){return phase===0;},get pos(){return pos;},get facing(){return facing;},
    get count(){return total;},get first(){return first;},get both(){return marks[3].got;},
    get glow(){return lastLight;},get glints(){return glints;}
  };
}
