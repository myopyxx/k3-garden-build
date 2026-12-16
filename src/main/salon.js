// Два вечера за одним столом. Кошки из игрового атласа, без загрузки картинок.
// Сцена перерисовывается только при смене позы, предмета или подсказки.
const SALON_CATS = ["Лапуля","Алиса"];
function salonScene(wrap){
  const scene=document.createElement("div");
  scene.className="salon";
  const stars=Array.from({length:44},(_,i)=>
    '<circle cx="'+(23+i*157%357)+'" cy="'+(8+i*31%100)+'" r="'+(.5+i%4*.22)+'"/>').join("");
  const wing='<path fill="#37203e" d="M0 0H44V162H0Z"/>'+
    '<path fill="#582039" d="M0 0H98Q78 55 18 105Q39 137 41 181H0Z"/>'+
    '<path fill="#842841" d="M12 0H82Q62 55 11 98Q43 50 42 0Z"/>'+
    '<path fill="#361832" d="M6 105Q24 130 21 181H0Z M13 0H37Q36 44 0 94Z"/>'+
    '<path fill="none" stroke="#e8b070" stroke-width="1.5" d="M95 0Q78 55 17 104Q39 137 39 181M0 103H22M0 107H22"/>'+
    '<path fill="#ffc47e" d="M18 106L15 124L21 123Z"/>';
  scene.innerHTML='<svg class="salon-view" aria-hidden="true" viewBox="0 0 400 180" preserveAspectRatio="none">'+
    '<g fill="#ffebbc">'+stars+'</g><g fill="#51344e"><path d="M0 94L30 110L120 79L176 110L248 87L372 65L400 94V161H0Z"/></g>'+
    '<path fill="#31203d" d="M0 124L97 98L153 110L250 122L336 90L400 109V181H0Z"/>'+
    '<path fill="#1c1832" d="M0 180V135L63 112L124 128V119H157V108L165 96L173 108V125H202V106L208 96V76L215 96L221 106V118L241 112L267 127H297L340 97L400 135V180Z"/>'+
    '<path stroke="#ffdc96" stroke-width="3" d="M209 110v6m6 -6v6m-50 -5v5m-8 9v5m76 -7v5m17 -4v5m-66 -1v4m-61 -14v4"/>'+
    '<path fill="none" stroke="#27162e" stroke-width="7" d="M122 0V160M278 0V160M28 0Q120 97 200 -7Q282 97 372 0"/>'+
    '<path fill="none" stroke="#ba845c" stroke-width="1" d="M125 0V156M275 0V156M28 4Q120 101 200 -3Q282 101 372 4"/>'+
    wing+'<g transform="translate(400 0) scale(-1 1)">'+wing+'</g></svg>'+
    '<i class="salon-moon"></i><div class="salon-sill"></div>'+
    SALON_CATS.map((name,i)=>'<div class="salon-cat"><canvas aria-hidden="true" width="300" height="300"></canvas><i hidden></i><span>'+name+'</span></div>').join("");
  wrap.prepend(scene);
  const cats=[...scene.querySelectorAll(".salon-cat")];
  let ready=false, pose=0, owner=-1, lookY=0;
  function paint(){
    if(!ready || !scene.isConnected) return;
    cats.forEach((c,i)=>{
      const ctx=c.querySelector("canvas").getContext("2d");
      ctx.setTransform(2.42,0,0,2.42,150,284);
      ctx.clearRect(-65,-120,130,130);
      drawSeated(ctx,i?CONFIG.alisa:CONFIG.lapula,i?1:-1,pose||(i?-.52:.52),1,owner===i?1.13:1,lookY);
    });
  }
  Promise.all([levelCats.lapula.ready,levelCats.alisa.ready]).then(()=>{ready=true;paint();});
  return {
    scene,
    look(x=0,down=false){
      pose=x;
      lookY=down?2.3:0;
      paint();
    },
    give(index=-1,icon="",name=""){
      const from=owner;
      owner=index;
      cats.forEach((c,i)=>{
        const token=c.querySelector("i");
        c.classList.toggle("holding",i===index);
        token.hidden=i!==index;
        c.querySelector("span").textContent=SALON_CATS[i]+(i===index?" · "+name:"");
        if(i!==index) return;
        token.innerHTML=icon;
        if(!reduced() && from!==-1 && from!==index){
          const dx=cats[from].getBoundingClientRect().left-c.getBoundingClientRect().left;
          token.animate([{transform:"translateX("+dx+"px)"},{transform:"translate("+(dx/2)+"px,-34px)"},{transform:"none"}],
            {duration:420,easing:"ease-in-out"});
        }
      });
      paint();
    }
  };
}

