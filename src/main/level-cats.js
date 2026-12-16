// Дополнительные ракурсы уровней. +X у вида сверху совпадает с вектором движения.
// Нос, подушечки усов и глаза находятся впереди, ушки наклонены к загривку.
function levelCatParts(cat,art,add){
  const {path,oval,iris,pupil} = art;
  const lap = cat.id === "lapula";
  const pair = fn => fn + '<g transform="scale(1 -1)">' + fn + '</g>';
  const topEar = lap
    ? "M-3 -8 Q-9 -17 -14 -15 Q-16 -13 -10 -4Z"
    : "M-3 -8 Q-9 -16 -12 -16 Q-15 -16 -11 -4Z";
  const crown = "M-12 0 C-12 -8 -7 -13 1 -13 Q10 -13 14 -5 Q17 0 14 5 Q10 13 1 13 C-7 13 -12 8 -12 0Z";
  const topEye = `<g transform="translate(7 -5.8) rotate(-72) scale(.248 .19)">${iris}${pupil}</g>`;
  const snooze = '<path fill="#433448" d="M7.5 -9 Q11 -6 8.5 -3 Q9.5 -6 7.5 -9"/>';
  function profile(asleep){
    return pair(path(topEar,"ear") + path(lap ? "M-7 -10 Q-11 -14 -13 -13 L-10 -7Z"
      : "M-7 -10 L-11.5 -14 L-10 -6Z","shell"))
      + path(crown,"cheek") + path(crown,"bounce",.64)
      + path("M-9 -8 Q1 -19 11 -8 Q1 -17 -9 -8Z","rim")
      + pair((asleep ? snooze : topEye) + oval(12,-2.3,5.6,4.6,"velvet")
        + '<path fill="#fff1d8" opacity=".8" d="M12 -4 Q13 -10 17 -13 Q14 -10 12.5 -4Z M13 -3 Q16 -8 19 -9 Q16 -7 13.4 -3Z"/>')
      + path("M14.4 -2 Q15 -3 17.4 -.8 Q18 0 17.4 .8 Q15 3 14.4 2Z","nose");
  }
  add("top",profile(false),-17,-17,38,34);
  add("foot",oval(0,0,7.5,4.6,"paw") + oval(4,0,3.8,3.6,"velvet",.37), -9,-6,18,12);
  add("spine",oval(-2,0,22,14.4,"coat") + oval(-2,0,22,14.4,"bounce")
    + oval(12,0,11,13,"soft",.78), -26,-16,50,32);
  add("wag",path("M0 -4 Q-12 -5 -23 -1 C-29 1 -27 6 -23 5 Q-11 2 0 5Z","paw"),-29,-6,32,14);
  if (!lap) return;
  // В лесу и на рассвете взгляд всегда направлен вперёд. Вся голова за один drawImage.
  add("forward",art.front(iris + `<g transform="translate(2 0)">${pupil}</g>`),39,44,122,105,100,102);
  add("nap",path("M-21 2 C-22 -10 -12 -20 1 -21 C14 -22 22 -13 22 -1 C22 12 13 21 0 21 C-13 21 -21 13 -21 2Z","coat")
    + path("M-21 2 C-22 -10 -12 -20 1 -21 C14 -22 22 -13 22 -1 C22 12 13 21 0 21 C-13 21 -21 13 -21 2Z","bounce",.58)
    + oval(9,-6,9,12,"hip",.74)
    + oval(-8,7,9,7,"soft",.34)
    + oval(-12,6,7,5,"paw") + oval(-4,11,7,4.6,"paw")
    + path("M21 -8 C33 7 18 27 -6 23 C-24 20 -25 7 -19 6 C-14 5 -14 14 1 14 Q17 14 21 -8Z","tail")
    + path("M14 -18 Q22 -9 21 2 Q24 -8 18 -17Z","rim")
    + `<g transform="translate(-6 -11) rotate(153) scale(.93)">${profile(true)}</g>`, -29,-33,58,60);

  const torso = "M-29 2 C-28 -13 -14 -17 1 -15 Q15 -14 23 -10 Q34 -1 23 10 C16 15 5 12 -5 14 Q-29 20 -29 2Z";
  add("stride",path(torso,"coat") + path(torso,"bounce")
    + oval(-15,0,14,13,"hip") + oval(15,-3,14,12,"soft",.66)
    + path("M-27 -5 Q-21 -19 10 -14 Q-16 -16 -27 -5Z","rim"),-31,-18,62,36);
  const leg = "M-6 2 C-7 -7 6 -7 6 1 Q4 9 5 12 C9 13 9 19 4 19 H-1 Q-6 19 -5 13Z";
  add("leg",path(leg,"paw") + oval(3,15,4,3,"velvet",.34),-8,-7,18,28);
  add("raised",path("M4 -2 C-9 -14 -7 -24 -2 -32 C-1 -36 -6 -37 -9 -34 C-19 -22 -12 -5 -3 4Z","tail"),-17,-39,23,46);
  add("stream",path("M2 -5 C-9 -4 -16 -6 -20 -15 C-23 -20 -28 -17 -27 -12 Q-20 6 2 5Z","tail"),-30,-21,34,29);
}

