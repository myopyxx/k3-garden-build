function transferRows(){
  const rows=group();
  function add(id,icon,title,sub,action){
    const row=li(icon,title,sub);
    row.id=id;
    rows.append(asButton(row,action));
  }
  if (window.alisaDesktop?.previewElectron) {
    add("findElectron","#i-cat:#ffe3a3","Перенести из старой версии Windows",
      "Закройте прежнюю игру. Поиск прочитает копию профиля Electron и покажет её содержимое.",
      ()=>openRestore("electron"));
  }
  add("exportProgress","#i-share:#9fd8c6","Сохранить копию","Дневники, снимки и Ночная арена в одном файле",openBackup);
  add("importProgress","#i-replay:#c9a7ff","Восстановить из копии","Файл .alisa или код AD1, AD2, AD3",()=>openRestore());
  add("undoImport","#i-replay:#ffe3a3","Вернуть прогресс до импорта","Проверить последнюю автоматическую копию",()=>openRestore("previous"));
  return rows;
}
function codeSummary(o){
  let stars=0;
  for(let n=1;n<=11;n++) stars+=Math.max(o.stars[n]||0,o.legacy?.[n]||0);
  return [stars+" "+plural(stars,"звезда","звезды","звёзд"),o.drops+" "+plural(o.drops,"капля","капли","капель")].join(" · ");
}
function transferSummary(data){
  const main=data[KEY], days=Object.keys(main.diary||{}).length;
  const detail=Object.prototype.hasOwnProperty.call(data,SNAP_KEY)
    ? "Снимков "+(data[SNAP_KEY]?.length||0)+" · Кубков "+(data["night-arena-v1"]?.cups||0)
    : "Старый код сохранит текущие снимки и Арену";
  return codeSummary(main)+"\nЗаписей в дневнике "+days+"\n"+detail;
}
function transferButton(id,text,action){
  const button=document.createElement("button");
  button.type="button"; button.id=id; button.textContent=text;
  button.className="btn ghost transfer-btn";
  button.onclick=action;
  return button;
}
function transferStatus(){
  const el=para(""); el.classList.add("transfer-status"); el.role="status";
  return el;
}
function openBackup(){
  openSheet("Копия прогресса",body=>{
    const status=transferStatus();
    const summary=para("Готовим копию…");
    let code;
    const file=transferButton("saveFile","Сохранить файл",async()=>{
      try{
        if(window.alisaDesktop) {
          if(!await window.alisaDesktop.savePackage(code)) return;
        } else {
          const a=document.createElement("a");
          a.href=URL.createObjectURL(new Blob([code],{type:"text/plain"}));
          a.download="AlisaDiaries.alisa"; a.click();
          setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        }
        status.textContent=window.alisaDesktop?"Копия сохранена":"Загрузка началась";
        S.backupAt=Date.now(); save();
      } catch(e){status.textContent=String(e);}
    });
    const mac=window.alisaDesktop?.platform==="macos";
    function codeField(){
      const input=document.createElement("textarea");
      input.className="codein"; input.readOnly=true; input.rows=3;
      input.setAttribute("aria-label","Код AD3");
      input.spellcheck=false;
      return input;
    }
    const field=mac?codeField():null;
    const copy=transferButton("copyCode","Скопировать код AD3",async()=>{
      try {
        await navigator.clipboard.writeText(code);
        S.backupAt=Date.now(); save();
        status.textContent="Код скопирован";
      } catch {
        const input=field||codeField();
        if(!field){ input.value=code; copy.replaceWith(input); }
        input.focus(); input.select();
        status.textContent=mac?"Нажмите ⌘C, чтобы скопировать код":"Скопируйте выделенный код";
      }
    });
    file.disabled=copy.disabled=true;
    file.classList.remove("ghost");
    summary.classList.add("transfer-summary");
    body.append(summary,file,copy);
    if(field) body.append(field);
    body.append(status);
    if(navigator.share && !window.alisaDesktop){
      const share=transferButton("shareCode","Поделиться",async()=>{
        if(!code) return;
        try {await navigator.share({title:"Дневники Алисы",text:code});}
        catch(e){if(e.name!=="AbortError") status.textContent="Сохраните копию в файл";}
      });
      body.append(share);
    }
    progress.encode().then(async value=>{
      code=value;
      if(field) field.value=code;
      summary.textContent=transferSummary(await progress.parse(code))+"\nAD3 · "+Math.ceil(code.length/1024)+" КБ";
      file.disabled=copy.disabled=false;
    }).catch(()=>summary.textContent="Не удалось проверить данные. Текущий прогресс сохранён без изменений.");
  });
}
function openRestore(source="code"){
  const electron=source==="electron", previous=source==="previous";
  openSheet(electron?"Перенос из Windows":previous?"До импорта":"Восстановить",body=>{
    const status=transferStatus();
    const preview=para("");
    preview.classList.add("transfer-summary");
    const confirm=transferButton("confirmProgress","Заменить прогресс",async()=>{
      if(!ready || busy) return;
      busy=true;
      for(const field of body.querySelectorAll("button,textarea,input")) field.disabled=true;
      status.textContent="Сохраняем резервную копию…";
      try { await progress.replace(ready); }
      catch(e){
        status.textContent=e.message || "Импорт не выполнен";
        busy=false;
        for(const field of body.querySelectorAll("button,textarea,input")) field.disabled=false;
      }
    });
    confirm.classList.remove("ghost");
    let ready=null, request=0, busy=false;
    function reset(){
      request++; ready=null; confirm.hidden=true; preview.hidden=true;
      status.textContent="";
    }
    async function inspect(load){
      reset();
      const ticket=request;
      status.textContent="Проверяем данные…";
      try {
        const data=await load();
        if(ticket!==request || !status.isConnected) return;
        preview.textContent="Сейчас · "+codeSummary(S)+"\nВ копии · "+transferSummary(data);
        preview.hidden=false;
        const all=Object.prototype.hasOwnProperty.call(data,SNAP_KEY);
        status.textContent=(all?"Снимки и результаты Арены тоже будут заменены, даже если в копии их нет. ":"")+
          "Игра сохранит текущий прогресс. Вернуть его можно в настройках.";
        confirm.hidden=false; ready=data;
        confirm.scrollIntoView({block:"nearest"});
      }catch(e){
        if(ticket===request) status.textContent=typeof e==="string"?e:
          (e.constructor===Error?e.message:"Не удалось прочитать копию. Проверьте код или файл.");
      }
    }
    reset();
    if(electron){
      body.append(para("Ищем сохранение в %APPDATA%\\AlisaDiaries. Старая папка останется без изменений."));
    } else if(!previous){
      const input=document.createElement("textarea");
      input.className="codein"; input.rows=3; input.placeholder="AD3, AD2 или AD1";
      input.setAttribute("aria-label","Код копии"); input.spellcheck=false; input.maxLength=progress.limit;
      if(window.alisaDesktop?.platform==="macos") input.placeholder="Вставьте AD3, AD2 или AD1 (⌘V)";
      const picker=document.createElement("input");
      picker.type="file"; picker.accept=".alisa,.txt"; picker.hidden=true;
      picker.onchange=()=>{
        const file=picker.files[0]; if(!file) return;
        input.value=""; picker.value="";
        inspect(async()=>{
          if(file.size>progress.limit) throw new Error("Слишком большой файл");
          return progress.parse(await file.text());
        });
      };
      const check=transferButton("checkCode","Проверить код",()=>inspect(()=>progress.parse(input.value)));
      check.disabled=true;
      input.oninput=()=>{reset();check.disabled=!input.value.trim();};
      body.append(transferButton("openFile","Выбрать файл .alisa",()=>picker.click()),picker,
        para("Или вставьте код из старой версии игры. Коды AD1 и AD2 содержат только основной прогресс."),input,check);
    }
    body.append(preview,status,confirm);
    if(electron) inspect(async()=>progress.validate(await window.alisaDesktop.previewElectron()));
    if(previous) inspect(progress.previous);
  });
}
