const state = {
  currentFolder: null,
  openFiles: [],
  activeFilePath: null,
  editor: null,
  dirtyFiles: new Set(),
  sidebarVisible: true,
  suppressDirty: false,
  contextTarget: null,
  theme: localStorage.getItem('tinynote-theme') || 'dark',
  customTheme: JSON.parse(localStorage.getItem('tinynote-custom-theme') || 'null'),
  previewVisible: false,
  previewDebounce: null,
  expandedFolders: new Set(),
};

function basename(p) { return p.replace(/\\/g, '/').split('/').pop(); }
function dirname(p) { return p.replace(/\\/g, '/').split('/').slice(0, -1).join('/'); }
function extname(p) {
  const b = basename(p);
  const i = b.lastIndexOf('.');
  return i === -1 ? '' : b.slice(i).toLowerCase();
}
function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.remove(); }, 2500);
}

function getLanguage(filePath) {
  const map = {
    '.js':'javascript','.jsx':'jsx','.mjs':'javascript','.cjs':'javascript',
    '.ts':'javascript','.tsx':'jsx','.py':'python','.html':'htmlmixed','.htm':'htmlmixed',
    '.css':'css','.scss':'css','.less':'css','.json':'json','.xml':'xml','.md':'markdown',
    '.markdown':'markdown','.c':'clike','.cpp':'clike','.h':'clike','.hpp':'clike',
    '.java':'clike','.cs':'clike','.sql':'sql','.php':'php','.rb':'ruby','.go':'go',
    '.yaml':'yaml','.yml':'yaml','.sh':'shell','.bash':'shell','.zsh':'shell',
    '.bat':'shell','.ps1':'shell','.txt':'text','.gitignore':'text','.env':'text',
    '.svg':'xml','.kt':'clike','.swift':'clike','.rs':'clike','.r':'r',
  };
  return map[extname(filePath)] || 'text';
}

const langDisplay = {
  javascript:'JavaScript',jsx:'JSX',python:'Python',htmlmixed:'HTML',
  css:'CSS',json:'JSON',xml:'XML',markdown:'Markdown',clike:'C-Like',
  sql:'SQL',php:'PHP',ruby:'Ruby',go:'Go',yaml:'YAML',shell:'Shell',text:'Plain Text',
};

function getIconClass(filePath) {
  const map = {
    '.js':'icon-js','.jsx':'icon-jsx','.ts':'icon-ts','.tsx':'icon-ts',
    '.py':'icon-py','.html':'icon-html','.htm':'icon-html','.css':'icon-css',
    '.scss':'icon-css','.json':'icon-json','.md':'icon-md','.xml':'icon-xml',
    '.c':'icon-c','.cpp':'icon-cpp','.h':'icon-c','.java':'icon-java',
    '.sql':'icon-sql','.php':'icon-php','.rb':'icon-rb','.go':'icon-go',
    '.yaml':'icon-yaml','.yml':'icon-yaml','.sh':'icon-sh','.bash':'icon-sh',
  };
  return map[extname(filePath)] || 'icon-file';
}

document.addEventListener('DOMContentLoaded', async () => {
  setupResizeHandle();
  setupWelcomeButtons();
  setupCommandPalette();
  setupContextMenu();
  setupGlobalShortcuts();
  setupMenuListener();
  setupRefreshBtn();
  setupMenuBtn();
  setupModalClose();
  setupPreviewBtn();
  setupThemeBtn();
  setupExplorerSearch();

  applyTheme(state.theme);
  setupFolderPathInput();
  const docsPath = await api.getDocumentsPath();
  const lastFolder = localStorage.getItem('tinynote-last-folder');
  let startFolder = docsPath;
  if (lastFolder) {
    const exists = await api.pathExists(lastFolder);
    if (exists) startFolder = lastFolder;
  }
  await openFolder(startFolder);
});

function setupRefreshBtn() {
  document.getElementById('refresh-btn').addEventListener('click', () => {
    if (state.currentFolder) refreshExplorer();
  });
  document.getElementById('new-file-btn').addEventListener('click', () => {
    if (state.currentFolder) createNewFile(state.currentFolder);
  });
  document.getElementById('new-folder-btn').addEventListener('click', () => {
    if (state.currentFolder) createNewFolder(state.currentFolder);
  });
  document.getElementById('collapse-sidebar-btn').addEventListener('click', toggleSidebar);
}

function setupMenuBtn() {
  document.getElementById('menu-btn').addEventListener('click', () => {
    api.showMenu();
  });
}

function setupModalClose() {
  document.getElementById('modal-close').addEventListener('click', hideShortcutsModal);
  document.querySelector('.modal-overlay')?.addEventListener('click', hideShortcutsModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideShortcutsModal();
  });
}

function hideShortcutsModal() {
  document.getElementById('shortcuts-modal').classList.add('hidden');
}