// Храним только ключи печатей. Отпечаток не увеличивает число открыток и не занимает место для фото.
const SALON_SEALS=[
  {id:"mirror",name:"Зеркало",color:"#5b499e",path:"M8 16Q20 5 32 16Q20 27 8 16ZM11 26Q20 33 29 26M20 6V12M17 9H23",
    clue:"В «Кольце» найди кольцо до последнего обмена с Лапулей и пройди эпизод.",
    note:"Мы с Лапулей открыли бокал чуть раньше. В столе блеснуло второе кольцо."},
  {id:"paw",name:"Лапка",color:"#92462e",path:"M10 26Q20 9 30 26C32 34 21 29 20 29C15 29 7 34 10 26ZM9 15a2 3 0 1 1 0 1ZM16 11a2 3 0 1 1 0 1ZM24 11a2 3 0 1 1 0 1ZM31 15a2 3 0 1 1 0 1Z",
    clue:"В «Можно или нельзя» собери серию из четырёх, выбери «Лапку» и пройди эпизод.",
    note:"Я прижала лапку к сургучу. Лапуля теперь уверена, что это моя подпись."},
  {id:"heart",name:"Сердце",color:"#a12e52",path:"M20 32C-7 14 14 2 20 15C26 2 47 14 20 32Z M17 23H23M20 20V26",
    clue:"После серии из четырёх выбери «Сердце». Ответь верно на оба следующих письма и пройди эпизод.",
    note:"Склеили два конверта. Одно сердце на двоих и два тёплых следа."}
];
const salonSeal=id=>SALON_SEALS.find(s=>s.id===id);
const validSeals=list=>Array.isArray(list) && list.length<=SALON_SEALS.length &&
  list.every(id=>salonSeal(id)) && new Set(list).size===list.length;
if(!validSeals(S.seals)) delete S.seals;
function waxArt(kind){
  return '<span class="wax" style="--wax:'+kind.color+'"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+kind.path+'"/></svg></span>';
}
function earnSeal(area,id){
  const fresh=!S.seals?.includes(id);
  if(fresh){
    (S.seals ||= []).push(id);
    noteList("seals",id);
    save();
  }
  area.seal={id,fresh};
}
function resultSeal(el,seal){
  el.hidden=!seal;
  el.replaceChildren();
  if(!seal) return;
  const kind=salonSeal(seal.id);
  el.innerHTML=waxArt(kind)+'<span>'+(seal.fresh?'В альбоме новая печать':'Печать')+' «'+kind.name+'»</span>';
}
function renderSeals(el){
  el.hidden=!S.seals?.length;
  if(el.hidden) return;
  el.innerHTML='<h3>Печати кошек</h3><div></div><p role="status"></p>';
  const list=el.querySelector("div"), copy=el.querySelector("p");
  for(const kind of SALON_SEALS){
    const button=document.createElement("button"), got=S.seals.includes(kind.id);
    button.innerHTML=waxArt(kind)+(got?kind.name:"Как открыть?");
    button.classList.toggle("sealed",got);
    button.setAttribute("aria-label",got?kind.name:"Как открыть печать «"+kind.name+"»");
    button.onclick=()=>{
      for(const b of list.children) b.setAttribute("aria-pressed",String(b===button));
      copy.textContent=got?kind.note:kind.clue;
    };
    list.append(button);
    if(kind.id===S.seals[S.seals.length-1]) button.click();
  }
}
