const {app, BrowserWindow, Menu, net, protocol, shell, screen, dialog} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const origin = 'alisa://game';
const root = path.join(__dirname, 'game');
protocol.registerSchemesAsPrivileged([
  {scheme: 'alisa', privileges: {standard: true, secure: true, supportFetchAPI: true}}
]);
// Keep saves independent of the executable's name, version and extraction directory.
if (!app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'), 'AlisaDiaries'));
}
let mainWindow;
const internal = url => {
  try { const u = new URL(url); return u.protocol === 'alisa:' && u.host === 'game'; }
  catch { return false; }
};
function openExternal(url) {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
}
function createWindow() {
  const {width, height} = screen.getPrimaryDisplay().workAreaSize;
  mainWindow = new BrowserWindow({
    title: 'Дневники Алисы',
    width: Math.min(1440, width), height: Math.min(1000, height),
    minWidth: 800, minHeight: 600, backgroundColor: '#120e26',
    icon: path.join(root, 'icon-512.png'), show: false,
    webPreferences: {nodeIntegration: false, contextIsolation: true, sandbox: true}
  });
  const fit = () => {
    const [, h] = mainWindow.getContentSize();
    mainWindow.webContents.setZoomFactor(Math.max(1, Math.min(2.5, h / 900)));
  };
  mainWindow.on('resize', fit);
  mainWindow.webContents.on('did-finish-load', fit);
  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    openExternal(url);
    return {action: 'deny'};
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!internal(url)) { event.preventDefault(); openExternal(url); }
  });
  mainWindow.webContents.on('will-attach-webview', event => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || input.code === 'F11') { event.preventDefault(); mainWindow.setFullScreen(!mainWindow.isFullScreen()); }
    if (input.key === 'Escape' && mainWindow.isFullScreen()) {
      event.preventDefault(); mainWindow.setFullScreen(false);
    }
  });
  mainWindow.once('ready-to-show', () => { mainWindow.show(); mainWindow.maximize(); });
  mainWindow.loadURL(origin + '/');
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });
  app.whenReady().then(() => {
    protocol.handle('alisa', request => {
      const url = new URL(request.url);
      if (!internal(request.url)) return new Response('Not found', {status: 404});
      let pathname;
      try { pathname = decodeURIComponent(url.pathname); }
      catch { return new Response('Invalid path', {status: 400}); }
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) return new Response('Forbidden', {status: 403});
      return net.fetch(pathToFileURL(file).href);
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label: 'Игра', submenu: [
        {label: 'На главную', click: () => mainWindow.loadURL(origin + '/')},
        {type: 'separator'}, {label: 'Выход', role: 'quit'}
      ]},
      {label: 'Вид', submenu: [
        {label: 'Полный экран (F11)', click: () => mainWindow.setFullScreen(!mainWindow.isFullScreen())},
        {label: 'Перезагрузить', role: 'reload'}
      ]}
    ]));
    createWindow();
  }).catch(error => { dialog.showErrorBox('Не удалось запустить игру', error.message); app.quit(); });
  app.on('window-all-closed', () => app.quit());
}