function showShortcutsModal() {
  const m = document.getElementById('shortcuts-modal');
  const b = document.getElementById('shortcuts-body');

  const groups = [
    {
      title: 'General',
      items: [
        ['Ctrl+N', 'New File'],
        ['Ctrl+O', 'Open File'],
        ['Ctrl+Shift+O', 'Open Folder'],
        ['Ctrl+S', 'Save'],
        ['Ctrl+Shift+S', 'Save As'],
        ['Ctrl+W', 'Close Tab'],
        ['Ctrl+Shift+W', 'Close All Tabs'],
        ['Ctrl+Shift+P', 'Command Palette'],
        ['Ctrl+B', 'Toggle Sidebar'],
        ['Ctrl+Shift+K', 'Show Shortcuts'],
        ['Alt', 'Show Menu Bar'],
      ],
    },
    {
      title: 'Editing',
      items: [
        ['Ctrl+Z', 'Undo'],
        ['Ctrl+Y', 'Redo'],
        ['Ctrl+X', 'Cut'],
        ['Ctrl+C', 'Copy'],
        ['Ctrl+V', 'Paste'],
        ['Ctrl+A', 'Select All'],
        ['Ctrl+D', 'Select Next Occurrence'],
        ['Ctrl+Shift+L', 'Select All Occurrences'],
        ['Ctrl+L', 'Select Line'],
        ['Ctrl+/', 'Toggle Comment'],
      ],
    },
    {
      title: 'Search',
      items: [
        ['Ctrl+F', 'Find'],
        ['Ctrl+H', 'Replace'],
        ['F3', 'Find Next'],
        ['Shift+F3', 'Find Previous'],
        ['Ctrl+G', 'Go to Line'],
      ],
    },
    {
      title: 'View',
      items: [
        ['Ctrl+B', 'Toggle Sidebar'],
        ['Ctrl+Shift+M', 'Toggle Markdown Preview'],
        ['Ctrl+Shift+P', 'Command Palette'],
        ['Ctrl+Shift+T', 'Toggle Theme (Dark/Light)'],
        ['Ctrl+Plus', 'Zoom In'],
        ['Ctrl+Minus', 'Zoom Out'],
        ['Ctrl+0', 'Reset Zoom'],
        ['F11', 'Toggle Fullscreen'],
      ],
    },
  ];

  b.innerHTML = groups.map(g => `
    <div class="shortcut-group">
      <div class="shortcut-group-title">${g.title}</div>
      ${g.items.map(([key, action]) => `
        <div class="shortcut-row">
          <span class="action">${action}</span>
          <span class="key">${key}</span>
        </div>
      `).join('')}
    </div>
  `).join('');

  m.classList.remove('hidden');
}

/* ========== THEME ========== */

function applyTheme(theme) {
  state.theme = theme;
  localStorage.setItem('tinynote-theme', theme);
  document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
  document.getElementById('dark-theme').disabled = theme !== 'dark';
  document.getElementById('light-theme').disabled = theme !== 'light';

  if (state.customTheme && theme === 'custom') {
    const vars = state.customTheme;
    const root = document.documentElement;
    Object.keys(vars).forEach(key => {
      root.style.setProperty(`--${key}`, vars[key]);
    });
    document.documentElement.setAttribute('data-theme', 'custom');
    document.getElementById('dark-theme').disabled = true;
    document.getElementById('light-theme').disabled = true;
    if (state.editor) {
      state.editor.setOption('theme', vars['cm-theme'] || 'material-darker');
      state.editor.refresh();
    }
  } else {
    if (state.theme !== 'custom') {
      document.documentElement.removeAttribute('style');
    }
    if (state.editor) {
      state.editor.setOption('theme', theme === 'light' ? 'idea' : 'material-darker');
      state.editor.refresh();
    }
  }
  document.getElementById('status-theme').textContent = theme === 'custom' ? (state.customTheme?.name || 'CUSTOM') : (theme === 'light' ? 'LIGHT' : 'DARK');
  document.getElementById('theme-btn').classList.toggle('active', theme === 'light' || theme === 'custom');
}

function toggleTheme() {
  const themes = ['dark', 'light'];
  if (state.customTheme) themes.push('custom');
  const idx = themes.indexOf(state.theme);
  const next = themes[(idx + 1) % themes.length];
  applyTheme(next);
}

async function loadCustomTheme() {
  const result = await api.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePaths || !result.filePaths[0]) return;

  const jsonResult = await api.readJsonFile(result.filePaths[0]);
  if (!jsonResult.success) {
    showToast('Error reading theme: ' + jsonResult.error);
    return;
  }

  const data = jsonResult.data;
  if (!data || typeof data !== 'object') {
    showToast('Invalid theme file format');
    return;
  }

  state.customTheme = data;
  localStorage.setItem('tinynote-custom-theme', JSON.stringify(data));
  applyTheme('custom');
  showToast(`Theme "${data.name || 'Custom'}" loaded`);
}

function removeCustomTheme() {
  state.customTheme = null;
  localStorage.removeItem('tinynote-custom-theme');
  applyTheme('dark');
  showToast('Custom theme removed');
}

/* ========== MD PREVIEW ========== */

function setupPreviewBtn() {
  document.getElementById('preview-btn').addEventListener('click', togglePreview);
}

function setupThemeBtn() {
  document.getElementById('theme-btn').addEventListener('click', toggleTheme);
  document.getElementById('status-theme').addEventListener('click', toggleTheme);
}

function togglePreview() {
  if (!state.activeFilePath || getLanguage(state.activeFilePath) !== 'markdown') {
    showToast('Open a .md file first');
    return;
  }
  state.previewVisible = !state.previewVisible;
  const preview = document.getElementById('md-preview');
  const editorEl = document.querySelector('#editor-container .CodeMirror');
  preview.classList.toggle('hidden', !state.previewVisible);
  document.getElementById('preview-btn').classList.toggle('active', state.previewVisible);
  if (state.previewVisible) {
    preview.style.width = '50%';
    if (editorEl) editorEl.style.width = '50%';
    renderPreview();
  } else {
    preview.style.width = '';
    if (editorEl) editorEl.style.width = '';
  }
  if (state.editor) setTimeout(() => state.editor.refresh(), 50);
}

