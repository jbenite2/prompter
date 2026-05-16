let state = { prompts: [], templates: [] };
let activePromptId = null;

async function init() {
  state = await window.api.loadData();
  if (!state.templates || state.templates.length === 0) {
    state.templates = [];
  }
  render();
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function save() {
  window.api.saveData(state);
}

function render() {
  renderList();
  renderEditor();
}

let openMenuId = null;

function renderList() {
  const list = document.getElementById('prompt-list');
  const search = document.getElementById('search-input').value.toLowerCase();

  const filtered = state.prompts.filter(p =>
    p.title.toLowerCase().includes(search) ||
    p.sections.some(s => s.content.toLowerCase().includes(search))
  );

  list.innerHTML = filtered.map(p => `
    <div class="prompt-item ${p.id === activePromptId ? 'active' : ''}" data-id="${p.id}">
      <div class="prompt-item-info">
        <div class="prompt-item-title">${p.title || 'Untitled Prompt'}</div>
        <div class="prompt-item-date">${formatDate(p.updatedAt)}</div>
      </div>
      <button class="prompt-item-menu-btn" data-menu-id="${p.id}">⋯</button>
      ${openMenuId === p.id ? `
        <div class="prompt-item-menu">
          <button class="prompt-item-menu-action" data-action="duplicate" data-id="${p.id}">Duplicate</button>
          <button class="prompt-item-menu-action danger" data-action="delete" data-id="${p.id}">Delete</button>
        </div>
      ` : ''}
    </div>
  `).join('');

  list.querySelectorAll('.prompt-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.prompt-item-menu-btn') || e.target.closest('.prompt-item-menu')) return;
      activePromptId = el.dataset.id;
      openMenuId = null;
      render();
    });
  });

  list.querySelectorAll('.prompt-item-menu-btn').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = el.dataset.menuId;
      openMenuId = openMenuId === id ? null : id;
      renderList();
    });
  });

  list.querySelectorAll('.prompt-item-menu-action').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = el.dataset.action;
      const id = el.dataset.id;
      openMenuId = null;

      if (action === 'duplicate') {
        duplicatePrompt(id);
      } else if (action === 'delete') {
        deletePrompt(id);
      }
    });
  });
}

function duplicatePrompt(id) {
  const original = state.prompts.find(p => p.id === id);
  if (!original) return;
  const copy = {
    id: generateId(),
    title: original.title + ' (copy)',
    sections: original.sections.map(s => ({ ...s })),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  const idx = state.prompts.findIndex(p => p.id === id);
  state.prompts.splice(idx + 1, 0, copy);
  activePromptId = copy.id;
  save();
  render();
}

function deletePrompt(id) {
  state.prompts = state.prompts.filter(p => p.id !== id);
  if (activePromptId === id) {
    activePromptId = state.prompts.length > 0 ? state.prompts[0].id : null;
  }
  save();
  render();
}

function renderEditor() {
  const emptyState = document.getElementById('empty-state');
  const editorContent = document.getElementById('editor-content');

  if (!activePromptId) {
    emptyState.classList.remove('hidden');
    editorContent.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  editorContent.classList.remove('hidden');

  const prompt = state.prompts.find(p => p.id === activePromptId);
  if (!prompt) return;

  document.getElementById('prompt-title').value = prompt.title;

  const container = document.getElementById('sections-container');
  container.innerHTML = prompt.sections.map((section, i) => `
    <div class="section-block" data-index="${i}">
      <div class="section-header">
        <input class="section-label" value="${section.label}" data-field="label" data-index="${i}">
        <button class="section-remove" data-index="${i}">×</button>
      </div>
      <textarea class="section-textarea" placeholder="${section.placeholder || ''}" data-field="content" data-index="${i}">${section.content}</textarea>
    </div>
  `).join('');

  container.querySelectorAll('.section-textarea').forEach(el => {
    el.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.index);
      prompt.sections[idx].content = e.target.value;
      prompt.updatedAt = Date.now();
      save();
      renderList();
    });
  });

  container.querySelectorAll('.section-label').forEach(el => {
    el.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.index);
      prompt.sections[idx].label = e.target.value;
      prompt.updatedAt = Date.now();
      save();
    });
  });

  container.querySelectorAll('.section-remove').forEach(el => {
    el.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.index);
      prompt.sections.splice(idx, 1);
      prompt.updatedAt = Date.now();
      save();
      renderEditor();
    });
  });
}