const levelCats = {
  lapula: plushSheet(CONFIG.lapula,levelCatParts),
  alisa: plushSheet(CONFIG.alisa,levelCatParts)
};

function drawStride(g,x,y,phase,air,walk){
  const cat = levelCats.lapula;
  const stride = walk ? .24 : .54;
  g.save();
  g.translate(x,y);
  g.save();
  g.translate(-28,-20);
  g.rotate(Math.sin(phase*.5)*.19 + (air ? .33 : 0));
  cat.paint(g,walk ? "raised" : "stream");
  g.restore();
  // Сначала дальние лапы, затем корпус, ближние лапы и голова.
  for (let side=-1; side<=1; side+=2){
    if (side===1) cat.paint(g,"stride",-6,walk ? -17 : -19);
    for (let end=-1; end<=1; end+=2){
      const swing = side*end;
      const lift = air ? 1 : Math.max(0,Math.cos(phase)*swing);
      g.save();
      g.translate(end*17-4+side*2,-17-lift*3);
      g.rotate(air ? -end*.9 : Math.sin(phase)*stride*swing);
      cat.paint(g,"leg");
      g.restore();
    }
  }
  g.translate(walk ? 16 : 18,walk ? -30 : -33);
  g.scale(.396,.4);
  cat.paint(g,"forward");
  g.restore();
}

function drawSeated(g,cat,side,look,blink=1,wide=1,lookY=0){
  const sprite = levelCats[cat.id];
  g.save();
  g.translate(side*21,-12);
  g.scale(side*.54,.5);
  sprite.paint(g,"tail");
  g.restore();
  g.save();
  g.scale(.57,.67);
  sprite.paint(g,"seat");
  g.restore();
  g.save();
  g.translate(look*2.4,-78+lookY*2.5);
  if(lookY) g.rotate(-side*lookY*.06);
  g.scale(.56,.56);
  sprite.head(g,look,blink,wide,lookY);
  g.restore();
}

function shellPaw(){
  const {defs,path,oval} = plushArt(CONFIG.lapula,"shell-paw");
  const leg = "M121 22 C93 23 71 19 44 17 C26 15 16 23 16 35 C16 48 28 54 44 53 Q91 48 121 49Z";
  return `<svg viewBox="0 0 120 70" aria-hidden="true"><defs>${defs}</defs>
    ${path(leg,"coat")}${path(leg,"bounce")}
    ${path("M24 21 C42 10 69 23 120 22 C69 25 43 12 24 21Z","rim")}
    ${oval(32,35,23,19,"hip")}${oval(20,35,15,16,"soft",.55)}
    ${oval(23,26,10,8,"paw")}${oval(23,44,10,8,"paw")}${oval(18,35,10.5,8,"paw")}
    <path d="M25 29 Q30 32 29 34 Q28 37 24 38 Q27 34 25 29Z M24 41 Q28 38 29 36 Q30 33 25 32 Q28 37 24 41Z" fill="#382c40" opacity=".48"/>
    <path d="M25 30 Q28 32 27 34 Q26 36 24 37 Q28 35 27 32Z M25 40 Q28 37 27 35 Q27 34 25 33 Q29 37 25 40Z" fill="#c6aebe" opacity=".48"/>
    ${oval(15,33,5,4,"velvet",.25)}</svg>`;
}
