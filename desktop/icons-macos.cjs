// Build the legacy .icns grid (Monterey through current macOS) directly
// from the same full-bleed illustration as the web and Windows builds.
const fs=require("node:fs");
const path=require("node:path");
const {PNG}=require("pngjs");
const root=path.join(__dirname,"..");
const art=PNG.sync.read(fs.readFileSync(path.join(root,"icon-512.png")));
const cache=new Map();
function frame(size){
  if(cache.has(size)) return cache.get(size);
  const target=new PNG({width:size,height:size});
  const samples=Math.max(2,Math.ceil(640/size));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    let r=0,g=0,b=0,a=0;
    for(let i=0;i<samples;i++) for(let j=0;j<samples;j++){
      // 824 points of artwork, 100 points of optical inset on either side.
      const u=((x+(i+.5)/samples)/size*1024-100)/824;
      const v=((y+(j+.5)/samples)/size*1024-100)/824;
      if(Math.abs(2*u-1)**5+Math.abs(2*v-1)**5>1) continue;
      const px=Math.max(0,u*art.width-.5), py=Math.max(0,v*art.height-.5);
      const ix=Math.floor(px), iy=Math.floor(py);
      for(let dx=0;dx<2;dx++) for(let dy=0;dy<2;dy++){
        const w=(dx?px-ix:1-px+ix)*(dy?py-iy:1-py+iy);
        const k=4*(Math.min(art.height-1,iy+dy)*art.width+Math.min(art.width-1,ix+dx));
        r+=art.data[k]*w; g+=art.data[k+1]*w; b+=art.data[k+2]*w;
      }
      a++;
    }
    const offset=4*(size*y+x);
    if(a) target.data.set([Math.round(r/a),Math.round(g/a),Math.round(b/a),Math.round(255*a/samples**2)],offset);
  }
  const bytes=PNG.sync.write(target);
  cache.set(size,bytes);
  return bytes;
}
function chunk(type,bytes){
  const header=Buffer.alloc(8);
  header.write(type); header.writeUInt32BE(bytes.length+8,4);
  return Buffer.concat([header,bytes]);
}
const sizes={icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,
             ic11:32,ic12:64,ic13:256,ic14:512,ic10:1024};
const entries=Object.entries(sizes).map(([type,size])=>chunk(type,frame(size)));
fs.writeFileSync(path.join(root,"src-tauri/icons/icon.icns"),chunk("icns",Buffer.concat(entries)));