function renderPreview() {
  const preview = document.getElementById('md-preview');
  if (!preview || preview.classList.contains('hidden')) return;
  const content = state.editor ? state.editor.getValue() : '';
  try {
    preview.innerHTML = marked.parse(content);
    preview.querySelectorAll('pre code').forEach(block => {
      block.style.display = 'block';
    });
  } catch {
    preview.innerHTML = '<p style="color:var(--accent-red)">Error rendering markdown</p>';
  }
}

function debouncedRenderPreview() {
  if (state.previewDebounce) clearTimeout(state.previewDebounce);
  state.previewDebounce = setTimeout(renderPreview, 300);
}

/* ========== FILE EXPLORER ========== */

async function openFolder(dirPath) {
  state.currentFolder = dirPath;
  localStorage.setItem('tinynote-last-folder', dirPath);
  document.getElementById('folder-path').value = dirPath;
  document.title = `TinyNote - ${dirPath}`;
  await refreshExplorer();
}

function setupFolderPathInput() {
  const input = document.getElementById('folder-path');
  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      const exists = await api.pathExists(val);
      if (exists) {
        await openFolder(val);
      } else {
        showToast('Path does not exist: ' + val);
        input.value = state.currentFolder || '';
      }
    } else if (e.key === 'Escape') {
      input.value = state.currentFolder || '';
      input.blur();
    }
  });
  input.addEventListener('blur', () => {
    input.value = state.currentFolder || '';
  });
}

async function refreshExplorer() {
  const explorer = document.getElementById('file-explorer');
  explorer.innerHTML = '';
  document.getElementById('explorer-search').value = '';
  if (!state.currentFolder) return;
  const result = await api.listDir(state.currentFolder);
  if (result.success) {
    renderTree(explorer, result.items, 0, state.currentFolder);
  } else {
    explorer.innerHTML = '<div class="welcome-msg">Error reading folder</div>';
  }
}

async function renderTree(parent, items, depth, parentPath) {
  parent._loaded = true;
  for (const item of items) {
    const node = document.createElement('div');
    node.className = 'tree-node';

    const header = document.createElement('div');
    header.className = 'tree-node-header';
    header.style.paddingLeft = `${8 + depth * 16}px`;

    if (item.isDirectory) {
      const arrow = document.createElement('span');
      arrow.className = 'tree-arrow';
      arrow.textContent = '\u25B6';
      header.appendChild(arrow);

      header.addEventListener('click', () => toggleFolder(node, item.path, depth + 1));
      header.addEventListener('contextmenu', (e) => {
        e.stopPropagation();
        showContextMenu(e.clientX, e.clientY, item.path, true);
      });

      const children = document.createElement('div');
      children.className = 'tree-children';
      node.appendChild(header);
      node.appendChild(children);
    } else {
      const arrow = document.createElement('span');
      arrow.className = 'tree-arrow hidden';
      arrow.textContent = '\u00A0';
      header.appendChild(arrow);

      header.addEventListener('click', () => openFile(item.path));
      header.addEventListener('contextmenu', (e) => {
        e.stopPropagation();
        showContextMenu(e.clientX, e.clientY, item.path, false);
      });

      node.appendChild(header);
    }

    const name = document.createElement('span');
    name.className = 'tree-name';
    name.textContent = item.name;
    header.appendChild(name);

    header.dataset.path = item.path;
    parent.appendChild(node);

    if (item.isDirectory && state.expandedFolders.has(item.path)) {
      await toggleFolder(node, item.path, depth + 1);
    }
  }
}

async function toggleFolder(node, folderPath, depth) {
  const children = node.querySelector('.tree-children');
  const arrow = node.querySelector('.tree-arrow');

  if (children.classList.contains('open')) {
    children.classList.remove('open');
    arrow.classList.remove('expanded');
    state.expandedFolders.delete(folderPath);
    return;
  }

  if (!children._loaded) {
    const result = await api.listDir(folderPath);
    if (result.success) {
      await renderTree(children, result.items, depth, folderPath);
    }
  }

  children.classList.add('open');
  arrow.classList.add('expanded');
  state.expandedFolders.add(folderPath);

  const searchVal = document.getElementById('explorer-search').value.trim();
  if (searchVal) {
    const childNodes = [...children.querySelectorAll(':scope > .tree-node')];
    childNodes.forEach(c => {
      walkAndFilter(c, searchVal.toLowerCase(), searchVal.startsWith('.'));
    });
  }
}

function selectFileInTree(filePath) {
  document.querySelectorAll('.tree-node-header').forEach(el => el.classList.remove('active'));
  const header = document.querySelector(`.tree-node-header[data-path="${CSS.escape(filePath)}"]`);
  if (header) header.classList.add('active');
}

/* ========== EXPLORER SEARCH ========== */

function setupExplorerSearch() {
  const input = document.getElementById('explorer-search');
  let debounce = null;
  input.addEventListener('input', () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => filterExplorer(input.value), 150);
  });
}

function filterExplorer(query) {
  const allNodes = [...document.querySelectorAll('#file-explorer > .tree-node')];
  if (!allNodes.length) return;

  const lower = query.trim().toLowerCase();
  const isTypeSearch = lower.startsWith('.');

  allNodes.forEach(node => walkAndFilter(node, lower, isTypeSearch));
}

