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
require('esbuild').buildSync({
  entryPoints:[path.join(__dirname,'window.js')], outfile:path.join(out,'window.js'),
  bundle:true, platform:'browser', format:'iife', target:['chrome109','safari15']
});
fs.copyFileSync(path.join(__dirname,'window.css'),path.join(out,'window.css'));
// Desktop webviews have no collapsing navigation bars. vh/vw also work
// on Monterey 12.0, where dynamic viewport units invalidate entire calc()s.
function desktopCSS(source) {
  return source.replace(/(\d)[dsl]v([hw])\b/g, '$1v$2')
    .replace(/(?<![-\w])backdrop-filter\s*:\s*([^;}]+)/g, '-webkit-backdrop-filter:$1;backdrop-filter:$1');
}
for (const name of ['index.html', 'arena/index.html']) {
  const prefix = name.startsWith('arena/') ? '../' : './';
  let html = fs.readFileSync(path.join(root, name), 'utf8');
  html = html.replace(/<link[^>]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/g, '');
  html = html.replace('</head>', '<link rel="stylesheet" href="' + prefix + 'fonts.css">\n</head>');
  // Keep the installed version free of executable inline HTML under CSP.
  const styles = /<style>([\s\S]*?)<\/style>/;
  const cssSource = html.match(styles);
  if (!cssSource) throw Error('Missing styles in ' + name);
  fs.writeFileSync(path.join(out,path.dirname(name),'core.css'),desktopCSS(cssSource[1]));
  html = html.replace(styles, '<link rel="stylesheet" href="core.css">');
  const core = /<script>([\s\S]*?)<\/script>/g;
  const scripts = [...html.matchAll(core)];
  if (scripts.length !== 1) throw Error('Expected a single game entrypoint in ' + name);
  fs.writeFileSync(path.join(out, path.dirname(name), 'core.js'),
    scripts[0][1] + '\nwindow.alisaDesktop?.firstFrame();\n');
  html = html.replace(core, '<script src="' + prefix + 'window.js"></script><script src="core.js"></script>');
  html = html.replace('</head>', '<link rel="stylesheet" href="' + prefix + 'window.css">\n</head>');
  fs.writeFileSync(path.join(out, name), html);
}
console.log('Desktop game prepared with offline fonts and widescreen styles.');
