// Sample the actual rendered background of each text run with the glyphs hidden.
const {openGarden}=require("./garden-checkpoint");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
async function measure(p,scene){
  const png=(await p.screenshot()).toString("base64");
  const ratios=await p.evaluate(async png=>{
    const img=new Image();
    img.src="data:image/png;base64,"+png;
    await img.decode();
    const canvas=document.createElement("canvas");
    canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext("2d");
    ctx.drawImage(img,0,0);
    const lum=rgb=>rgb.reduce((l,c,i)=>{
      const s=c/255;
      return l+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
    },0);
    const results={};
    const nodes=document.querySelectorAll("#tabs button, #hDrops, #hStars, #ctitle, #v-home.on :is(#purrK,#purrN,.nm,.request-pill)");
    for(const node of nodes){
      if(!node.offsetWidth||getComputedStyle(node).visibility!=="visible") continue;
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const t=walker.currentNode,el=t.parentElement,label=t.nodeValue.trim();
        if(!label||el.closest("[aria-hidden=true]:not(#ctitle),svg,.de,.e")) continue;
        const range=document.createRange();range.selectNodeContents(t);
        const box=range.getBoundingClientRect();
        if(!box.width) continue;
        const rgb=getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
        let alpha=rgb[3]??1;
        for(let a=el;a;a=a.parentElement) alpha*=Number(getComputedStyle(a).opacity);
        const fg=lum(rgb.slice(0,3).map(c=>c*alpha));
        const pixels=ctx.getImageData(Math.ceil(box.x),Math.ceil(box.y),Math.max(1,Math.floor(box.width)-1),Math.max(1,Math.floor(box.height)-1)).data;
        let worst=21;
        for(let i=0;i<pixels.length;i+=4){
          const bg=lum([pixels[i],pixels[i+1],pixels[i+2]]);
          worst=Math.min(worst,(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05));
        }
        results[node.id==="ctitle"?"title":label]=worst;
      }
    }
    return results;
  },png);
  console.log(scene,Object.entries(ratios).map(([k,v])=>k+" "+v.toFixed(2)).join(", "));
  assert(Object.keys(ratios).length>=9);
  return Math.min(...Object.values(ratios));
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors}=await openGarden(b,1440,900,true);
    await p.addStyleTag({content:`
      :is(#tabs,.hudcap,#ctitle,#purr,#duo .nm,#dailyRequest), :is(#tabs,.hudcap,#purr,#dailyRequest) * {
        -webkit-text-fill-color:transparent!important; text-shadow:none!important;
      }`});
    await p.waitForTimeout(3300);
    const day=await measure(p,"day");
    await p.click("#tabs [data-v=v-album]");
    await p.waitForTimeout(1400);
    await p.evaluate(()=>document.querySelector("#v-album").scrollTop=260);
    await p.waitForTimeout(500);
    const album=await measure(p,"album");
    await p.addStyleTag({content:".stage::after{content:'';position:absolute;inset:0;z-index:7;background:white;pointer-events:none}"});
    await p.hover("#btnShop");
    await p.waitForTimeout(600);
    const white=await measure(p,"white + hover");
    assert.deepEqual(errors,[]);
    assert(Math.min(day,album,white)>=4.5);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
