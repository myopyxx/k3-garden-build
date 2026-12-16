// AD1/AD2 contain only S. AD3 is a versioned, checksummed UTF-8 envelope.
// Missing stores are explicit nulls. A legacy import never clears photos or arena.
const progress = (() => {
  const keys = [KEY, SNAP_KEY, "night-arena-v1"];
  const limit = 16 * 1024 * 1024;
  const marker = "alisa-import-pending";
  let locked = false;
  const record = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const count = v => Number.isSafeInteger(v) && v >= 0;
  function check(valid, message="Данные копии повреждены или неполны") {
    if (!valid) throw new Error(message);
  }
  function safeTree(o,depth=0){
    check(depth < 28);
    if (o && typeof o === "object"){
      for (const [k,v] of Object.entries(o)){
        check(!["__proto__","prototype","constructor"].includes(k));
        safeTree(v,depth+1);
      }
    } else if (typeof o==="number") check(Number.isFinite(o));
  }
  function validateMain(o){
    check(record(o) && count(o.drops) && record(o.stars));
    if ("seals" in o) check(validSeals(o.seals));
    if ("keepsakes" in o) check(validPrints(o.keepsakes));
    if ("gardenPrint" in o) check(o.keepsakes?.some(p=>p.id===o.gardenPrint));
    if ("duet" in o){
      check(record(o.duet));
      for (const k of ["echo","streak","passes"]) if (k in o.duet) check(count(o.duet[k]));
      if ("route" in o.duet) check([null,"echo","streak"].includes(o.duet.route));
      if ("heart" in o.duet) check(typeof o.duet.heart==="boolean");
    }
    for (const k of ["stars","legacy","runStars"]){
      if (!(k in o)) continue;
      check(record(o[k]) && Object.entries(o[k]).every(([n,v])=>/^([1-9]|1[01])$/.test(n) && count(v) && v<=3));
    }
    for (const k of ["pets","petA","petL","roses","season2Jar","seenPh","purr"]) {
      if(k in o) check(count(o[k]));
    }
    for(const k of ["ach","owned","wear","wearA","wearL","egg","bought","diary","torn","setAt","stampSeen","guests","giftBox","answers","achSeen"]) {
      if(k in o) check(record(o[k]));
    }
    for(const entry of Object.values(o.diary||{})){
      check(record(entry));
      // При сбросе игры дневник остаётся, а альбом собирается заново.
      if ("seals" in entry) check(validSeals(entry.seals));
      if ("prints" in entry) check(Array.isArray(entry.prints) && entry.prints.length<=6 &&
        entry.prints.every(id=>printKind(id)) && new Set(entry.prints).size===entry.prints.length);
      for(const field of ["ach","duo","jl","sp","vg","mem","ans"]){
        if(field in entry) check(Array.isArray(entry[field]) && entry[field].every(x=>typeof x==="string"));
      }
      if("lv" in entry) check(record(entry.lv) && Object.values(entry.lv).every(v=>count(v)&&v<=3));
    }
    if("looks" in o) check(Array.isArray(o.looks) && o.looks.every(x=>record(x)&&record(x.a)&&record(x.l)));
    if(o.wd){
      check(record(o.wd) && typeof o.wd.start==="string" && /^\d{4}-\d{2}-\d{2}$/.test(o.wd.start));
      if("d" in o.wd) check(Array.isArray(o.wd.g) && o.wd.g.length<=6 && o.wd.g.every(g=>typeof g==="string" && g.length===5));
    }
    if(o.team) check(["damon","stefan","edward","jacob"].includes(o.team));
    for (const k of ["sound","music","day","vibe","tilt","glass"]) {
      if(k in o) check([true,false,1,0].includes(o[k]));
    }
  }
  async function validateSnaps(snaps){
    check(Array.isArray(snaps) && snaps.length<=SNAP_MAX);
    for(const photo of snaps){
      check(record(photo) && count(photo.t) && typeof photo.src==="string" &&
        /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.src));
      const image = new Image();
      image.src = photo.src;
      try { await image.decode(); } catch { throw new Error("Не удалось прочитать снимок"); }
      check(image.naturalWidth>0 && image.naturalHeight>0 && image.naturalWidth*image.naturalHeight<=16777216);
    }
  }
  function validateArena(o){
    check(record(o) && count(o.cups));
    if("cat" in o) check(["alisa","lapula"].includes(o.cat));
    for(const k of ["sfx","hap","how"]) if(k in o) check(typeof o[k]==="boolean");
    if (!("rec" in o)) return;
    check(record(o.rec));
    for(const [mode,fields] of Object.entries({gems:["w","l","d"],surv:["best","wins"],waves:["best","wins"]})){
      check(record(o.rec[mode]) && fields.every(f=>count(o.rec[mode][f])));
    }
  }
  async function validate(records,legacy=false){
    check(record(records) && Object.keys(records).length===(legacy?1:3));
    check((legacy?[KEY]:keys).every(k=>Object.hasOwn(records,k)));
    safeTree(records);
    validateMain(records[KEY]);
    if(!legacy){
      if(records[SNAP_KEY]!==null) await validateSnaps(records[SNAP_KEY]);
      if(records[keys[2]]!==null) validateArena(records[keys[2]]);
    }
    return records;
  }
  function snapshot(){
    return Object.fromEntries(keys.map(k=>[k, localStorage.getItem(k)]));
  }
  const parseSnapshot = values => Object.fromEntries(keys.map(k=>[k,JSON.parse(values[k])]));
  function capture(){
    const data=parseSnapshot(snapshot());
    data[KEY]=JSON.parse(JSON.stringify(S));
    return data;
  }
  // CRC is for accidental truncation or changes during copying, not authentication.
  function crc(bytes){
    let c=0xffffffff;
    for (const b of bytes){
      c^=b;
      for(let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);
    }
    return ((~c)>>>0).toString(16).padStart(8,"0");
  }
  async function encode(records=capture()){
    await validate(records);
    const bytes=new TextEncoder().encode(JSON.stringify({version:3,records}));
    check(bytes.length<limit*.75-16,"Копия слишком большая");
    let bin="";
    for(let i=0;i<bytes.length;i+=32768) bin+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return "AD3:"+crc(bytes)+":"+btoa(bin);
  }
  async function gunzip(bytes){
    check(typeof DecompressionStream==="function","Для кода AD2 нужен браузер с поддержкой gzip");
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const parts=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>limit){ await reader.cancel(); throw new Error("Копия слишком большая"); }
      parts.push(value);
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  async function parse(input){
    check(typeof input==="string" && input.length<=limit,"Копия слишком большая");
    const code=input.replace(/\s/g,"");
    const m=/^AD([123]):(?:(\w{8}):)?([A-Za-z0-9+/]+={0,2})$/.exec(code);
    check(m && (m[1]==="3")===!!m[2],"Проверьте, что код вставлен целиком");
    let bytes=Uint8Array.from(atob(m[3]),c=>c.charCodeAt(0));
    if(m[1]==="2") bytes=await gunzip(bytes);
    if(m[1]==="3") check(m[2]===crc(bytes),"Контрольная сумма не совпала");
    const o=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
    if(m[1]!=="3") return validate({[KEY]:o},true);
    check(o?.version===3);
    return validate(o.records);
  }

  // Store the exact pre-import strings outside localStorage's small quota.
  // Wait for the durable transaction before touching any of the three keys.
  function journal(value){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open("alisa-progress-backup",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("history");
      req.onerror=req.onblocked=()=>reject(new Error("Резервное хранилище недоступно"));
      req.onsuccess=()=>{
        const db=req.result;
        try {
          const tx=db.transaction("history",value?"readwrite":"readonly",{durability:"strict"});
          const store=tx.objectStore("history");
          const op=value?store.put(value,"previous"):store.get("previous");
          tx.oncomplete=()=>resolve(op.result);
          tx.onabort=()=>reject(new Error("Не удалось сохранить резервную копию"));
        } catch(e){ reject(e); }
        finally { db.close(); }
      };
    });
  }
  function write(values){
    // Release space before growing any key. Never call storeSnaps with trimming.
    const changed=keys.filter(k=>Object.hasOwn(values,k)&&localStorage.getItem(k)!==values[k]);
    for(const k of changed) localStorage.removeItem(k);
    for(const k of changed) if(values[k]!==null) localStorage.setItem(k,values[k]);
  }
  async function previous(){
    const entry=await journal();
    check(entry,"Пока нет копии перед импортом");
    return validate(parseSnapshot(entry.values));
  }
  async function replace(records){
    const legacy=!Object.hasOwn(records,SNAP_KEY);
    await validate(records,legacy);
    check(!locked);
    save();
    const before=snapshot();
    check(before[KEY]===JSON.stringify(S),"Сохранить текущий прогресс не удалось. Освободите место и повторите попытку");
    const next=Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v===null?null:JSON.stringify(v)]));
    const token=crypto.randomUUID();
    locked=true;
    try {
      await journal({token,values:before,at:Date.now()});
      check(keys.every(k=>localStorage.getItem(k)===before[k]),"Прогресс изменился, повторите проверку");
      localStorage.setItem(marker,token);
      try {
        write(next);
        localStorage.removeItem(marker);
      } catch {
        write(before);
        localStorage.removeItem(marker);
        throw new Error("Не хватило места. Прежний прогресс восстановлен");
      }
    } catch (error) {
      locked=!!localStorage.getItem(marker);
      throw error;
    }
    // Keep saves blocked during pagehide so the outgoing game cannot undo the import.
    location.reload();
  }
  // Complete rollback after process termination between two localStorage writes.
  let pending;
  try { pending=localStorage.getItem(marker); } catch { /* ephemeral browser */ }
  if(pending){
    locked=true;
    journal().then(entry=>{
      check(entry?.token===pending);
      write(entry.values);
      localStorage.removeItem(marker);
      location.reload();
    }).catch(()=>{
      app.inert=true;
      const msg=document.createElement("p");
      msg.className="recovery-error";
      msg.textContent="Перенос прерван. Освободите место и перезапустите игру для восстановления копии.";
      document.body.append(msg);
    });
  }
  return {encode,parse,validate,previous,replace,limit,get locked(){return locked;}};
})();
