const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

let win;
const dataDir = path.join(app.getPath('userData'), 'SLLauncher');
const gamesFile = path.join(dataDir, 'games.json');
const settingsFile = path.join(dataDir, 'settings.json');
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, value) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 920, minHeight: 640,
    title: 'SL Launcher', backgroundColor: '#080D16',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(() => { createWindow(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.handle('load-data', () => ({ games: readJson(gamesFile, []), settings: readJson(settingsFile, {}) }));
ipcMain.handle('save-games', (_e, games) => { writeJson(gamesFile, games); return true; });
ipcMain.handle('save-settings', (_e, settings) => { writeJson(settingsFile, settings); return true; });
ipcMain.handle('add-game', async () => {
  const result = await dialog.showOpenDialog(win, { title: 'Выбери файл запуска игры', properties: ['openFile'], filters: [{ name: 'Программы Windows', extensions: ['exe'] }] });
  if (result.canceled || !result.filePaths[0]) return null;
  const p = result.filePaths[0]; return { name: path.basename(p, path.extname(p)).replace(/[_-]/g, ' '), path: p };
});
ipcMain.handle('launch-game', (_e, gamePath) => {
  if (!fs.existsSync(gamePath)) return { ok: false, error: 'Файл не найден. Возможно, игру переместили.' };
  try { const child = spawn(gamePath, [], { cwd: path.dirname(gamePath), detached: true, stdio: 'ignore' }); child.unref(); return { ok: true }; }
  catch (err) { return { ok: false, error: err.message }; }
});
ipcMain.handle('show-game-files', async (_e, gamePath) => {
  const folder = path.dirname(gamePath);
  if (!fs.existsSync(folder)) return { ok: false, error: 'Папка игры не найдена.' };
  const err = await shell.openPath(folder); return { ok: !err, error: err || '' };
});
ipcMain.handle('open-external', (_e, url) => {
  if (typeof url !== 'string' || !/^https:\/\//i.test(url)) return false;
  shell.openExternal(url); return true;
});
