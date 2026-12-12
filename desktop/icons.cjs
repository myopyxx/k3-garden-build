// Rebuild every frame directly from the project artwork, including the 125%
// and 150% taskbar sizes. Use the same PNG resampler as the Tauri CLI.
const {execFileSync}=require("node:child_process");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const out=path.join(root,"src-tauri/icons");
const temp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"alisa-icons-"));
const sizes=[16,20,24,32,40,48,64,80,96,128,256];
try {
  execFileSync(process.execPath,[require.resolve("@tauri-apps/cli/tauri.js"),"icon",
    "icon-512.png","--output",temp,...sizes.flatMap(n=>["--png",String(n)])],{cwd:root});
  const header=Buffer.alloc(6+16*sizes.length);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(sizes.length,4);
  let offset=header.length;
  const frames=sizes.map((size,index)=>{
    const data=fs.readFileSync(path.join(temp,size+"x"+size+".png"));
    const at=6+index*16;
    header[at]=header[at+1]=size%256;
    header.writeUInt16LE(1,at+4);
    header.writeUInt16LE(32,at+6);
    header.writeUInt32LE(data.length,at+8);
    header.writeUInt32LE(offset,at+12);
    offset+=data.length;
    return data;
  });
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,"icon.ico"),Buffer.concat([header,...frames]));
  for(const size of [32,128,256]){
    const name=size===256?"128x128@2x.png":size+"x"+size+".png";
    fs.writeFileSync(path.join(out,name),frames[sizes.indexOf(size)]);
  }
} finally {
  fs.rmSync(temp,{recursive:true,force:true});
}