function createPrompt(sections = null) {
  const prompt = {
    id: generateId(),
    title: '',
    sections: sections || [
      { label: 'Instructions', placeholder: 'Your task is to...', content: '' }
    ],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  state.prompts.unshift(prompt);
  activePromptId = prompt.id;
  save();
  render();
  document.getElementById('prompt-title').focus();
}

function createFromTemplate(template) {
  const sections = template.sections.map(s => ({ ...s }));
  createPrompt(sections);
}

function getFullPromptText() {
  const prompt = state.prompts.find(p => p.id === activePromptId);
  if (!prompt) return '';

  return prompt.sections
    .filter(s => s.content.trim())
    .map(s => `## ${s.label}\n${s.content}`)
    .join('\n\n');
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Event listeners
document.getElementById('new-prompt-btn').addEventListener('click', () => createPrompt());
document.getElementById('empty-new-btn').addEventListener('click', () => createPrompt());

document.getElementById('from-template-btn').addEventListener('click', () => {
  const modal = document.getElementById('template-modal');
  const grid = document.getElementById('template-grid');

  grid.innerHTML = state.templates.map((t, i) => `
    <div class="template-card" data-index="${i}">
      <div class="template-card-title">${t.name}</div>
      <div class="template-card-desc">${t.sections.map(s => s.label).join(' · ')}</div>
    </div>
  `).join('');

  grid.querySelectorAll('.template-card').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.index);
      createFromTemplate(state.templates[idx]);
      modal.classList.add('hidden');
    });
  });

  modal.classList.remove('hidden');
});

document.getElementById('modal-close').addEventListener('click', () => {
  document.getElementById('template-modal').classList.add('hidden');
});

document.getElementById('template-modal').querySelector('.modal-backdrop').addEventListener('click', () => {
  document.getElementById('template-modal').classList.add('hidden');
});

document.getElementById('prompt-title').addEventListener('input', (e) => {
  const prompt = state.prompts.find(p => p.id === activePromptId);
  if (prompt) {
    prompt.title = e.target.value;
    prompt.updatedAt = Date.now();
    save();
    renderList();
  }
});

document.getElementById('add-section-btn').addEventListener('click', () => {
  const prompt = state.prompts.find(p => p.id === activePromptId);
  if (prompt) {
    prompt.sections.push({ label: 'New Section', placeholder: 'Enter content...', content: '' });
    prompt.updatedAt = Date.now();
    save();
    renderEditor();
  }
});

document.getElementById('copy-btn').addEventListener('click', () => {
  const text = getFullPromptText();
  navigator.clipboard.writeText(text);
  const btn = document.getElementById('copy-btn');
  btn.textContent = '✓';
  setTimeout(() => { btn.textContent = '📋'; }, 1500);
});

document.getElementById('delete-btn').addEventListener('click', () => {
  state.prompts = state.prompts.filter(p => p.id !== activePromptId);
  activePromptId = state.prompts.length > 0 ? state.prompts[0].id : null;
  save();
  render();
});

document.getElementById('preview-btn').addEventListener('click', () => {
  const panel = document.getElementById('preview-panel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) {
    document.getElementById('preview-text').textContent = getFullPromptText();
  }
});

document.getElementById('search-input').addEventListener('input', renderList);

document.addEventListener('click', (e) => {
  if (!e.target.closest('.prompt-item-menu-btn') && !e.target.closest('.prompt-item-menu')) {
    if (openMenuId) {
      openMenuId = null;
      renderList();
    }
  }
});

init();
