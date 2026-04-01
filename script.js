/**
 * LUMINOS — Todo List Application
 * JavaScript Logic: CRUD, Filtering, Search, Validation
 * Data stored in JavaScript array (runtime only)
 * Optional: localStorage for persistence
 */

// ─── Data Store ───────────────────────────────────────────────
let todos = [];          // Primary array-based data store
let nextId = 1;          // Auto-increment ID
let currentFilter = 'all';
let editingId = null;    // Track which task is being edited

// ─── DOM References ────────────────────────────────────────────
const taskInput        = document.getElementById('task-input');
const addBtn           = document.getElementById('add-btn');
const errorMsg         = document.getElementById('error-msg');
const todoList         = document.getElementById('todo-list');
const emptyState       = document.getElementById('empty-state');
const filterBtns       = document.querySelectorAll('.filter-btn');
const searchInput      = document.getElementById('search-input');
const clearCompletedBtn= document.getElementById('clear-completed-btn');

// Stats
const taskCount        = document.getElementById('task-count');
const statTotal        = document.getElementById('stat-total');
const statPending      = document.getElementById('stat-pending');
const statDone         = document.getElementById('stat-done');
const progressFill     = document.getElementById('progress-fill');
const progressPct      = document.getElementById('progress-pct');

// Modal
const modalOverlay     = document.getElementById('modal-overlay');
const editInput        = document.getElementById('edit-input');
const modalClose       = document.getElementById('modal-close');
const modalCancel      = document.getElementById('modal-cancel');
const modalSave        = document.getElementById('modal-save');
const modalError       = document.getElementById('modal-error');

