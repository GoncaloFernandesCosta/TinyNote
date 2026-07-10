const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

let mainWindow;
const gotTheLock = app.requestSingleInstanceLock();
const fileToOpen = process.argv.find(a => a !== process.execPath && !a.startsWith('--') && !a.startsWith('-') && path.extname(a) !== '');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 600,
    minHeight: 400,
    title: 'TinyNote',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile('index.html');
  Menu.setApplicationMenu(Menu.buildFromTemplate(buildMenu()));

  if (fileToOpen) {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('open-file-path', path.resolve(fileToOpen));
    });
  }
}

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    const argFile = argv.find(a => a !== process.execPath && !a.startsWith('--') && !a.startsWith('-') && path.extname(a) !== '');
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (argFile) {
        mainWindow.webContents.send('open-file-path', path.resolve(argFile));
      }
    }
  });
}

function buildMenu() {
  return [
    {
      label: 'File',
      submenu: [
        { label: 'New File', accelerator: 'CmdOrCtrl+N', click: () => mainWindow.webContents.send('menu-action', 'new-file') },
        { label: 'Open File...', accelerator: 'CmdOrCtrl+O', click: () => mainWindow.webContents.send('menu-action', 'open-file') },
        { label: 'Open Folder...', accelerator: 'CmdOrCtrl+Shift+O', click: () => mainWindow.webContents.send('menu-action', 'open-folder') },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => mainWindow.webContents.send('menu-action', 'save') },
        { label: 'Save As...', accelerator: 'CmdOrCtrl+Shift+S', click: () => mainWindow.webContents.send('menu-action', 'save-as') },
        { type: 'separator' },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: () => mainWindow.webContents.send('menu-action', 'close-tab') },
        { label: 'Close All Tabs', accelerator: 'CmdOrCtrl+Shift+W', click: () => mainWindow.webContents.send('menu-action', 'close-all-tabs') },
        { type: 'separator' },
        { label: 'Exit', accelerator: 'Alt+F4', role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { type: 'separator' },
        { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Find', accelerator: 'CmdOrCtrl+F', click: () => mainWindow.webContents.send('menu-action', 'find') },
        { label: 'Replace', accelerator: 'CmdOrCtrl+H', click: () => mainWindow.webContents.send('menu-action', 'replace') },
        { label: 'Find Next', accelerator: 'F3', click: () => mainWindow.webContents.send('menu-action', 'find-next') },
        { label: 'Find Previous', accelerator: 'Shift+F3', click: () => mainWindow.webContents.send('menu-action', 'find-prev') },
      ],
    },
    {
      label: 'Selection',
      submenu: [
        { label: 'Select Line', accelerator: 'CmdOrCtrl+L', click: () => mainWindow.webContents.send('menu-action', 'select-line') },
        { label: 'Select Next Occurrence', accelerator: 'CmdOrCtrl+D', click: () => mainWindow.webContents.send('menu-action', 'select-next') },
        { label: 'Select All Occurrences', accelerator: 'CmdOrCtrl+Shift+L', click: () => mainWindow.webContents.send('menu-action', 'select-all-occurrences') },
        { type: 'separator' },
        { label: 'Toggle Comment', accelerator: 'CmdOrCtrl+/', click: () => mainWindow.webContents.send('menu-action', 'toggle-comment') },
        { label: 'Indent', accelerator: 'Tab', click: () => mainWindow.webContents.send('menu-action', 'indent') },
        { label: 'Outdent', accelerator: 'Shift+Tab', click: () => mainWindow.webContents.send('menu-action', 'outdent') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+B', click: () => mainWindow.webContents.send('menu-action', 'toggle-sidebar') },
        { label: 'Toggle Markdown Preview', accelerator: 'CmdOrCtrl+Shift+M', click: () => mainWindow.webContents.send('menu-action', 'toggle-preview') },
        { type: 'separator' },
        {
          label: 'Theme',
          submenu: [
            { label: 'Dark Theme', accelerator: 'CmdOrCtrl+Shift+T', click: () => mainWindow.webContents.send('menu-action', 'theme-dark') },
            { label: 'Light Theme', click: () => mainWindow.webContents.send('menu-action', 'theme-light') },
            { type: 'separator' },
            { label: 'Load Custom Theme (JSON)...', click: () => mainWindow.webContents.send('menu-action', 'theme-custom-load') },
            { label: 'Remove Custom Theme', click: () => mainWindow.webContents.send('menu-action', 'theme-custom-remove') },
          ],
        },
        { type: 'separator' },
        { label: 'Command Palette...', accelerator: 'CmdOrCtrl+Shift+P', click: () => mainWindow.webContents.send('menu-action', 'command-palette') },
        { type: 'separator' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'resetZoom' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About TinyNote',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About TinyNote',
              message: 'TinyNote v1.0.0',
              detail: 'A cross-platform code editor built with Electron & CodeMirror.\n\nKeyboard Shortcuts: Ctrl+Shift+K',
            });
          },
        },
        { type: 'separator' },
        { label: 'Keyboard Shortcuts', accelerator: 'CmdOrCtrl+Shift+K', click: () => mainWindow.webContents.send('menu-action', 'show-shortcuts') },
      ],
    },
  ];
}

ipcMain.handle('read-file', async (_e, filePath) => {
  try {
    return { success: true, content: await fs.promises.readFile(filePath, 'utf-8') };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('write-file', async (_e, filePath, content) => {
  try {
    await fs.promises.writeFile(filePath, content, 'utf-8');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('list-dir', async (_e, dirPath) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const items = entries
      .filter(e => !e.name.startsWith('.'))
      .map(e => ({
        name: e.name,
        path: path.join(dirPath, e.name),
        isDirectory: e.isDirectory(),
        isFile: e.isFile(),
      }));
    items.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return { success: true, items };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-file-info', async (_e, filePath) => {
  try {
    const s = await fs.promises.stat(filePath);
    return { success: true, info: { size: s.size, isDirectory: s.isDirectory(), isFile: s.isFile(), modified: s.mtimeMs } };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('rename-item', async (_e, oldPath, newPath) => {
  try {
    await fs.promises.rename(oldPath, newPath);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('delete-item', async (_e, targetPath) => {
  try {
    await fs.promises.rm(targetPath, { recursive: true, force: true });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('create-file', async (_e, filePath) => {
  try {
    await fs.promises.writeFile(filePath, '', 'utf-8');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('create-folder', async (_e, dirPath) => {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('show-open-dialog', async (_e, options) => {
  return dialog.showOpenDialog(mainWindow, options);
});

ipcMain.handle('show-save-dialog', async (_e, options) => {
  return dialog.showSaveDialog(mainWindow, options);
});

ipcMain.handle('get-home-dir', () => os.homedir());
ipcMain.handle('get-cwd', () => process.cwd());
ipcMain.handle('get-documents-path', () => path.join(os.homedir(), 'Documents'));
ipcMain.handle('show-item-in-folder', (_e, targetPath) => shell.showItemInFolder(targetPath));
ipcMain.handle('path-exists', async (_e, targetPath) => {
  try { await fs.promises.access(targetPath); return true; } catch { return false; }
});

let menuVisible = false;

ipcMain.handle('show-menu', () => {
  if (mainWindow) {
    menuVisible = !menuVisible;
    mainWindow.setMenuBarVisibility(menuVisible);
    mainWindow.setAutoHideMenuBar(!menuVisible);
  }
});

ipcMain.handle('read-json-file', async (_e, filePath) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return { success: true, data: JSON.parse(content) };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