function walkAndFilter(node, query, isTypeSearch) {
  const nameEl = node.querySelector(':scope > .tree-node-header > .tree-name');
  if (!nameEl) return;

  const name = nameEl.textContent;
  let match = false;

  if (!query) {
    match = true;
  } else if (isTypeSearch) {
    match = name.toLowerCase().endsWith(query) || name.toLowerCase().includes(query);
  } else {
    match = name.toLowerCase().includes(query);
  }

  const children = node.querySelector(':scope > .tree-children');
  if (children) {
    const childNodes = [...children.querySelectorAll(':scope > .tree-node')];
    if (childNodes.length) {
      let childMatch = false;
      childNodes.forEach(c => {
        if (walkAndFilter(c, query, isTypeSearch)) childMatch = true;
      });

      if (!query) {
        children.style.display = '';
        const arrow = node.querySelector(':scope > .tree-node-header > .tree-arrow');
        if (arrow) arrow.classList.remove('expanded');
      } else if (childMatch) {
        match = true;
        children.style.display = 'block';
        const arrow = node.querySelector(':scope > .tree-node-header > .tree-arrow');
        if (arrow) arrow.classList.add('expanded');
      } else {
        children.style.display = 'none';
      }
    }
  }

  node.style.display = match ? '' : 'none';
  if (nameEl.closest('.tree-node-header')) {
    nameEl.closest('.tree-node-header').dataset.match = match ? '1' : '0';
  }
  return match;
}

/* ========== TABS ========== */

function renderTabs() {
  const container = document.getElementById('tabs-container');
  container.innerHTML = '';

  for (const file of state.openFiles) {
    const tab = document.createElement('div');
    tab.className = 'tab' + (file.path === state.activeFilePath ? ' active' : '') + (state.dirtyFiles.has(file.path) ? ' dirty' : '');
    tab.dataset.path = file.path;

    const name = document.createElement('span');
    name.className = 'tab-name';
    name.textContent = basename(file.path);
    tab.appendChild(name);

    const close = document.createElement('span');
    close.className = 'tab-close';
    close.textContent = '\u00D7';
    close.addEventListener('click', (e) => { e.stopPropagation(); closeTab(file.path); });
    tab.appendChild(close);

    tab.addEventListener('click', () => switchToTab(file.path));
    tab.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        e.stopPropagation();
        closeTab(file.path);
      }
    });
    tab.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeTab(file.path);
    });

    container.appendChild(tab);
  }
}

function switchToTab(filePath) {
  if (state.activeFilePath === filePath) return;

  if (state.activeFilePath && state.editor) {
    const idx = state.openFiles.findIndex(f => f.path === state.activeFilePath);
    if (idx !== -1) state.openFiles[idx].content = state.editor.getValue();
  }

  state.activeFilePath = filePath;
  renderTabs();

  const fileData = state.openFiles.find(f => f.path === filePath);
  if (fileData) {
    ensureEditor();
    state.suppressDirty = true;
    state.editor.setValue(fileData.content || '');
    state.editor.clearHistory();
    state.editor.setOption('mode', getLanguage(filePath));
    state.editor.refresh();
    state.suppressDirty = false;
  }

  selectFileInTree(filePath);
  updateStatusBar();
  if (state.previewVisible && getLanguage(filePath) === 'markdown') {
    renderPreview();
  } else if (state.previewVisible) {
    state.previewVisible = false;
    document.getElementById('md-preview').classList.add('hidden');
    document.getElementById('preview-btn').classList.remove('active');
    const editorEl = document.querySelector('#editor-container .CodeMirror');
    if (editorEl) editorEl.style.width = '';
  }
}

async function closeTab(filePath) {
  const idx = state.openFiles.findIndex(f => f.path === filePath);
  if (idx === -1) return;

  if (state.dirtyFiles.has(filePath)) {
    const name = basename(filePath);
    showToast(`Unsaved changes in ${name}. Use Ctrl+S to save first.`);
    return;
  }

  state.openFiles.splice(idx, 1);
  state.dirtyFiles.delete(filePath);

  if (state.previewVisible && state.activeFilePath === filePath) {
    state.previewVisible = false;
    document.getElementById('md-preview').classList.add('hidden');
    document.getElementById('preview-btn').classList.remove('active');
    const editorEl = document.querySelector('#editor-container .CodeMirror');
    if (editorEl) editorEl.style.width = '';
  }

  if (state.activeFilePath === filePath) {
    if (state.openFiles.length > 0) {
      const newIdx = Math.min(idx, state.openFiles.length - 1);
      switchToTab(state.openFiles[newIdx].path);
    } else {
      state.activeFilePath = null;
      if (state.editor) {
        state.editor.setValue('');
        state.editor.setOption('mode', 'text');
      }
      document.getElementById('welcome-screen').classList.remove('hidden');
      renderTabs();
      updateStatusBar();
    }
  } else {
    renderTabs();
  }
}

async function openFile(filePath) {
  const existing = state.openFiles.find(f => f.path === filePath);
  if (existing) {
    switchToTab(filePath);
    return;
  }

  const result = await api.readFile(filePath);
  if (!result.success) {
    showToast('Error opening file: ' + result.error);
    return;
  }

  state.openFiles.push({ path: filePath, content: result.content });
  state.activeFilePath = filePath;

  document.getElementById('welcome-screen').classList.add('hidden');
  ensureEditor();

  state.suppressDirty = true;
  state.editor.setValue(result.content);
  state.editor.clearHistory();
  state.editor.setOption('mode', getLanguage(filePath));
  state.editor.refresh();
  state.suppressDirty = false;

  renderTabs();
  selectFileInTree(filePath);
  updateStatusBar();
}

/* ========== EDITOR ========== */