// ─── Utility: Format Time ──────────────────────────────────────
function formatTime(date) {
  const d = new Date(date);
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  const mon = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${day}/${mon} ${h}:${m}`;
}

// ─── Utility: Escape HTML ──────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── CRUD: Add Task ────────────────────────────────────────────
function addTask() {
  const text = taskInput.value.trim();

  // Validation: prevent empty tasks
  if (!text) {
    showError(errorMsg);
    taskInput.focus();
    return;
  }

  // Create new task object
  const newTask = {
    id:        nextId++,
    text:      text,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  // Add to array
  todos.push(newTask);

  // Clear input & hide error
  taskInput.value = '';
  hideError(errorMsg);

  // Save & Re-render
  saveToStorage();
  renderTodos();
  animateCounter();
}

// ─── CRUD: Delete Task ─────────────────────────────────────────
function deleteTask(id) {
  // Find the DOM element and animate out first
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    // Wait for animation then remove from array
    setTimeout(() => {
      todos = todos.filter(t => t.id !== id);
      saveToStorage();
      renderTodos();
    }, 280);
  }
}

// ─── CRUD: Toggle Complete ─────────────────────────────────────
function toggleTask(id) {
  const task = todos.find(t => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveToStorage();
  renderTodos();
}

// ─── CRUD: Open Edit Modal ─────────────────────────────────────
function openEditModal(id) {
  const task = todos.find(t => t.id === id);
  if (!task) return;

  editingId = id;
  editInput.value = task.text;
  hideError(modalError);
  modalOverlay.classList.add('open');
  editInput.focus();
  editInput.select();
}

// ─── CRUD: Save Edit ───────────────────────────────────────────
function saveEdit() {
  const newText = editInput.value.trim();

  // Validation
  if (!newText) {
    showError(modalError);
    return;
  }

  // Update in array
  const task = todos.find(t => t.id === editingId);
  if (task) {
    task.text = newText;
  }

  closeModal();
  saveToStorage();
  renderTodos();
}

// ─── Close Modal ───────────────────────────────────────────────
function closeModal() {
  modalOverlay.classList.remove('open');
  editingId = null;
  editInput.value = '';
  hideError(modalError);
}

// ─── Clear Completed Tasks ─────────────────────────────────────
function clearCompleted() {
  const completedEls = document.querySelectorAll('.todo-item.completed');

  if (completedEls.length === 0) return;

  // Animate all completed items out simultaneously
  completedEls.forEach(el => el.classList.add('removing'));

  setTimeout(() => {
    todos = todos.filter(t => !t.completed);
    saveToStorage();
    renderTodos();
  }, 300);
}

// ─── Filter Logic ─────────────────────────────────────────────
function getFilteredTodos() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  let filtered = todos;

  // Apply status filter
  if (currentFilter === 'pending') {
    filtered = filtered.filter(t => !t.completed);
  } else if (currentFilter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  }

  // Apply search filter
  if (searchTerm) {
    filtered = filtered.filter(t =>
      t.text.toLowerCase().includes(searchTerm)
    );
  }

  return filtered;
}

// ─── Render All Todos ──────────────────────────────────────────
function renderTodos() {
  const filtered = getFilteredTodos();

  // Clear existing items (keep empty state)
  const existingItems = todoList.querySelectorAll('.todo-item');
  existingItems.forEach(el => el.remove());

  // Show/hide empty state
  if (filtered.length === 0) {
    emptyState.style.display = 'flex';
  } else {
    emptyState.style.display = 'none';

    // Render each task with staggered animation delay
    filtered.forEach((task, index) => {
      const item = createTodoElement(task, index);
      todoList.appendChild(item);
    });
  }

  updateStats();
}

// ─── Create Todo DOM Element ───────────────────────────────────
function createTodoElement(task, index) {
  const item = document.createElement('div');
  item.className = `todo-item${task.completed ? ' completed' : ''}`;
  item.dataset.id = task.id;
  item.style.animationDelay = `${index * 0.05}s`;

  item.innerHTML = `
    <div class="todo-checkbox${task.completed ? ' checked' : ''}"
         onclick="toggleTask(${task.id})"
         title="${task.completed ? 'Mark as pending' : 'Mark as done'}">
    </div>
    <span class="todo-text">${escapeHtml(task.text)}</span>
    <div class="todo-meta">
      <span class="todo-time">${formatTime(task.createdAt)}</span>
      <div class="todo-actions">
        <button class="action-btn edit-btn" onclick="openEditModal(${task.id})" title="Edit task">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
        <button class="action-btn delete-btn" onclick="deleteTask(${task.id})" title="Delete task">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    </div>
  `;

  return item;
}

// ─── Update Stats ──────────────────────────────────────────────
function updateStats() {
  const total     = todos.length;
  const done      = todos.filter(t => t.completed).length;
  const pending   = total - done;
  const pct       = total > 0 ? Math.round((done / total) * 100) : 0;

  taskCount.textContent  = total;
  statTotal.textContent  = total;
  statPending.textContent= pending;
  statDone.textContent   = done;
  progressFill.style.width = pct + '%';
  progressPct.textContent  = pct + '%';
}

// ─── Counter Animation ─────────────────────────────────────────
function animateCounter() {
  taskCount.style.transform = 'scale(1.3)';
  taskCount.style.color = 'var(--accent-lime)';
  setTimeout(() => {
    taskCount.style.transform = 'scale(1)';
    taskCount.style.color = 'var(--accent-cyan)';
  }, 300);
}

// ─── Error Helpers ─────────────────────────────────────────────
function showError(el) {
  el.classList.add('show');
  // Remove and re-add to restart animation
  el.style.animation = 'none';
  el.offsetHeight; // reflow
  el.style.animation = '';
  setTimeout(() => el.classList.remove('show'), 3000);
}

function hideError(el) {
  el.classList.remove('show');
}

// ─── localStorage (Optional Enhancement) ──────────────────────
function saveToStorage() {
  try {
    localStorage.setItem('luminos_todos', JSON.stringify(todos));
    localStorage.setItem('luminos_nextId', nextId);
  } catch (e) {
    // Storage not available — data lives in memory only
  }
}

function loadFromStorage() {
  try {
    const stored = localStorage.getItem('luminos_todos');
    const storedId = localStorage.getItem('luminos_nextId');
    if (stored) {
      todos = JSON.parse(stored);
      nextId = storedId ? parseInt(storedId) : todos.length + 1;
    }
  } catch (e) {
    todos = [];
    nextId = 1;
  }
}

// ─── Event Listeners ──────────────────────────────────────────

// Add button click
addBtn.addEventListener('click', addTask);

// Enter key to add
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
  if (taskInput.value.trim()) hideError(errorMsg);
});

// Clear error on type
taskInput.addEventListener('input', () => {
  if (taskInput.value.trim()) hideError(errorMsg);
});

// Filter buttons
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTodos();
  });
});

// Search input
searchInput.addEventListener('input', () => {
  renderTodos();
});

// Clear completed
clearCompletedBtn.addEventListener('click', clearCompleted);

// Modal: close buttons
modalClose.addEventListener('click', closeModal);
modalCancel.addEventListener('click', closeModal);

// Modal: save on button
modalSave.addEventListener('click', saveEdit);

// Modal: save on Enter
editInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveEdit();
  if (e.key === 'Escape') closeModal();
  if (editInput.value.trim()) hideError(modalError);
});

// Close modal on overlay click
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// ─── Initialize App ────────────────────────────────────────────
function init() {
  loadFromStorage();
  renderTodos();
}

init();