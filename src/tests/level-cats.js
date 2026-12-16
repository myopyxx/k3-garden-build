// Run after npm run build:web. Check actual SVG fragments, cached pixels and draw calls.
const assert = require("node:assert/strict");
const path = require("node:path");
const {open} = require("./helper");

async function checkSprites(arena){
  const file = path.resolve(__dirname,"../..",arena ? "arena/index.html" : "index.html");
  const {b,p,errs} = await open(file);
  try {
    const checked = await p.evaluate(async arena => {
      const sprites = arena ? arenaCats : levelCats;
      await Promise.all(Object.values(sprites).map(s => s.ready));
      const cv = document.createElement("canvas");
      cv.width = cv.height = 320;
      const g = cv.getContext("2d",{willReadFrequently:true});
      const checks = [];
      function pixels(name,render){
        g.clearRect(0,0,320,320);
        g.save();
        g.translate(160,160);
        render();
        g.restore();
        const data = g.getImageData(0,0,320,320).data;
        if (!data.some((v,i) => i%4===3 && v>100)) throw Error("Empty "+name);
        checks.push(name);
      }
      for (const method of ["stroke","strokeRect","createLinearGradient","createRadialGradient"]){
        g[method] = () => { throw Error("Unexpected "+method+" while drawing a cat"); };
      }
      function inspect(markup){
        const doc = new DOMParser().parseFromString(markup,"image/svg+xml");
        const bad = doc.querySelector("parsererror, [stroke], filter, feGaussianBlur");
        if (bad) throw Error(bad.outerHTML.slice(0,150));
        for (const [,id] of markup.matchAll(/url\(#([^)]+)\)/g)){
          if (!doc.getElementById(id)) throw Error("Missing paint "+id);
        }
      }
      for (const [id,sprite] of Object.entries(sprites)){
        const cat = plushFur[id], art = plushArt(cat,"sprite");
        const tiles = ["head","open","iris","pupil","seat","tail"];
        const fragments = [];
        const extra = (arena ? arenaCatParts : levelCatParts)(cat,art,(name,svg) => {
          tiles.push(name); fragments.push(svg);
        });
        inspect('<svg xmlns="http://www.w3.org/2000/svg"><defs>'+art.defs+(extra||"")+
          "</defs>"+art.front(art.iris)+fragments.join("")+"</svg>");
        for (const tile of tiles) pixels(id+"."+tile,()=>sprite.paint(g,tile));
        pixels(id+".blink",()=>sprite.head(g,2,.12,1,1));
        if (arena){
          const f = {C:KINDS[id],id:2,walk:1,face:.5};
          pixels(id+".fighter",()=>drawCat(g,f,0,0,60,2));
        } else {
          const c = CONFIG[id];
          inspect(peekSVG(c));
          const rear = backCat(c,id==="alisa" ? "a" : "l");
          inspect(rear);
          if (/class="(eye|plush-fangs)"/.test(rear)) throw Error("Face on rear view");
          pixels(id+".storm",()=>drawSeated(g,c,1,-2,.55,1.25));
        }
      }
      if (!arena){
        inspect(shellPaw());
        pixels("walk",()=>drawStride(g,0,0,.4,false,true));
        pixels("jump",()=>drawStride(g,0,0,.6,true,false));
        pixels("run",()=>drawStride(g,0,0,1.1,false,false));
      } else {
        const portraits = document.querySelectorAll("#cats canvas");
        if (portraits.length !== 2) throw Error("Missing portraits");
        for (const cnv of portraits){
          const data = cnv.getContext("2d").getImageData(0,0,cnv.width,cnv.height/2).data;
          if (!data.some((v,i) => i%4===3 && v>200)) throw Error("Blank portrait");
        }
      }
      return checks;
    },arena);
    assert.deepEqual(errs,[]);
    console.log(arena ? "Arena" : "Levels", checked.length, "sprite checks OK");
  } finally { await b.close(); }
}

checkSprites(false).then(()=>checkSprites(true)).catch(e=>{console.error(e);process.exitCode=1;});