function ensureEditor() {
  if (state.editor) return;

  const container = document.getElementById('editor-container');

  state.editor = CodeMirror(container, {
    value: '',
    mode: 'text',
    theme: 'material-darker',
    lineNumbers: true,
    lineWrapping: false,
    indentUnit: 2,
    tabSize: 2,
    indentWithTabs: false,
    matchBrackets: true,
    autoCloseBrackets: true,
    styleActiveLine: true,
    foldGutter: true,
    gutters: ['CodeMirror-foldgutter', 'CodeMirror-linenumbers'],
    extraKeys: {
      'Ctrl-S': () => saveCurrentFile(),
      'Ctrl-N': () => newFile(),
      'Ctrl-O': () => openFileDialog(),
      'Ctrl-Shift-O': () => openFolderDialog(),
      'Ctrl-W': () => closeCurrentTab(),
      'Ctrl-B': () => toggleSidebar(),
      'Ctrl-Shift-P': () => toggleCommandPalette(),
      'Ctrl-Shift-K': () => showShortcutsModal(),
      'Ctrl-Shift-S': () => saveAs(),
      'Ctrl-Shift-M': () => togglePreview(),
      'Ctrl-Shift-T': () => toggleTheme(),
      'Ctrl-Space': 'autocomplete',
    },
  });

  state.editor.on('cursorActivity', updateCursorPosition);
  state.editor.on('change', onEditorChange);
}

function updateCursorPosition() {
  if (!state.editor || !state.activeFilePath) return;
  const cursor = state.editor.getCursor();
  document.getElementById('status-cursor').textContent = `Ln ${cursor.line + 1}, Col ${cursor.ch + 1}`;
}

function updateStatusBar() {
  if (state.activeFilePath) {
    document.getElementById('status-file').textContent = basename(state.activeFilePath);
    const lang = getLanguage(state.activeFilePath);
    document.getElementById('status-lang').textContent = langDisplay[lang] || 'Plain Text';
    document.getElementById('status-cursor').textContent = 'Ln 1, Col 1';
  } else {
    document.getElementById('status-file').textContent = 'No file open';
    document.getElementById('status-lang').textContent = 'Plain Text';
    document.getElementById('status-cursor').textContent = 'Ln 1, Col 1';
  }
  document.getElementById('status-theme').textContent = state.theme === 'light' ? 'LIGHT' : 'DARK';
}

function onEditorChange() {
  if (state.suppressDirty || !state.activeFilePath) return;
  if (!state.dirtyFiles.has(state.activeFilePath)) {
    state.dirtyFiles.add(state.activeFilePath);
    renderTabs();
  }
  if (state.previewVisible && getLanguage(state.activeFilePath) === 'markdown') {
    debouncedRenderPreview();
  }
}

/* ========== SAVE / NEW / OPEN ========== */

async function saveCurrentFile() {
  if (!state.activeFilePath) {
    await saveAs();
    return;
  }

  const content = state.editor ? state.editor.getValue() : '';
  const result = await api.writeFile(state.activeFilePath, content);
  if (result.success) {
    const idx = state.openFiles.findIndex(f => f.path === state.activeFilePath);
    if (idx !== -1) state.openFiles[idx].content = content;
    state.dirtyFiles.delete(state.activeFilePath);
    renderTabs();
    showToast('Saved');
  } else {
    showToast('Error saving: ' + result.error);
  }
}

async function saveAs() {
  const result = await api.showSaveDialog({ defaultPath: state.activeFilePath || undefined });
  if (result.canceled || !result.filePath) return;

  const content = state.editor ? state.editor.getValue() : '';
  const writeResult = await api.writeFile(result.filePath, content);
  if (writeResult.success) {
    const existing = state.openFiles.findIndex(f => f.path === result.filePath);
    if (existing !== -1) state.openFiles.splice(existing, 1);

    state.openFiles.push({ path: result.filePath, content });
    state.dirtyFiles.delete(result.filePath);
    state.activeFilePath = result.filePath;
    state.editor.setOption('mode', getLanguage(result.filePath));
    document.getElementById('welcome-screen').classList.add('hidden');
    ensureEditor();
    renderTabs();
    selectFileInTree(result.filePath);
    updateStatusBar();
    showToast('Saved as ' + basename(result.filePath));

    if (state.currentFolder && result.filePath.startsWith(state.currentFolder)) {
      refreshExplorer();
    }
  }
}

async function newFile() {
  const idx = state.openFiles.length;
  const name = `untitled-${Date.now()}.txt`;
  const path = state.currentFolder ? `${state.currentFolder}/${name}` : name;

  state.openFiles.push({ path, content: '' });
  state.activeFilePath = path;

  document.getElementById('welcome-screen').classList.add('hidden');
  ensureEditor();

  state.suppressDirty = true;
  state.editor.setValue('');
  state.editor.clearHistory();
  state.editor.setOption('mode', 'text');
  state.editor.refresh();
  state.suppressDirty = false;

  renderTabs();
  updateStatusBar();
  state.editor.focus();
  showToast('New file created. Press Ctrl+S to save.');
}

async function openFileDialog() {
  const result = await api.showOpenDialog({
    properties: ['openFile'],
    defaultPath: state.currentFolder || undefined,
  });
  if (result.canceled || !result.filePaths || !result.filePaths[0]) return;
  await openFile(result.filePaths[0]);
}

async function openFolderDialog() {
  const result = await api.showOpenDialog({
    properties: ['openDirectory'],
    defaultPath: state.currentFolder || undefined,
  });
  if (result.canceled || !result.filePaths || !result.filePaths[0]) return;
  await openFolder(result.filePaths[0]);
}

function closeCurrentTab() {
  if (state.activeFilePath) closeTab(state.activeFilePath);
}

/* ========== SIDEBAR ========== */

function toggleSidebar() {
  state.sidebarVisible = !state.sidebarVisible;
  document.getElementById('sidebar').style.display = state.sidebarVisible ? '' : 'none';
  document.getElementById('resize-handle').style.display = state.sidebarVisible ? '' : 'none';
  if (state.editor) setTimeout(() => state.editor.refresh(), 50);
}

