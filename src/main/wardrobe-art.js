// Lineless Plush Vector. All seven pieces, including their icons, use the 200 × 240 rig.
const wardrobePalette = (() => {
  const silk = (name,stops,vector='x1="0" y1="0" x2="0" y2="1"') =>
    plushGradient("wd-"+name,vector,stops);
  const glow = (name,stops) => plushGradient("wd-"+name,'cx=".35" cy=".2" r=".89"',stops,true);
  return [
    silk("gold",[[0,"#fff9ce"],[.21,"#ffe7a4"],[.52,"#f4b65f"],[.78,"#d98242"],[1,"#ffcf91"]]),
    silk("polish",[[0,"#be663d"],[.2,"#ffd77e"],[.35,"#fffbd9"],[.54,"#ffd27c"],[.79,"#df8744"],[1,"#ffdc9e"]],'x1="0" y1=".35" x2="1" y2=".65"'),
    glow("ruby",[[0,"#ffadbf"],[.36,"#fc527a"],[.82,"#af204f"],[1,"#763668"]]),
    silk("opal",[[0,"#fbffff"],[.35,"#74e6ef"],[.74,"#4489cb"],[1,"#beadff"]]),
    silk("cape",[[0,"#fe8e90"],[.12,"#c93654"],[.56,"#8a193d"],[.88,"#590f34"],[1,"#975181"]]),
    silk("fold",[[0,"#ff91a4",.2],[.44,"#eb486b",.94],[.85,"#af244e"],[1,"#f27f97"]]),
    glow("ribbon",[[0,"#ffbbaa"],[.28,"#ff8295"],[.68,"#da3d68"],[1,"#8b315d"]]),
    silk("leaf",[[0,"#c3f0b5"],[.34,"#81c299"],[.8,"#357778"],[1,"#534e79"]]),
    glow("petal",[[0,"#ffe4c1"],[.27,"#ffaaa2"],[.63,"#ee587a"],[1,"#a53863"]]),
    silk("glass",[[0,"#19173e",.88],[.33,"#392968",.62],[.68,"#443283",.44],[1,"#4dd8fa",.58]]),
    silk("sky",[[0,"#fffdf9",.81],[.35,"#d5e5ff",.4],[1,"#b6cbff",0]]),
    silk("ball",[[0,"#b68ddc"],[.21,"#704594"],[.56,"#342455"],[.82,"#52295e"],[1,"#b7639b"]]),
    silk("plume",[[0,"#ffdbc4"],[.28,"#ff8492"],[.7,"#da3463"],[1,"#863c84"]],'x1=".65" y1="0" x2=".28" y2="1"')
  ].join("");
})();

const capeClasp = `
  <path fill="url(#wd-cape)" d="M72 135 Q100 146 128 135 Q123 149 100 152 Q77 149 72 135Z"/>
  <path fill="url(#wd-fold)" d="M73 137 Q86 146 100 146 Q114 146 127 137 Q120 147 100 149 Q80 147 73 137Z"/>
  <path fill="url(#wd-gold)" d="M100 147 C94 142 89 148 95 153 L99 156 Q100 157 101 156 L105 153 C111 148 106 142 100 147Z"/>
  <path fill="#fffadc" d="M94.2 150 Q93.8 146.2 98.2 147 Q95.6 147.6 94.2 150Z"/>
  <path fill="#ffe5ae" d="M99 155 Q105 151 106 149 Q105 152 100 155.7Z"/>`;

