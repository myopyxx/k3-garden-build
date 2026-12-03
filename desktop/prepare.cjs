const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'game');
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(path.join(out, 'arena'), {recursive: true});
for (const name of ['icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']) {
  fs.copyFileSync(path.join(root, name), path.join(out, name));
}
let css = '';
for (const [family, styles] of [
  ['great-vibes', ['400.css']], ['unbounded', ['400.css', '600.css', '800.css']],
  ['cormorant-garamond', ['500-italic.css', '600-italic.css']]
]) {
  const dir = path.join(root, 'node_modules', '@fontsource', family);
  for (const style of styles) {
    css += fs.readFileSync(path.join(dir, style), 'utf8').replace(/url\(\.\/files\/([^)]+)\)/g, (_, file) => {
      fs.mkdirSync(path.join(out, 'fonts'), {recursive: true});
      fs.copyFileSync(path.join(dir, 'files', file), path.join(out, 'fonts', file));
      return 'url("./fonts/' + file + '")';
    });
  }
  fs.mkdirSync(path.join(out, 'licenses'), {recursive: true});
  fs.copyFileSync(path.join(dir, 'LICENSE'), path.join(out, 'licenses', family + '.txt'));
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);
fs.copyFileSync(path.join(__dirname, 'widescreen.css'), path.join(out, 'widescreen.css'));
for (const name of ['index.html', 'arena/index.html']) {
  const prefix = name.startsWith('arena/') ? '../' : './';
  let html = fs.readFileSync(path.join(root, name), 'utf8');
  html = html.replace(/<link[^>]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/g, '');
  html = html.replace('</head>', '<link rel="stylesheet" href="' + prefix + 'fonts.css">\n<link rel="stylesheet" href="' + prefix + 'widescreen.css">\n</head>');
  fs.writeFileSync(path.join(out, name), html);
}
console.log('Desktop game prepared with offline fonts and widescreen styles.');