/* ========== COMMAND PALETTE ========== */

let commandPaletteVisible = false;
let selectedCommand = -1;

const commands = [
  { name: 'Open File', shortcut: 'Ctrl+O', action: openFileDialog },
  { name: 'Open Folder', shortcut: 'Ctrl+Shift+O', action: openFolderDialog },
  { name: 'New File', shortcut: 'Ctrl+N', action: newFile },
  { name: 'Save', shortcut: 'Ctrl+S', action: saveCurrentFile },
  { name: 'Save As...', shortcut: 'Ctrl+Shift+S', action: saveAs },
  { name: 'Close Tab', shortcut: 'Ctrl+W', action: closeCurrentTab },
  { name: 'Toggle Sidebar', shortcut: 'Ctrl+B', action: toggleSidebar },
  { name: 'Toggle Markdown Preview', shortcut: 'Ctrl+Shift+M', action: togglePreview },
  { name: 'Toggle Theme', shortcut: 'Ctrl+Shift+T', action: toggleTheme },
  { name: 'Load Custom Theme (JSON)', shortcut: '', action: loadCustomTheme },
  { name: 'Remove Custom Theme', shortcut: '', action: removeCustomTheme },
  { name: 'Show Keyboard Shortcuts', shortcut: 'Ctrl+Shift+K', action: showShortcutsModal },
  { name: 'Find', shortcut: 'Ctrl+F', action: () => { if (state.editor) state.editor.execCommand('find'); } },
  { name: 'Replace', shortcut: 'Ctrl+H', action: () => { if (state.editor) state.editor.execCommand('replace'); } },
  { name: 'Go to Line', shortcut: 'Ctrl+G', action: () => { if (state.editor) state.editor.execCommand('jumpToLine'); } },
];

function setupCommandPalette() {
  const input = document.getElementById('command-input');
  const list = document.getElementById('command-list');

  input.addEventListener('input', () => {
    filterCommands(input.value);
  });

  input.addEventListener('keydown', (e) => {
    const items = list.querySelectorAll('.command-item');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedCommand = Math.min(selectedCommand + 1, items.length - 1);
      highlightCommand(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedCommand = Math.max(selectedCommand - 1, 0);
      highlightCommand(items);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(items);
    } else if (e.key === 'Escape') {
      hideCommandPalette();
    }
  });
}

function highlightCommand(items) {
  items.forEach((el, i) => el.classList.toggle('selected', i === selectedCommand));
  if (items[selectedCommand]) items[selectedCommand].scrollIntoView({ block: 'nearest' });
}

function executeCommand(items) {
  if (items[selectedCommand]) {
    items[selectedCommand].click();
  }
}

function filterCommands(query) {
  const list = document.getElementById('command-list');
  const lower = query.toLowerCase();
  const filtered = commands.filter(c => c.name.toLowerCase().includes(lower));

  list.innerHTML = filtered.map((c, i) => `
    <div class="command-item" data-index="${i}">
      <span class="cmd-name">${escapeHtml(c.name)}</span>
      <span class="cmd-shortcut">${c.shortcut}</span>
    </div>
  `).join('');

  selectedCommand = filtered.length > 0 ? 0 : -1;
  list.querySelectorAll('.command-item').forEach((el, i) => {
    if (i === selectedCommand) el.classList.add('selected');
    el.addEventListener('click', () => {
      commands[filtered.indexOf(commands.find(c => c.name === el.querySelector('.cmd-name').textContent))].action();
      hideCommandPalette();
    });
    el.addEventListener('mouseenter', () => {
      selectedCommand = i;
      document.querySelectorAll('.command-item').forEach(e => e.classList.remove('selected'));
      el.classList.add('selected');
    });
  });
}

function toggleCommandPalette() {
  if (commandPaletteVisible) {
    hideCommandPalette();
  } else {
    showCommandPalette();
  }
}

function showCommandPalette() {
  commandPaletteVisible = true;
  const palette = document.getElementById('command-palette');
  palette.classList.remove('hidden');
  document.getElementById('command-input').value = '';
  document.getElementById('command-input').focus();
  filterCommands('');
}

function hideCommandPalette() {
  commandPaletteVisible = false;
  document.getElementById('command-palette').classList.add('hidden');
  if (state.editor) state.editor.focus();
}

/* ========== CONTEXT MENU ========== */

function setupContextMenu() {
  document.addEventListener('click', () => hideContextMenu());
  document.addEventListener('contextmenu', () => hideContextMenu());
  
  const explorer = document.getElementById('file-explorer');
  if (explorer) {
    explorer.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.tree-node-header')) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.currentFolder) {
        showContextMenu(e.clientX, e.clientY, state.currentFolder, true, true);
      }
    });
  }
}

