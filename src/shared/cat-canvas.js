// SVG и Canvas используют одни лекала. Разбираем SVG один раз при загрузке,
// затем двигаем части отдельно. Поля в 2 ед. защищают соседние ячейки при интерполяции.
function plushSheet(cat, extraParts){
  const art = plushArt(cat,"sprite"), {part} = art;
  const cells = Object.create(null), rows = [];
  let width = 0, height = 0;
  function add(name, markup, x, y, w, h, ax=0, ay=0){
    width = Math.max(width,w + 4);
    cells[name] = {top:height+2, dx:x-ax, dy:y-ay, w, h};
    rows.push(`<g transform="translate(${2-x} ${height+2-y})">${markup}</g>`);
    height += h+4;
  }
  const lap = cat.id === "lapula";
  add("head",art.front(),39,44,122,105,100,102);
  add("open",art.front(art.iris),39,44,122,105,100,102);
  add("iris", `<g clip-path="url(#socket-sprite)">${art.iris}</g>`, -14,-14,28,28);
  add("pupil", art.pupil, -14,-14,28,28);
  add("seat", part("body") + part("pawL") + part("pawR"), 43,122,114,110,100,227);
  add("tail", part("tail"), 139,129,57,83,145,199);
  const defs = extraParts(cat,art,add) || "";
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width*scale;
  canvas.height = height*scale;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${width} ${height}">
    <defs>${art.defs}${defs}</defs>${rows.join("")}</svg>`;
  const image = new Image();
  let loaded = false;
  const ready = new Promise((resolve,reject) => {
    image.onload = () => {
      canvas.getContext("2d").drawImage(image,0,0);
      loaded = true;
      resolve();
    };
    image.onerror = () => reject(new Error("Не удалось собрать спрайты: "+cat.id));
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
  function paint(g,name,x=0,y=0){
    const p = cells[name];
    g.drawImage(canvas,2*scale,p.top*scale,p.w*scale,p.h*scale,x+p.dx,y+p.dy,p.w,p.h);
  }
  // Наклон, сжатие век при моргании и смещение зрачка независимы от поворота головы.
  function head(g,look=0,blink=1,wide=1,lookY=0){
    g.save();
    g.scale(lap ? .99 : 1.03,1);
    paint(g,blink===1 ? "open" : "head");
    for (let side=-1; side<=1; side+=2){
      g.save();
      g.translate(side*20,0);
      g.rotate(-side*.1396);
      g.scale(1,(lap ? .9 : .97)*blink);
      if (blink!==1) paint(g,"iris");
      g.translate(look,lookY);
      g.scale(wide,1);
      paint(g,"pupil");
      g.restore();
    }
    g.restore();
  }
  return {ready, get loaded(){ return loaded; }, paint, head};
}