function wreathRose(x,y,scale,angle){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <path fill="url(#wd-ruby)" d="M-9 0 C-11 -5 -5 -9 -2 -8 C2 -12 7 -8 8 -5 C13 -2 9 5 6 6 C4 10 -3 10 -5 7 Q-11 6 -9 0Z"/>
    <path fill="url(#wd-petal)" d="M-8 2 C-10 -5 -3 -9 3 -6.5 C-2 -6 -5 -3 -4 1 C-3 5 2 6 5 5 Q-3 11 -8 2Z"/>
    <path fill="url(#wd-petal)" d="M1 -6 Q8 -7 8 0 Q7 6 -1 5 C4 4 6 1 4 -2 Q3 -5 -2 -4Z"/>
    <path fill="url(#wd-petal)" d="M-3 -1 Q0 -5 3 -1 Q4 2 .3 3 Q2 1 0 0 Q-2 -.4 -1 2 Q-4 1 -3 -1Z"/>
    <path fill="#ffe8ce" opacity=".8" d="M-8 0 Q-7 -6 -2 -6 Q-5 -5 -8 0Z"/>
  </g>`;
}

const wardrobeArt = {
  cape: {box:"31 125 139 104", drawing:`
    <path fill="url(#wd-cape)" d="M70 135 C80 125 120 125 130 135 C156 154 155 193 168 216 Q170 220 166 220 Q155 218 145 225 Q129 220 114 225 Q100 229 86 225 Q71 220 55 225 Q45 218 34 220 Q30 220 32 216 C45 193 44 154 70 135Z"/>
    <path fill="url(#wd-fold)" d="M77 131 C46 151 47 192 34 217 Q40 214 48 216 C54 185 51 149 77 131Z M123 131 C154 151 153 192 166 217 Q160 214 152 216 C146 185 149 149 123 131Z"/>
    <path fill="url(#wd-fold)" opacity=".74" d="M84 144 Q81 195 62 221 Q72 218 84 222 Q93 184 84 144Z M116 144 Q119 195 138 221 Q128 218 116 222 Q107 184 116 144Z"/>
    <path fill="#ffc7b6" opacity=".6" d="M32.5 217 Q39 205 46 171 Q42 202 36 215 Q43 215 49 218 Q40 216 32.5 218Z M167.5 217 Q161 205 154 171 Q158 202 164 215 Q157 215 151 218 Q160 216 167.5 218Z"/>
    <path fill="#ffb5af" opacity=".37" d="M69 139 Q99 117 131 139 Q98 122 69 139Z"/>`},
  bow: {box:"109 45 39 30", drawing:`
    <path fill="url(#wd-ribbon)" d="M129 58 Q124 61 120 71 L125 69 L127 74 Q127 67 132 62 Q136 66 137 73 L140 68 L145 69 Q141 60 134 58Z"/>
    <path fill="url(#wd-ribbon)" d="M131 59 C126 54 120 47 117 50 C114 53 115 67 119 67 Q125 67 131 62 Q141 68 145 65 C148 63 148 49 145 48 C141 46 134 55 131 59Z"/>
    <path fill="url(#wd-ruby)" d="M129 60 Q116 49 118 61 Q119 66 129 60Z M134 60 Q146 48 145 59 Q145 64 134 60Z"/>
    <path fill="#ffdad0" opacity=".78" d="M117 55 Q117 45 127 56 Q119 48 117 55Z M137 55 Q147 43 146 54 Q144 48 137 55Z"/>
    <rect fill="url(#wd-petal)" x="127" y="55" width="9.4" height="9.8" rx="3.6" transform="rotate(-5 132 60)"/>
    <ellipse fill="#fff2cf" opacity=".77" cx="130" cy="57.5" rx="1.5" ry=".82"/>`},
  ring: {box:"99 208 26 19", back:`<path fill="url(#wd-gold)" d="M101.1 220 Q113 231 124.9 220 Q123 226.8 113 226.8 Q103 226.8 101.1 220Z"/>`, drawing:`
    <path fill="url(#wd-polish)" d="M101.4 218 Q102 214.8 105 214.2 Q113 212 121 214.4 Q124 215 124.5 218 L124.9 221 Q113 217 101.1 221Z"/>
    <path fill="#fff5c3" d="M102 217 Q103 214 112 214 Q105 215 102 217Z M117 214 Q123 214.6 123 217Z"/>
    <path fill="url(#wd-gold)" d="M105.5 214 L109 209.6 Q113 208.7 117 209.6 L120.5 214 L114 221 Q113 222 112 221Z"/>
    <path fill="url(#wd-opal)" d="M107 214 L110 210.5 H116 L119 214 L113 220Z"/>
    <path fill="#e1fffc" d="M107 214 L110 210.5 H112.5 L110 214 L113 220Z"/>
    <path fill="#6ba0df" d="M116 214 L113 220 L119 214 L116 210.5Z"/>
    <path fill="#fff" d="M110.5 211.7 L111.3 209.1 L112 211.7 L115 212.5 L112 213.1 L111.3 215.7 L110.5 213.1 L108 212.5Z"/>`},
  tiara: {box:"75 45 50 26", drawing:`
    <path fill="url(#wd-gold)" d="M77 53 Q88 64 89 50 Q96 64 100 46 Q104 64 111 50 Q112 64 123 53 L119 65 Q100 72 81 65Z"/>
    <path fill="url(#wd-polish)" d="M80.4 61 Q100 66.7 119.6 61 L118.8 65.7 Q100 72.6 81.2 65.7Z"/>
    <path fill="#fff7c0" d="M80 60 Q100 65 120 60 L119.3 62.2 Q100 67.5 80.7 62.2Z"/>
    <path fill="url(#wd-gold)" d="M94.5 61 Q100 48 105.5 61 Q100 73 94.5 61Z"/>
    <path fill="url(#wd-ruby)" d="M96.3 61 Q100 51 103.7 61 Q100 70 96.3 61Z"/>
    <ellipse fill="#fff2db" cx="99" cy="59.5" rx=".94" ry="1.28"/>
    <g fill="url(#wd-polish)"><circle cx="77.3" cy="53.5" r="1.5"/><circle cx="89" cy="50.4" r="1.6"/><circle cx="100" cy="47" r="1.9"/><circle cx="111" cy="50.4" r="1.6"/><circle cx="122.7" cy="53.5" r="1.5"/></g>
    <path fill="#fffce1" d="M86 63 L87 59 L87.7 63 L91 64 L87.7 64.7 L87 67 L86 64.7 L83 64Z"/>`},
  wreath: {box:"56 51 73 29", drawing:`
    <path fill="url(#wd-leaf)" d="M58 76 Q78 53 119 63 Q124 64 127 69 Q85 57 60 78Z"/>
    <path fill="url(#wd-leaf)" d="M69 68 Q59 68 56.5 59 Q66 59 69 68Z M77 65 Q71 58 76 52 Q82 57 77 65Z M80 63 Q80 55 88 54 Q86 62 80 63Z M105 62 Q108 54 116 54 Q114 61 105 62Z M115 65 Q122 58 128 67 Q122 70 115 65Z M75 70 Q83 64 88 67 Q83 73 75 70Z M60 78 Q61 70 68 70 Q67 77 60 78Z"/>
    ${wreathRose(110,63.4,.63,24)}
    ${wreathRose(94,60.9,.94,-13)}
    ${wreathRose(70,67,1.02,15)}`},
  shades: {box:"54 88 92 29", drawing:`
    <path fill="url(#wd-polish)" d="M55 92 Q55 90 58 91 L67 94 L66 98 L56 94Z M145 92 Q145 90 142 91 L133 94 L134 98 L144 94Z M94 97 Q100 93 106 97 L105 100 Q100 96 95 100Z"/>
    <path fill="url(#wd-glass)" d="M62.5 93 C67 88 90 86 95.8 95 C99 102 93 115.5 80 115.5 Q64 116 62.5 93Z M137.5 93 C133 88 110 86 104.2 95 C101 102 107 115.5 120 115.5 Q136 116 137.5 93Z"/>
    <path fill="url(#wd-gold)" fill-rule="evenodd" d="M61 92 Q69 88 80 88 C92 88 97.4 91 97.4 101 Q96 117 80 117 Q61 117 61 92Z M64 94 Q70 89.2 80 89.2 C90 89.2 94.7 94 94.7 101 C94.7 109 88.6 115 80 115 C70.7 115 64 107 64 94Z M139 92 Q131 88 120 88 C108 88 102.6 91 102.6 101 Q104 117 120 117 Q139 117 139 92Z M136 94 Q130 89.2 120 89.2 C110 89.2 105.3 94 105.3 101 C105.3 109 111.4 115 120 115 C129.3 115 136 107 136 94Z"/>
    <path fill="url(#wd-sky)" d="M65 95 Q70 92 80 92 L68 106 Q65.5 102 65 95Z M105 96 Q107 93 119 92 L108 106 Q105 102 105 96Z"/>
    <path fill="#d0eeff" opacity=".69" d="M77 113 Q88 113 94 102 Q89 115 77 113Z M117 113 Q130 112 134 102 Q130 115 117 113Z"/>
    <path class="sglint" fill="url(#wd-sky)" opacity="0" d="M68 109 L78 93 H83 L71 111Z M108 109 L118 93 H123 L111 111Z"/>`},
  mask: {box:"51 77 100 43", drawing:`
    <path fill="url(#wd-ball)" fill-rule="evenodd" d="M52 86 C69 90 80 75 100 94 C118 75 134 90 148 86 C142 100 141 117 121 118 Q109 118 100 108 Q91 118 79 118 C59 117 58 100 52 86Z M66 102 A14 13.2 0 1 0 94 102 A14 13.2 0 1 0 66 102Z M106 102 A14 13.2 0 1 0 134 102 A14 13.2 0 1 0 106 102Z"/>
    <path fill="url(#wd-polish)" d="M52 86 C69 90 80 75 100 94 C118 75 134 90 148 86 C132 95 117 77 100 97 C83 77 68 95 52 86Z"/>
    <path fill="url(#wd-gold)" d="M56 96 Q63 116 80 118 Q63 117 56 96Z M144 96 Q137 116 120 118 Q137 117 144 96Z M96.6 101 L100 96 L103.4 101 L100 106Z"/>
    <path fill="url(#wd-opal)" d="M98 101 L100 98 L102 101 L100 104Z"/>
    <path fill="url(#wd-plume)" d="M134 98 Q129 84 139 80 Q140 85 137 89 Q142 78 149 77.5 Q149 88 140 92 Q145 89 150.4 90 Q147 97 134 98Z"/>
    <path fill="#ffe1ce" opacity=".69" d="M135 96 Q138 86 148 79 Q139 87 135 96Z"/>
    <circle cx="137.5" cy="97" r="3.1" fill="url(#wd-gold)"/><circle cx="137.5" cy="97" r="2" fill="url(#wd-ruby)"/>
    <path fill="#ffe9ad" d="M61.6 92 L62.7 96 L65 97 L62.7 98 L61.6 101 L60.6 98 L58 97 L60.6 96Z"/>`}
};

// Local IDs keep album snapshots independent of the page and of other cats.
function wardrobeFor(svgId){
  const local = markup => markup.replaceAll("wd-", "wd-"+svgId+"-");
  return {
    palette: local(wardrobePalette),
    clasp: local(capeClasp),
    wornAccessory(id){
      return `<g class="acc acc-${id}"><g>${local(wardrobeArt[id].drawing)}</g></g>`;
    }
  };
}

// The UI sprite keeps its original 48 × 48 symbols. Cards crop the same group in rig coordinates.
document.getElementById("wardrobe-paints").innerHTML = wardrobePalette;
for (const [id,item] of Object.entries(wardrobeArt)){
  document.getElementById("w-"+id).innerHTML =
    `<svg width="48" height="48" viewBox="${item.box}"><g id="wd-icon-${id}">${item.back || ""}${item.drawing}${id === "cape" ? capeClasp : ""}</g></svg>`;
}
function accessoryIcon(id){
  return `<svg class="icv" data-item="${id}" viewBox="${wardrobeArt[id].box}" aria-hidden="true"><g><use href="#wd-icon-${id}"/></g></svg>`;
}

// Paint the secret cape once. waveFlag bends this texture, including its transparent hem.
function paintNATO(c, w, h, cx){
  c.save();
  c.scale(w/120, h/80);
  const cloth = c.createLinearGradient(0,0,0,80);
  for (const [t,color] of [[0,"#a4d5ff"],[.11,"#5476bc"],[.42,"#234587"],[.81,"#182455"],[1,"#8766a4"]]){
    cloth.addColorStop(t,color);
  }
  const fill = (d,color) => { c.fillStyle = color; c.fill(new Path2D(d),"evenodd"); };
  fill("M0 5 C56 14 92 -3 119 3 Q110 36 119 75 Q102 66 84 78 Q69 69 51 77 Q26 67 0 74Z",cloth);
  fill("M12 6 Q56 12 99 2.4 Q80 8 63 10 Q37 12 12 6Z M115 6 Q105 41 117 72 Q104 47 115 6Z","#bedfff88");
  fill("M15 66 Q72 57 84 77 Q68 67 50 75Z M85 77 Q101 56 117 73 Q101 66 85 77Z","#aa90dc44");
  c.translate(cx*120,38);
  const silver = c.createLinearGradient(0,-22,0,22);
  silver.addColorStop(0,"#fff9d8"); silver.addColorStop(.52,"#f7ffff"); silver.addColorStop(1,"#a1c6fb");
  fill("M-15 0 A15 15 0 1 0 15 0 A15 15 0 1 0 -15 0Z M-13 0 A13 13 0 1 0 13 0 A13 13 0 1 0 -13 0Z",silver);
  fill("M0 -33 L1 -23 H-1Z M0 33 L1 23 H-1Z M-68 0 L-22 -1 V1Z M28 0 L22 -1 V1Z",silver);
  fill("M0 -22 L5 -5 L21 0 L5 5 L0 22 L-5 5 L-21 0 L-5 -5Z",silver);
  fill("M0 0 V-18 L4 -4Z M0 0 H17 L4 4Z M0 0 V18 L-4 4Z M0 0 H-17 L-4 -4Z","#5171b6");
  c.restore();
}

// One moving reflection for the entire cape, confined to its alpha channel.
function capeSheen(c,period){
  const count = Math.ceil(c.canvas.width/period)+1;
  const light = c.createLinearGradient(-period,0,(count-1)*period,0);
  for (let i=0; i<=count; i++){
    light.addColorStop(i/count,"rgba(219,219,255,.21)");
    if (i<count) light.addColorStop((i+.5)/count,"rgba(28,15,76,.32)");
  }
  return phase => {
    const dx = (phase/(2*Math.PI)%1)*period;
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.translate(dx,0);
    c.fillStyle = light;
    c.fillRect(-dx,0,c.canvas.width,c.canvas.height);
    c.restore();
  };
}
