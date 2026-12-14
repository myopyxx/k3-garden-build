const {launch,fixture}=require("./desktop-fixture.cjs");
const assert=require("node:assert/strict");
const {gzipSync}=require("node:zlib");
const main="alisa-diaries-v3", snaps="alisa-diaries-snaps", arena="night-arena-v1";
const legacy=(n,data)=>{
  const raw=Buffer.from(JSON.stringify(data));
  return "AD"+n+":"+(n===2?gzipSync(raw):raw).toString("base64");
};
(async()=>{
  const browser=await launch();
  try{
    const {p,errors}=await fixture(browser);
    const click=sel=>p.click(sel);
    const settings=async id=>{await p.keyboard.press("Control+,");await click("#"+id);};
    const confirm=async()=>{
      await Promise.all([p.waitForEvent("load"),click("#confirmProgress")]);
      await p.waitForFunction(()=>window.initialFrame);
      await click("#btnStart");
      await p.waitForSelector("#splash",{state:"detached"});
    };
    const state=()=>p.evaluate(()=>[S.drops,localStorage.getItem(SNAP_KEY),localStorage.getItem("night-arena-v1")]);
    const photo=await p.evaluate(()=>{
      const c=document.createElement("canvas");
      c.width=8;c.height=6;
      c.getContext("2d").fillRect(0,0,4,4);
      return {t:Date.now(),src:c.toDataURL("image/jpeg")};
    });
    const data={[main]:{...await p.evaluate(()=>S),drops:717,note:"Алиса 🐈"},
      [snaps]:[photo],[arena]:{cups:12,cat:"lapula",sfx:false,hap:true,how:true,
        rec:{gems:{w:2,l:1,d:1},surv:{best:30,wins:0},waves:{best:2,wins:1}}}};
    const original=await state();
    assert.equal(await p.evaluate(()=>nativeCalls.includes("preview_electron")),false);
    await p.evaluate(o=>window.electronData=o,data);
    await settings("findElectron");
    await p.waitForSelector("#confirmProgress");
    assert.match(await p.innerText(".transfer-summary"),/717/);
    assert.deepEqual(await state(),original);
    await confirm();
    const imported=await state();
    assert.deepEqual(imported,[717,JSON.stringify(data[snaps]),JSON.stringify(data[arena])]);
    assert.equal(await p.evaluate(async()=>(await progress.previous())[KEY].drops),original[0]);
    await settings("exportProgress");
    await click("#saveFile");
    const code=await p.evaluate(()=>window.savedPackage);
    assert.match(code,/^AD3:[a-f0-9]{8}:/);
    const parsed=await p.evaluate(c=>progress.parse(c),code);
    assert.equal(parsed[main].note,"Алиса 🐈");
    assert.deepEqual(parsed[snaps],data[snaps]);
    assert.deepEqual(parsed[arena],data[arena]);
    await p.keyboard.press("Escape");
    await settings("undoImport"); await confirm();
    assert.deepEqual(await state(),original);
    await settings("importProgress");
    await p.setInputFiles('#sheet input[type=file]',{name:"test.alisa",mimeType:"text/plain",buffer:Buffer.from(code)});
    await confirm();
    assert.deepEqual(await state(),imported);
    console.log("PASS Electron explicit preview, file round-trip, JPEG, records, backup and undo");
    for(const n of [1,2]){
      await settings("importProgress");
      const old=legacy(n,{...data[main],drops:100+n});
      await p.fill(".codein",old);
      await click("#checkCode");
      await p.waitForSelector("#confirmProgress");
      await p.fill(".codein","BAD");
      assert(!await p.isVisible("#confirmProgress"));
      await p.fill(".codein","  "+old+"\n");
      await click("#checkCode");await confirm();
      assert.deepEqual(await state(),[100+n,...imported.slice(1)]);
    }
    const before=await state();
    for(const input of [code.slice(0,5)+"-".repeat(4)+code.slice(9),code.slice(0,-4),
      legacy(1,{drops:0,stars:{4:6}}),legacy(1,{drops:0,stars:{},wd:{start:42}}),
      legacy(2,{drops:0,stars:{},diary:{today:{ach:1}}}),
      legacy(2,{drops:0,stars:{},looks:[false]}),
      legacy(1,JSON.parse('{"drops":0,"stars":{},"__proto__":{}}')),"AD2:bm8=",
      {...data,[snaps]:[{...photo,src:"data:image/jpeg;base64,AAAA"}]},
      {...data,[arena]:{cups:-2}}, {...data,[arena]:{cups:3,rec:{}}}, {...data,[snaps]:Array(10).fill(photo)}
    ]){
      await assert.rejects(p.evaluate(async value=>{
        if(typeof value==="string") await progress.parse(value);
        else await progress.validate(value);
      },input));
    }
    console.log("PASS AD1, AD2 keep optional stores, reject invalid records and stale previews");
    await assert.rejects(p.evaluate(async records=>{
      const open=IDBFactory.prototype.open;
      IDBFactory.prototype.open=()=>{throw new Error("backup unavailable");};
      try{await progress.replace(records);}finally{IDBFactory.prototype.open=open;}
    },data),/backup unavailable/);
    assert.deepEqual(await state(),before);
    await assert.rejects(p.evaluate(async records=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==="night-arena-v1"){
          Storage.prototype.setItem=set;
          throw new DOMException("Test quota","QuotaExceededError");
        }
        set.call(this,k,v);
      };
      try{await progress.replace(records);}finally{Storage.prototype.setItem=set;}
    },{...data,[snaps]:[],[arena]:{cups:57}}),/восстановлен/);
    assert.deepEqual(await state(),before);
    assert(await p.evaluate(()=>!progress.locked && !localStorage.getItem("alisa-import-pending")));
    await p.evaluate(async()=>{
      // Simulate process death after committing the journal but before the last key.
      const req=indexedDB.open("alisa-progress-backup");
      const db=await new Promise(resolve=>req.onsuccess=()=>resolve(req.result));
      const read=db.transaction("history").objectStore("history").get("previous");
      const {token}=await new Promise(resolve=>read.onsuccess=()=>resolve(read.result));
      db.close();
      localStorage.setItem("alisa-import-pending",token);
      localStorage.removeItem(SNAP_KEY);
      localStorage.setItem("night-arena-v1",'{"cups":900}');
    });
    await p.reload({waitUntil:"commit"});
    await p.waitForFunction(()=>window.initialFrame && !progress.locked && !localStorage.getItem("alisa-import-pending"));
    assert.deepEqual(await state(),before);
    assert.deepEqual(errors,[]);
    console.log("PASS unavailable backup, quota rollback and interrupted import recovery");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
