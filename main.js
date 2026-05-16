const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const dataPath = path.join(app.getPath('userData'), 'prompts.json');

function loadData() {
  try {
    return JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  } catch {
    return { prompts: [], templates: getDefaultTemplates() };
  }
}

function saveData(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function getDefaultTemplates() {
  return [
    {
      id: 'standard',
      name: 'Standard Prompt',
      sections: [
        { label: 'Persona', placeholder: 'You are a...', content: '' },
        { label: 'Instructions', placeholder: 'Your task is to...', content: '' },
        { label: 'Context', placeholder: 'Background information...', content: '' },
        { label: 'Constraints', placeholder: 'Do not... / Always...', content: '' },
        { label: 'Output Format', placeholder: 'Respond in the following format...', content: '' },
        { label: 'Questions', placeholder: 'Ask me a series of questions to gather additional context you need to best achieve this task.', content: 'Ask me a series of questions to gather additional context you need to best achieve this task.' }
      ]
    },
    {
      id: 'minimal',
      name: 'Minimal Prompt',
      sections: [
        { label: 'Instructions', placeholder: 'Your task is to...', content: '' },
        { label: 'Context', placeholder: 'Background information...', content: '' }
      ]
    },
    {
      id: 'expert',
      name: 'Expert Advisor',
      sections: [
        { label: 'Persona', placeholder: 'You are a world-class expert in...', content: '' },
        { label: 'Task', placeholder: 'I need you to help me with...', content: '' },
        { label: 'Context', placeholder: 'Here is the relevant background...', content: '' },
        { label: 'Constraints', placeholder: 'Important rules to follow...', content: '' },
        { label: 'Examples', placeholder: 'Here are examples of good output...', content: '' },
        { label: 'Questions', placeholder: 'Ask me a series of questions...', content: 'Before proceeding, ask me a series of clarifying questions to ensure you fully understand the task and can deliver the best possible result.' }
      ]
    }
  ];
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('renderer/index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('load-data', () => loadData());

ipcMain.handle('save-data', (_, data) => {
  saveData(data);
  return true;
});
