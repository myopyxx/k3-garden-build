// Lineless Plush Vector. All coordinates, including the anchors for clothing, are in the 200 × 240 rig.
const plushBodyPath = "M77 124 C73 137 68 148 62 158 C52 172 45 182 45 198 C45 217 55 226 72 226 Q100 227 128 226 C145 226 155 217 155 198 C155 182 148 172 138 158 C132 148 127 137 123 124Z";

const plushFur = {
  lapula: {id:"lapula", eyes:"#e0a03a", moon:"#c6c1cb", light:"#92909b", mid:"#646372", shade:"#494652", bounce:"#8c7798", chin:"#d2c2bf", ear:"#a57482"},
  alisa:  {id:"alisa", eyes:"#d6ce5e", moon:"#e2e4f0", light:"#afb8ca", mid:"#818ba2", shade:"#585d76", bounce:"#a08cb9", chin:"#e3d7d4", ear:"#be899a"},
  black:  {id:"black", eyes:"#9be36a", moon:"#9991b1", light:"#55516c", mid:"#343044", shade:"#1a1729", bounce:"#645083", chin:"#ae93a7", ear:"#a16683"}
};

function plushGradient(id, attrs, stops, radial=false){
  const tag = radial ? "radialGradient" : "linearGradient";
  return `<${tag} id="${id}" ${attrs}>` + stops.map(([offset,color,alpha=1]) =>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join("") + `</${tag}>`;
}

// The same centerline and variable-width silhouette are used at rest and throughout the heart event.
const plushTailRest = {
  lapula: [[145,199],[162,201],[178,194],[182,181],[186,168],[182,158],[175,152],[170,148],[165,148],[161,146]],
  alisa:  [[145,199],[165,202],[178,192],[181,179],[184,166],[174,161],[171,153],[169,147],[170,142],[173,138]]
};
function plushTailGradient(who, id){
  const f = plushFur[who];
  return plushGradient("tail-"+id, 'class="plush-light" x1="0" y1="0" x2="0" y2="1"', [
    [0,"#ecdecf"],[.055,f.light],[.38,f.mid],[.8,f.shade],[1,f.bounce]
  ]);
}
function plushTailPath(pts){
  const left=[], right=[];
  const point = (x,y) => x.toFixed(2)+" "+y.toFixed(2);
  let cap;
  for (let j=0;j<3;j++){
    const [a,b,c,d]=pts.slice(j*3,j*3+4);
    for (let n=j?1:0;n<=12;n++){
      const t=n/12, u=1-t, coords=[], tan=[];
      for (let axis=0;axis<2;axis++){
        coords.push(u*u*u*a[axis]+3*u*u*t*b[axis]+3*u*t*t*c[axis]+t*t*t*d[axis]);
        tan.push(u*u*(b[axis]-a[axis])+2*u*t*(c[axis]-b[axis])+t*t*(d[axis]-c[axis]));
      }
      const radius=7.35+1.75*Math.cos((j+t)*Math.PI/3);
      const scale=radius/(Math.hypot(...tan)||1);
      const [x,y]=coords, dx=tan[0]*scale, dy=tan[1]*scale;
      left.push(point(x-dy,y+dx));
      right.push(point(x+dy,y-dx));
      if (j===2 && n===12) cap=point(x-dy+dx*4/3,y+dx+dy*4/3)+" "+point(x+dy+dx*4/3,y-dx+dy*4/3);
    }
  }
  return "M"+left.join("L")+"C"+cap+" "+right.reverse().join("L")+"Z";
}

function plushArt(c,id){
  const who = c.id, lap = who === "lapula", f = plushFur[who];
  const paint = key => `url(#${key}-${id})`;
  const linear = (key,stops,attrs='x1="0" y1="0" x2="0" y2="1"') => plushGradient(key+"-"+id,attrs,stops);
  const radial = (key,cx,cy,r,stops) => plushGradient(key+"-"+id,`cx="${cx}" cy="${cy}" r="${r}"`,stops,true);
  const defs = [
    plushTailGradient(who,id),
    radial("coat",.6,.13,.95,[[0,f.light],[.45,f.mid],[.93,f.shade],[1,f.bounce]]),
    radial("cheek",.62,.05,.97,[[0,f.moon],[.35,f.light],[.69,f.mid],[.93,f.shade],[1,f.bounce]]),
    radial("chest",.54,.5,.5,[[0,f.chin,.52],[.64,f.light,.37],[1,f.light,0]]),
    radial("soft",.5,.5,.5,[[0,"#241c39",.64],[.58,"#271e3e",.36],[1,"#30233f",0]]),
    radial("blush",.5,.5,.5,[[0,"#f1aba4",.41],[1,"#ffb3af",0]]),
    radial("velvet",.5,.5,.5,[[0,f.chin,.95],[.6,f.chin,.62],[1,f.chin,0]]),
    linear("bounce",[[0,f.bounce,0],[.68,f.bounce,0],[1,f.bounce,.68]]),
    linear("rim",[[0,"#fff4d8",.95],[.26,"#ffe5cf",.52],[1,"#e4deff",0]],'class="plush-light" x1="0" y1="0" x2="0" y2="1"'),
    linear("ear",[[0,f.moon],[.22,f.light],[.7,f.mid],[1,f.shade]]),
    linear("shell",[[0,"#f6c4b8"],[.42,f.ear],[1,"#5a4969"]]),
    radial("hip",.58,.32,.61,[[0,f.light,.77],[.7,f.mid,.58],[1,f.mid,0]]),
    linear("leg",[[0,f.light,0],[.47,f.light,.74],[.85,f.mid,.87],[1,f.shade,.93]]),
    radial("paw",.59,.18,.88,[[0,f.light],[.62,f.mid],[.89,f.shade],[1,f.bounce]]),
    linear("nose",[[0,"#594252"],[1,"#231b2d"]]),
    who !== "alisa" ? "" : linear("ivory",[[0,"#dcc6c9"],[.3,"#fffbee"],[1,"#fff2dc"]]),
    linear("iris",[[0,"#2d182a",.9],[.44,"#51242b",.22],[.71,"#fff9b7",.06],[1,"#fff8b6",.88]]),
    linear("pupil",[[0,"#3e2d48"],[.48,"#1b1429"],[1,"#2e2032"]]),
    `<clipPath id="coat-clip-${id}"><path d="${plushBodyPath}"/></clipPath>`,
    `<clipPath id="socket-${id}"><path d="M-13 0 C-13 -8 -7 -12.8 0 -12.8 C7 -12.8 13 -8 13 0 C13 7 8 12.6 0 12.6 C-8 12.6 -13 7 -13 0Z"/></clipPath>`
  ].join("");

  const path = (d,fill,opacity=1) => `<path d="${d}" fill="${paint(fill)}" opacity="${opacity}"/>`;
  const oval = (cx,cy,rx,ry,fill,opacity=1) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${paint(fill)}" opacity="${opacity}"/>`;

  // The highlights are solid, tapered shapes. Nothing extends outside the painted silhouette.
  const body = () => `<path class="plush-body" d="${plushBodyPath}" fill="${paint("coat")}"/>
    <g clip-path="${paint("coat-clip")}">`
    + path(plushBodyPath,"bounce")
    + oval(100,161,34,32,"chest")
    + oval(100,139,39,19,"soft",.97)
    + oval(100,215,48,13,"soft",.8)
    + oval(100,212,15,32,"soft",.58)
    + [false,true].map(right => `<g transform="${right ? "translate(200 0) scale(-1 1)" : "translate(0 0)"}">
      ${oval(61,198,16,27,"hip")}
      ${oval(75,204,10,26,"soft",.61)}
      ${path("M71 160 C75 155 96 155 99.7 161 C100 178 98.6 199 96 218 L78 218 C77 197 69 189 71 160Z","leg")}
      ${path("M72 138 Q68 148 62 158 C52 172 45 182 45 198 Q48 179 64 159 Q71 148 72 138Z","rim",right ? .93 : .54)}
      ${oval(86,220,17,7,"soft",.8)}
    </g>`).join("") + "</g>";
  const paw = x => `<g transform="translate(${x} 0)">
    ${path("M-12.5 222 C-12.5 215 -7 210 0 210 C7 210 12.5 215 12.5 222 Q12.5 229 6 228.5 Q0 230 -6 228.5 Q-12.5 229 -12.5 222Z","paw")}
    ${oval(-6,223,4,5,"velvet",.23)}${oval(0,223,4,5.2,"velvet",.29)}${oval(6,223,4,5,"velvet",.23)}
  </g>`;
  function ear(right, rear=false){
    const outside = lap
      ? "M62 94 C54 84 46 65 47 57 Q47 52 53 53 Q73 57 88 77Z"
      : "M60 94 C52 82 48 61 51 51 Q52 46 57 48 Q74 55 87 77Z";
    const inside = lap
      ? "M62 85 Q52 66 53 60 Q54 57 59 60 Q73 67 78 77Z"
      : "M61 84 Q53 64 56 55 Q60 53 77 76Z";
    const rim = lap
      ? "M49 68 Q45 54 51 54 Q62 54 77 66 Q65 59 54 57 Q49 55 49 68Z"
      : "M51 67 Q48 44 57 48 Q72 55 82 70 Q66 52 56 50 Q52 49 51 67Z";
    return `<g transform="${right ? "translate(200 0) scale(-1 1)" : "translate(0 0)"}${lap && !right ? " rotate(-11 66 82)" : ""}">
      ${path(outside,"ear")}${rear ? "" : path(inside,"shell")}${path(rim,"rim",right?1:.72)}
    </g>`;
  }
  function face(rear=false){
    const silhouette = lap
      ? "M47 106 C49 80 69 61 100 61 C131 61 151 80 153 106 C157 130 130 146 100 146 C70 146 43 130 47 106Z"
      : "M49 105 C50 79 70 61 100 61 C130 61 150 79 151 105 C152 127 129 146 100 146 C71 146 48 127 49 105Z";
    return path(silhouette,"cheek") + path(silhouette,"bounce",.72)
      + path("M53 88 C61 71 80 61 100 61 C124 61 144 73 149 94 C141 74 123 62.4 100 62.4 C80 62.4 64 72 53 88Z","rim")
      + (rear ? "" : oval(67,119,15,9,"blush") + oval(133,119,15,9,"blush")
      + oval(100,130,26,13,"velvet",.48));
  }
  const muzzle = () => oval(91,122,15,11,"velvet") + oval(109,122,15,11,"velvet") + `
    <path d="M99.4 120 H100.6 L100.8 124 Q106 130 112 125 Q107 133 100 126 Q93 133 88 125 Q94 130 99.2 124Z" fill="#453342"/>
    ${path("M94.7 117.6 C95.4 115.1 104.6 115.1 105.3 117.6 Q105.7 119.6 101.2 122.2 Q100 123 98.8 122.2 Q94.3 119.6 94.7 117.6Z","nose")}
    <ellipse cx="98.3" cy="117.5" rx="1.85" ry=".7" fill="#eabfc2" opacity=".76"/>`;
  const teeth = () => `<path class="plush-fangs" fill="${paint("ivory")}" d="M90.2 127.6 Q93 129.5 96.2 128.1 Q95.1 132.4 93.8 133.6 Q93.1 134.2 92.5 133 Q91 131.2 90.2 127.6Z M103.8 128.1 Q107 129.5 109.8 127.6 Q109 131.2 107.5 133 Q106.9 134.2 106.2 133.6 Q104.9 132.4 103.8 128.1Z"/>`;
  const whiskers = () => `<path fill="#fff0df" opacity=".83" d="M83 121 Q63 114 43 118 Q63 115.6 83 122Z M82 124 Q62 123 43 132 Q62 124.5 82 125Z M84 127 Q68 129 55 139 Q69 130.3 84 128Z M117 121 Q137 114 157 118 Q137 115.6 117 122Z M118 124 Q138 123 157 132 Q138 124.5 118 125Z M116 127 Q132 129 145 139 Q131 130.3 116 128Z"/>`;
  const parts = {
    tail: () => path(plushTailPath(plushTailRest[lap ? "lapula" : "alisa"]),"tail"),
    back: () => path(plushBodyPath,"coat") + path(plushBodyPath,"bounce")
      + oval(100,144,35,20,"soft",.64) + oval(98,180,43,43,"hip",.55),
    nape: () => ear(false,true) + ear(true,true) + face(true),
    body, face, pawL: () => paw(86), pawR: () => paw(113),
    [lap ? "lapEarL" : "earL"]: () => ear(false), earR: () => ear(true),
    muzzle, teeth, whiskers
  };

  const iris = `<circle r="13.2" fill="${c.eyes}"/><circle r="13.2" fill="${paint("iris")}"/>`;
  const pupil = `<ellipse class="pup" rx="${lap ? 7.55 : 6.55}" ry="9.9" cy="-.65" fill="${paint("pupil")}"/>
      <path d="M-12 -4 Q-3 -18 10 -7 Q3 -3 -12 -4Z" fill="#ecdfff" opacity=".19"/>
      <circle cx="-4.4" cy="-5.35" r="3.2" fill="#fffdf3"/>
      <circle cx="4.3" cy="4.6" r="1.35" fill="#fffde8"/>
      <path d="M-9 5 Q-6 10 1 11 Q-7 11 -9 5Z" fill="#fff5c3"/>`;
  const eyePose = cx => `translate(${cx} 102) rotate(${cx < 100 ? 8 : -8}) scale(1 ${lap ? .9 : .97})`;
  // Blood moon targets the first circle. The closed eyelid remains visible when .eye > g is hidden.
  const eye = cx => `<g transform="${eyePose(cx)}">
    ${oval(0,-1.7,17,16,"soft",.32)}
    <g class="eye"><g clip-path="url(#socket-${id})">
      ${iris}${pupil}
      <path class="lid" d="M-14 -14 H14 V0 Q0 3 -14 0Z" fill="${f.mid}"/>
    </g></g>
    <path class="plush-closed" opacity="0" fill="#42384f" d="M-12 -2 Q0 5 12 -2 Q1 10 -12 -2Z"/>
  </g>`;
  // Миниатюры могут запечь зрачок в рисунок или оставить его подвижным.
  function front(lens=""){
    const sockets = [80,120].map(cx => `<g transform="${eyePose(cx)}">
      ${oval(0,-1.7,17,16,"soft",.32)}<g clip-path="${paint("socket")}">${lens}</g></g>`).join("");
    return ear(false) + ear(true) + face() + sockets + muzzle()
      + (who === "alisa" ? teeth() : "") + whiskers();
  }
  return {defs, eye, iris, pupil, front, path, oval, linear, part:name => parts[name]()};
}
