(function(){
  // Keys
  const THEME_KEY = 'tm_theme_all_v1';
  const TASKS_KEY = 'tm_all_tasks_v1';
  const NOTES_KEY = 'tm_all_notes_v1';

  // Elements
  const progressEl = document.getElementById('progress');
  const mainSearch = document.getElementById('main-search');
  const searchScope = document.getElementById('search-scope');
  const themePicker = document.getElementById('theme-picker');
  const exportAllBtn = document.getElementById('export-all');

  const taskForm = document.getElementById('task-form');
  const taskTitle = document.getElementById('task-title');
  const taskNotes = document.getElementById('task-notes');
  const taskDue = document.getElementById('task-due');
  const taskPriority = document.getElementById('task-priority');
  const taskCategory = document.getElementById('task-category');
  const fileInput = document.getElementById('file-input');

  const noteTitle = document.getElementById('note-title');
  const noteBody = document.getElementById('note-body');
  const noteTag = document.getElementById('note-tag');
  const notePin = document.getElementById('note-pin');
  const addNoteBtn = document.getElementById('add-note');
  const notesList = document.getElementById('notes-list');

  const taskListEl = document.getElementById('task-list');
  const filterCategory = document.getElementById('filter-category');
  const filterStatus = document.getElementById('filter-status');
  const sortTasks = document.getElementById('sort-tasks');
  const toggleCompact = document.getElementById('toggle-compact');

  const exportTasksBtn = document.getElementById('export-tasks');
  const clearTasksBtn = document.getElementById('clear-tasks');
  const clearAllBtn = document.getElementById('clear-all');
  const importTasksBtn = document.getElementById('import-tasks');

  // State
  let tasks = load(TASKS_KEY) || [];
  let notes = load(NOTES_KEY) || [];
  let compact = false;

  // Theme
  function initTheme(){
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(saved);
    themePicker.value = saved;
  }
  function applyTheme(name){
    document.body.classList.remove('dark','theme-blue','theme-forest');
    if(name === 'dark') document.body.classList.add('dark');
    if(name === 'blue') document.body.classList.add('theme-blue');
    if(name === 'forest') document.body.classList.add('theme-forest');
    localStorage.setItem(THEME_KEY,name);
  }
  themePicker.addEventListener('change', e=> applyTheme(e.target.value));

  // Helpers
  function load(key){ try{ return JSON.parse(localStorage.getItem(key)); }catch(e){return null} }
  function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
  function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  function dueClass(d){ if(!d) return 'upcoming'; const today = new Date(); today.setHours(0,0,0,0); const due = new Date(d); due.setHours(0,0,0,0); const diff = Math.round((due - today)/86400000); if(diff<0) return 'overdue'; if(diff<=2) return 'due-soon'; return 'upcoming' }
  function escapeHtml(s){ if(!s) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }
  function download(content, name, type){ const blob = new Blob([content], {type}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }

  // Render
  function updateProgress(){ const total = tasks.length; if(!total){ progressEl.style.width='0%'; return } const done = tasks.filter(t=>t.completed).length; progressEl.style.width = Math.round((done/total)*100) + '%' }
  function populateCategories(){ const defaults = ['General','Work','Personal','Study']; const cats = Array.from(new Set([...defaults, ...tasks.map(t=>t.category), ...notes.map(n=>n.tag || '')].filter(Boolean))); filterCategory.innerHTML = '<option>All</option>'+cats.map(c=>`<option>${c}</option>`).join(''); taskCategory.innerHTML = cats.map(c=>`<option>${c}</option>`).join(''); }

  function renderNotes(){
    notesList.innerHTML = '';
    const sorted = notes.slice().sort((a,b)=> (b.pinned?1:0)-(a.pinned?1:0) || (b.createdAt||'').localeCompare(a.createdAt||''));
    const scope = mainSearch.value.trim().toLowerCase(); const searchScopeVal = searchScope.value;
    sorted.forEach(n=>{
      const text = `${n.title} ${n.body} ${n.tag||''}`.toLowerCase();
      if(scope && searchScopeVal!=='all' && searchScopeVal!=='notes') return;
      if(scope && !text.includes(scope)) return;
      const el = document.createElement('div'); el.className='note card';
      el.innerHTML = `<div class='left'><div class='title'>${escapeHtml(n.title||'Untitled')}</div><div class='tag small'>${escapeHtml(n.tag||'')}</div><div class='small'>${escapeHtml(n.body||'')}</div></div>
        <div style='display:flex;flex-direction:column;gap:.4rem'><button data-id='${n.id}' class='pin'>${n.pinned? '📌':'Pin'}</button><button data-id='${n.id}' class='del'>Del</button></div>`;
      notesList.appendChild(el);
    });
  }

  function renderTasks(){
    taskListEl.innerHTML = '';
    const
