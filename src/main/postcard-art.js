// Открытка 9:16. Рисуем только сцену и свет — без снимков, текста дневника и элементов интерфейса.
function drawPostcard(canvas,record,kind,morning){
  const g=canvas.getContext("2d"), rnd=mulberry32(21001+kind.level);
  const day=morning, park=kind.level===9, river=kind.level===7;
  const colors=day ?
    ["#705489","#ad7497","#e8a08d","#ffdfad","#eab886"] :
    river ? ["#111934","#233761","#446285","#a08093","#ffc48e"] :
    park ? ["#16132e","#3b2357","#714475","#c27388","#ffcca2"] :
    ["#130e28","#31224c","#753c64","#c36b81","#ffb984"];
  const star=day?"#fffce0":"#ffe6a5";
  const shadow=day?"#59334c":"#211632", roof=day?"#86516a":"#36213d";
  const script=getComputedStyle(document.documentElement).getPropertyValue("--script");
  g.save();g.setTransform(3,0,0,3,0,0);
  function path(d,fill,stroke,width=1){
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
  }
  function dot(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function glow(x,y,r,c){
    const gl=g.createRadialGradient(x,y,0,x,y,r);
    gl.addColorStop(0,c);gl.addColorStop(1,c.slice(0,7)+"00");
    g.fillStyle=gl;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function sparkle(x,y,r,c){
    g.save();g.translate(x,y);g.scale(r,r);
    path("M0 -1Q.08 -.08 .78 0Q.08 .08 0 1Q-.08 .08 -.78 0Q-.08 -.08 0 -1",c);g.restore();
  }
  function gradient(y,h,stops){
    const f=g.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s));return f;
  }
  function villa(x,y,w,h,body){
    g.save();g.translate(x,y);
    g.fillStyle=body;g.fillRect(0,-h,w,h+1);
    path("M-3 "+(-h)+"L"+w*.5+" "+(-h-w*.4)+"L"+(w+3)+" "+(-h)+"Z",body);
    g.fillRect(w*.72,-h-w*.37,w*.10,w*.34);
    for(let i=4;i<w-3;i+=8)for(let j=7;j<h;j+=11){
      g.fillStyle=rnd()>.46 ? "#ffe0a2ce":"#21132c69";
      g.fillRect(i,-j,3,5);
    }
    g.restore();
  }
  g.fillStyle=gradient(0,382,colors);g.fillRect(0,0,360,640);
  // Слой дальней дымки, тонкие облака, блики рассвета.
  const sunX=river?257:76;
  glow(sunX,305,146,day?"#ffe68ca0":"#ffd08d50");
  dot(sunX,305,day?29:19,day?"#fff1c1":"#ffdeb4");
  for(let j=0;j<21;j++){
    const x=rnd()*420-30,y=254+rnd()*90;
    g.beginPath();g.ellipse(x,y,25+rnd()*78,1+rnd()*3,-.05,0,Math.PI*2);g.fillStyle="#fff5c91d";g.fill();
  }
  for(let j=0;j<148;j++){
    const x=12+rnd()*336,y=15+rnd()*290;
    if(y<110 && x>46 && x<314) continue;
    if(j%13===0)sparkle(x,y,2+rnd()*4,"#fff9c6c4");
    else dot(x,y,.37+.76*rnd(),day?"#fff5cf88":"#ffe7c2ac");
  }
  for(let i=0;i<3;i++){
    const y=317+i*19;
    g.beginPath();g.moveTo(0,430);
    for(let x=0;x<=366;x+=3) g.lineTo(x,y+14*Math.sin(x/46+2*i)+8*Math.sin(x/31+i)+2*Math.sin(x/6+i)-Math.abs(180-x)*.14);
    g.lineTo(360,430);g.closePath();g.fillStyle=[colors[1]+"66",colors[1]+"ac",roof][i];g.fill();
  }
  if(park){
    // Набережная и колесо из «Длинной выдержки».
    g.save();g.translate(261,317);
    path("M-19 53L0 0L19 53M-12 33H12",null,shadow,3);
    for(let i=0;i<16;i++){
      g.rotate(Math.PI/8);
      path("M0 0V-56",null,shadow,1);
      dot(0,-56,4.2,shadow);dot(0,-56,2,star);glow(0,-56,8,"#ffca698f");
    }
    for(const radius of [10,49,54]){
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);
      g.strokeStyle=shadow;g.lineWidth=1.6;g.stroke();
    }
    dot(0,0,3,star);g.restore();
  }
  if(river){
    for(let i=0;i<38;i++){
      const x=rnd()*360,y=373+rnd()*10,h=14+Math.abs(180-x)*rnd()*.46;
      path("M"+(x-8)+" "+y+" Q"+x+" "+(y-h*1.35)+" "+(x+6)+" "+y,shadow);
    }
    // Берег и арки, под которыми Лапуля меняет сторону.
    g.fillStyle=gradient(368,164,[colors[3],colors[2],shadow]);g.fillRect(0,368,360,164);
    path("M0 351Q180 326 360 351V387H317C313 337 228 339 221 387H148C141 339 55 337 48 387H0Z",shadow);
    path("M0 350Q180 325 360 350",null,star,1.8);
    for(let i=0;i<122;i++){
      g.fillStyle=i%3?"#ffedcd56":"#34132e3b";
      g.fillRect(rnd()*360,376+rnd()*136,rnd()*17+3,rnd()*1.7+.3);
    }
    for(const x of [25,172,332]){
      const y=x===172?338:347;
      g.fillStyle=shadow;g.fillRect(x,y-20,2,21);dot(x+1,y-20,4,star);glow(x,y-20,24,"#ffb25baa");
    }
  }else{
    for(let x=-6;x<366;){
      const w=17+rnd()*21;
      villa(x,398,w,19+rnd()*(park?23:48),shadow);x+=w;
    }
    if(park){
      g.fillStyle=gradient(395,124,[colors[2],roof,shadow]);g.fillRect(0,395,360,124);
      for(let j=0;j<142;j++){
        g.fillStyle=j%4?"#ffe5ab65":"#ffe5abac";g.fillRect(rnd()*360,397+rnd()*85,3+rnd()*15,1);
      }
    }else{
      villa(235,399,47,83,shadow);
      path("M230 316L258 265L287 316Z",shadow);
      dot(258,326,10,star);
      path("M258 319V326L263 328",null,shadow,1.5);
      g.fillStyle=gradient(396,85,[roof,shadow]);g.fillRect(0,396,360,85);
      for(let x=-22;x<365;x+=64) villa(x,490,62,54+rnd()*46,roof);
    }
  }
  // Низкие фонари и тёплая черепица объединяют три разных места.
  g.fillStyle=gradient(474,166,[roof,shadow,"#170e24"]);g.fillRect(0,474,360,166);
  for(let j=0;j<3;j++){
    const y=477+j*12;
    g.fillStyle="#ffddb333";g.fillRect(0,y,360,1);
    g.fillStyle="#190c2360";
    for(let x=-40+(j%2)*18;x<360;x+=36) g.fillRect(x,y,1,11);
  }
  for(const x of [26,334]){
    g.fillStyle=shadow;g.fillRect(x-4,442,8,33);
    dot(x,441,8,"#ffe8ac");glow(x,441,38,"#ffbd67ab");
  }
  for(const [x,cat,side] of [[121,CONFIG.lapula,-1],[237,CONFIG.alisa,1]]){
    g.save();g.translate(x,476);
    g.fillStyle="#170c24aa";g.beginPath();g.ellipse(0,1,47,6,0,0,Math.PI*2);g.fill();
    g.scale(1.34,1.34);
    drawSeated(g,cat,side,-side*.65);g.restore();
  }
  // Для свечения на отпечатке используем дискретные показания уровня.
  g.save();g.translate(180,199);g.scale(1.48,1.48);
  const curve=document.createElementNS("http://www.w3.org/2000/svg","path");
  curve.setAttribute("d",kind.path);
  const length=curve.getTotalLength();
  g.lineJoin="round";g.lineCap="round";
  path(kind.path,null,day?"#763152a6":"#ffffd962",day?2.8:2.4);
  path(kind.path,null,"#fff8dd",.95);
  if(kind.id==="cat") path("M-36 0L-26 -3M26 -3L36 0M-4 9L0 12L4 9M-34 12L-69 7M-34 18L-65 22M34 12L69 7M34 18L65 22",null,star,1.2);
  if(kind.id==="sun") for(let i=0;i<6;i++) sparkle(-60+i*20,24+6*Math.sin(i),4,star);
  for(const [i,v] of record.light.entries()){
    const pt=curve.getPointAtLength(length*i/24), k=v/15;
    glow(pt.x,pt.y,6+9*k,day?"#fff6b873":"#ffb349b0");
    if(day)dot(pt.x,pt.y,1.9+1.4*k,"#92435fc2");
    if (i%4===0) sparkle(pt.x,pt.y,4+4*k,star);
    dot(pt.x,pt.y,1.3+1.4*k,"#fffdee");
  }
  g.restore();
  if(record.weather){
    for(let i=0;i<68;i++){
      const x=15+rnd()*329,y=98+rnd()*394;
      if(record.weather==="snow")dot(x,y,.6+rnd()*1.6,"#fff9ed9e");
      else path("M"+x+" "+y+"l-2 7",null,"#f1f3ff70",.8);
    }
  }
  // Парные ветви на полях, золотой кант и подпись.
  for(const right of [false,true]){
    g.save();
    if(right){g.translate(360,0);g.scale(-1,1);}
    path("M0 529Q22 499 13 405M12 459Q26 440 50 435",null,shadow,2);
    for(let i=0;i<11;i++){
      const x=i<7?12:14+(i-7)*9,y=i<7?415+i*12:457-(i-7)*6;
      g.save();g.translate(x,y);g.rotate(i%2?-.7:.68);path("M0 1Q-10 -8 0 -21 Q9 -10 0 1",shadow);g.restore();
    }
    g.restore();
  }
  g.strokeStyle="#ffe8b688";g.lineWidth=.85;g.beginPath();rrect(g,10,10,340,620,19);g.stroke();
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle="#fff5dc";g.shadowColor="#260f35";g.shadowBlur=12;
  g.font="400 46px "+script;g.fillText(kind.title,180,69,301);
  g.shadowBlur=0;
  sparkle(180,536,9,"#ffe4ae");
  path("M106 536H163 M197 536H254",null,"#ffe4ae9e",1);
  g.font="400 35px "+script;g.fillStyle="#ffedcd";g.fillText("Дневники Алисы",180,579,292);
  g.restore();
}