function showContextMenu(x, y, targetPath, isDir, isEmptySpace = false) {
  const ctx = document.getElementById('context-menu');
  const name = basename(targetPath);
  const isOpenFile = state.openFiles.some(f => f.path === targetPath);

  let items = '';
  if (isEmptySpace) {
    items = `
      <div class="context-item" data-action="new-file">New File</div>
      <div class="context-item" data-action="new-folder">New Folder</div>
      <div class="context-separator"></div>
      <div class="context-item" data-action="reveal">Reveal in File Explorer</div>
    `;
  } else if (isDir) {
    items = `
      <div class="context-item" data-action="new-file">New File</div>
      <div class="context-item" data-action="new-folder">New Folder</div>
      <div class="context-separator"></div>
      <div class="context-item" data-action="rename">Rename</div>
      <div class="context-item" data-action="delete">Delete</div>
      <div class="context-separator"></div>
      <div class="context-item" data-action="reveal">Reveal in File Explorer</div>
    `;
  } else {
    items = `
      <div class="context-item" data-action="open">Open</div>
      ${isOpenFile ? '<div class="context-item" data-action="close">Close</div>' : ''}
      <div class="context-separator"></div>
      <div class="context-item" data-action="new-file">New File</div>
      <div class="context-item" data-action="new-folder">New Folder</div>
      <div class="context-separator"></div>
      <div class="context-item" data-action="rename">Rename</div>
      <div class="context-item" data-action="delete">Delete</div>
      <div class="context-separator"></div>
      <div class="context-item" data-action="reveal">Reveal in File Explorer</div>
    `;
  }

  ctx.innerHTML = items;
  ctx.style.left = Math.min(x, window.innerWidth - 200) + 'px';
  ctx.style.top = Math.min(y, window.innerHeight - 200) + 'px';
  ctx.classList.remove('hidden');
  ctx._target = targetPath;
  ctx._isDir = isDir;

  ctx.querySelectorAll('.context-item').forEach(el => {
    el.addEventListener('click', async () => {
      const action = el.dataset.action;
      const path = ctx._target;
      const isDir = ctx._isDir;

      switch (action) {
        case 'open': await openFile(path); break;
        case 'close': closeTab(path); break;
        case 'new-file': createNewFile(isDir || isEmptySpace ? path : dirname(path)); break;
        case 'new-folder': createNewFolder(isDir || isEmptySpace ? path : dirname(path)); break;
        case 'rename': renameItem(path, isDir); break;
        case 'delete': deleteItem(path, isDir); break;
        case 'reveal': api.showItemInFolder(path); break;
      }
      hideContextMenu();
    });
  });
}

function hideContextMenu() {
  document.getElementById('context-menu').classList.add('hidden');
}

async function insertInlineInput(explorer, parentPath, container) {
  let targetNode = explorer;
  let paddingLeft = 24;

  if (parentPath && parentPath !== state.currentFolder) {
    const escapedPath = CSS.escape(parentPath);
    const header = explorer.querySelector(`.tree-node-header[data-path="${escapedPath}"]`);
    if (header) {
      let children = header.nextElementSibling;
      if (children && children.classList.contains('tree-children')) {
        targetNode = children;
        const currentPadding = parseInt(header.style.paddingLeft) || 8;
        paddingLeft = currentPadding + 16;
        
        if (!children.classList.contains('open')) {
          let depth = 0;
          if (header.style.paddingLeft) {
            depth = (parseInt(header.style.paddingLeft) - 8) / 16;
          }
          await toggleFolder(header.parentElement, parentPath, depth + 1);
        }
      }
    }
  }

  container.style.paddingLeft = `${paddingLeft}px`;
  targetNode.prepend(container);
}

async function createNewFile(parentPath) {
  const explorer = document.getElementById('file-explorer');
  const existing = explorer.querySelector('.inline-input-container');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.className = 'inline-input-container';

  const input = document.createElement('input');
  input.className = 'inline-input';
  input.type = 'text';
  input.placeholder = 'New file name...';
  container.appendChild(input);
  
  await insertInlineInput(explorer, parentPath, container);
  input.focus();

  const finish = async () => {
    const name = input.value.trim();
    container.remove();
    if (!name) return;
    const filePath = `${parentPath}/${name}`;
    const result = await api.createFile(filePath);
    if (result.success) {
      showToast('File created');
      await refreshExplorer();
    } else {
      showToast('Error: ' + result.error);
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(); }
    else if (e.key === 'Escape') { container.remove(); }
    e.stopPropagation();
  });
  input.addEventListener('blur', finish);
}

async function createNewFolder(parentPath) {
  const explorer = document.getElementById('file-explorer');
  const existing = explorer.querySelector('.inline-input-container');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.className = 'inline-input-container';

  const input = document.createElement('input');
  input.className = 'inline-input';
  input.type = 'text';
  input.placeholder = 'New folder name...';
  container.appendChild(input);
  
  await insertInlineInput(explorer, parentPath, container);
  input.focus();

  const finish = async () => {
    const name = input.value.trim();
    container.remove();
    if (!name) return;
    const dirPath = `${parentPath}/${name}`;
    const result = await api.createFolder(dirPath);
    if (result.success) {
      showToast('Folder created');
      await refreshExplorer();
    } else {
      showToast('Error: ' + result.error);
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(); }
    else if (e.key === 'Escape') { container.remove(); }
    e.stopPropagation();
  });
  input.addEventListener('blur', finish);
}

function renameItem(targetPath, isDir) {
  const header = document.querySelector(`.tree-node-header[data-path="${CSS.escape(targetPath)}"]`);
  if (!header) return;

  const nameEl = header.querySelector('.tree-name');
  if (!nameEl) return;

  const oldName = basename(targetPath);
  const input = document.createElement('input');
  input.className = 'inline-input';
  input.type = 'text';
  input.value = oldName;
  input.style.width = '120px';
  input.style.flex = 'none';
  nameEl.replaceWith(input);
  input.focus();
  input.select();

  const finish = async () => {
    const newName = input.value.trim();
    const currentNameEl = document.createElement('span');
    currentNameEl.className = 'tree-name';
    currentNameEl.textContent = newName || oldName;
    input.replaceWith(currentNameEl);

    if (!newName || newName === oldName) return;
    const parentDir = dirname(targetPath);
    const newPath = `${parentDir}/${newName}`;

    const result = await api.renameItem(targetPath, newPath);
    if (result.success) {
      showToast('Renamed');
      const idx = state.openFiles.findIndex(f => f.path === targetPath);
      if (idx !== -1) {
        state.openFiles[idx].path = newPath;
        if (state.activeFilePath === targetPath) {
          state.activeFilePath = newPath;
        }
        renderTabs();
      }
      await refreshExplorer();
    } else {
      showToast('Error: ' + result.error);
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(); }
    else if (e.key === 'Escape') { input.value = oldName; finish(); }
    e.stopPropagation();
  });
  input.addEventListener('blur', finish);
}

async function deleteItem(targetPath, isDir) {
  const name = basename(targetPath);
  if (!confirm(`Delete "${name}"?`)) return;

  const result = await api.deleteItem(targetPath);
  if (result.success) {
    showToast('Deleted');
    closeTab(targetPath);
    await refreshExplorer();
  } else {
    showToast('Error: ' + result.error);
  }
}

/* ========== WELCOME BUTTONS ========== */

function setupWelcomeButtons() {
  document.getElementById('welcome-open-folder').addEventListener('click', openFolderDialog);
  document.getElementById('welcome-open-file').addEventListener('click', openFileDialog);
  document.getElementById('welcome-new-file').addEventListener('click', newFile);
  document.getElementById('open-folder-btn').addEventListener('click', openFolderDialog);
}

/* ========== RESIZE HANDLE ========== */

function setupResizeHandle() {
  const handle = document.getElementById('resize-handle');
  let isResizing = false;

  handle.addEventListener('mousedown', (e) => {
    isResizing = true;
    handle.classList.add('resizing');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const sidebar = document.getElementById('sidebar');
    let width = e.clientX;
    width = Math.max(150, Math.min(500, width));
    sidebar.style.width = width + 'px';
    sidebar.style.minWidth = 'unset';
    sidebar.style.maxWidth = 'unset';
    if (state.editor) state.editor.refresh();
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      handle.classList.remove('resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
}

/* ========== GLOBAL SHORTCUTS ========== */

function setupGlobalShortcuts() {
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    const shift = e.shiftKey;
    const key = e.key.toLowerCase();

    if (e.key === 'Escape') {
      if (commandPaletteVisible) { hideCommandPalette(); return; }
      if (!document.getElementById('context-menu').classList.contains('hidden')) { hideContextMenu(); return; }
      if (!document.getElementById('shortcuts-modal').classList.contains('hidden')) { hideShortcutsModal(); return; }
    }

    if (ctrl && key === 'b') { e.preventDefault(); toggleSidebar(); return; }
    if (ctrl && shift && key === 'p') { e.preventDefault(); toggleCommandPalette(); return; }
    if (ctrl && shift && key === 'k') { e.preventDefault(); showShortcutsModal(); return; }
    if (ctrl && shift && key === 'o') { e.preventDefault(); openFolderDialog(); return; }
    if (ctrl && shift && key === 's') { e.preventDefault(); saveAs(); return; }
    if (ctrl && key === 'o') { e.preventDefault(); openFileDialog(); return; }
    if (ctrl && key === 'n') { e.preventDefault(); newFile(); return; }
    if (ctrl && key === 's') { e.preventDefault(); saveCurrentFile(); return; }
    if (ctrl && key === 'w') { e.preventDefault(); closeCurrentTab(); return; }
    if (ctrl && shift && key === 'w') { e.preventDefault(); [...state.openFiles].forEach(f => closeTab(f.path)); return; }
    if (ctrl && shift && key === 'm') { e.preventDefault(); togglePreview(); return; }
    if (ctrl && shift && key === 't') { e.preventDefault(); toggleTheme(); return; }
    if (ctrl && key === 'g' && state.editor) { e.preventDefault(); state.editor.execCommand('jumpToLine'); return; }
  });
}

/* ========== MENU LISTENER ========== */

function setupMenuListener() {
  api.onOpenFilePath((filePath) => {
    openFile(filePath);
  });
  api.onMenuAction((action) => {
    switch (action) {
      case 'new-file': newFile(); break;
      case 'open-file': openFileDialog(); break;
      case 'open-folder': openFolderDialog(); break;
      case 'save': saveCurrentFile(); break;
      case 'save-as': saveAs(); break;
      case 'close-tab': closeCurrentTab(); break;
      case 'close-all-tabs': [...state.openFiles].forEach(f => closeTab(f.path)); break;
      case 'toggle-sidebar': toggleSidebar(); break;
      case 'toggle-preview': togglePreview(); break;
      case 'theme-dark': applyTheme('dark'); break;
      case 'theme-light': applyTheme('light'); break;
      case 'theme-custom-load': loadCustomTheme(); break;
      case 'theme-custom-remove': removeCustomTheme(); break;
      case 'command-palette': toggleCommandPalette(); break;
      case 'show-shortcuts': showShortcutsModal(); break;
      case 'find': if (state.editor) state.editor.execCommand('find'); break;
      case 'replace': if (state.editor) state.editor.execCommand('replace'); break;
      case 'find-next': if (state.editor) state.editor.execCommand('findNext'); break;
      case 'find-prev': if (state.editor) state.editor.execCommand('findPrev'); break;
      case 'select-line': if (state.editor) state.editor.execCommand('selectLine'); break;
      case 'select-next': if (state.editor) state.editor.execCommand('selectNextOccurrence'); break;
      case 'select-all-occurrences': if (state.editor) state.editor.execCommand('selectAllOccurrences'); break;
      case 'toggle-comment': if (state.editor) state.editor.execCommand('toggleComment'); break;
      case 'indent': if (state.editor) state.editor.execCommand('indentMore'); break;
      case 'outdent': if (state.editor) state.editor.execCommand('indentLess'); break;
    }
  });
}
