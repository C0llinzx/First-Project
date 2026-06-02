/* ==========================================================================
   STATE MANAGEMENT & CONSTANTS
   ========================================================================== */

let tasks = [];
const filters = {
    status: 'all',     // 'all' | 'active' | 'completed'
    category: 'all',   // 'all' | 'work' | 'personal' | 'wellness' | 'shopping'
    searchQuery: ''    // full text search query
};

// SVG Icon Assets (Pre-compiled to avoid external image dependencies)
const ICONS = {
    check: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    edit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    delete: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>`,
    toastSuccess: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`,
    toastInfo: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`
};

// Category Mapping for Emojis and display texts
const CATEGORY_MAP = {
    work: { emoji: '💼', label: 'Work' },
    personal: { emoji: '👤', label: 'Personal' },
    wellness: { emoji: '🧘', label: 'Wellness' },
    shopping: { emoji: '🛒', label: 'Shopping' }
};

/* ==========================================================================
   DOM ELEMENT SELECTORS
   ========================================================================== */

const DOM = {
    html: document.documentElement,
    dateText: document.getElementById('current-date'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    
    // Analytics
    progressText: document.getElementById('progress-text'),
    progressPercent: document.getElementById('progress-percent'),
    progressBar: document.getElementById('progress-bar'),
    
    // Form
    todoForm: document.getElementById('todo-form'),
    todoInput: document.getElementById('todo-input'),
    categorySelect: document.getElementById('category-select'),
    prioritySelect: document.getElementById('priority-select'),
    
    // Filters & Search
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    statusFilters: document.getElementById('status-filters'),
    categoryFilters: document.getElementById('category-filters'),
    
    // Tasks list
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    
    // Toasts
    notificationContainer: document.getElementById('notification-container')
};

/* ==========================================================================
   INITIALIZATION & PERSISTENCE (LOCAL STORAGE)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initDate();
    initTheme();
    loadTasks();
    setupEventListeners();
    render();
});

// Setup dynamic friendly date indicator
function initDate() {
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    const today = new Date();
    DOM.dateText.textContent = today.toLocaleDateString('en-US', options);
}

// Load tasks from LocalStorage
function loadTasks() {
    try {
        const stored = localStorage.getItem('premium_todo_tasks');
        if (stored) {
            tasks = JSON.parse(stored);
        } else {
            // Seed a welcoming demo task if first load
            tasks = [
                {
                    id: Date.now().toString(),
                    text: 'Explore this premium To-Do App! 🌟 Check it off to see the progress bar glow.',
                    category: 'personal',
                    priority: 'high',
                    completed: false,
                    createdAt: Date.now()
                }
            ];
            saveTasks();
        }
    } catch (e) {
        console.error('Failed to load tasks from local storage', e);
        tasks = [];
    }
}

// Save tasks to LocalStorage
function saveTasks() {
    try {
        localStorage.setItem('premium_todo_tasks', JSON.stringify(tasks));
    } catch (e) {
        console.error('Failed to save tasks to local storage', e);
    }
}

// Initialize theme settings
function initTheme() {
    const savedTheme = localStorage.getItem('premium_todo_theme') || 'dark';
    DOM.html.setAttribute('data-theme', savedTheme);
}

// Toggle and save theme preferences
function toggleTheme() {
    const currentTheme = DOM.html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    DOM.html.setAttribute('data-theme', newTheme);
    localStorage.setItem('premium_todo_theme', newTheme);
    showToast(`Switched to ${newTheme} mode!`, 'info');
}

/* ==========================================================================
   EVENT LISTENERS SETUP
   ========================================================================== */

function setupEventListeners() {
    // Theme toggle
    DOM.themeToggleBtn.addEventListener('click', toggleTheme);

    // Add Task form
    DOM.todoForm.addEventListener('submit', handleAddTask);

    // Search input
    DOM.searchInput.addEventListener('input', handleSearch);
    DOM.searchClearBtn.addEventListener('click', clearSearch);

    // Filter clicks
    DOM.statusFilters.addEventListener('click', (e) => handleFilterClick(e, 'status', DOM.statusFilters));
    DOM.categoryFilters.addEventListener('click', (e) => handleFilterClick(e, 'category', DOM.categoryFilters));
}

/* ==========================================================================
   CORE TASK ACTIONS (CRUD)
   ========================================================================== */

function handleAddTask(e) {
    e.preventDefault();
    
    const text = DOM.todoInput.value.trim();
    const category = DOM.categorySelect.value;
    const priority = DOM.prioritySelect.value;

    if (!text) return;

    const newTask = {
        id: Date.now().toString(),
        text: text,
        category: category,
        priority: priority,
        completed: false,
        createdAt: Date.now()
    };

    tasks.push(newTask);
    saveTasks();
    
    // Clear Input
    DOM.todoInput.value = '';
    DOM.todoInput.focus();

    // Render & notify
    render();
    showToast('Task added successfully!', 'success');
}

function toggleTaskComplete(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return;

    tasks[taskIndex].completed = !tasks[taskIndex].completed;
    saveTasks();
    render();
    
    const text = tasks[taskIndex].completed ? 'Task completed! Keep it up!' : 'Task set back to active.';
    showToast(text, 'success');
}

function deleteTask(id, cardElement) {
    // Trigger CSS slideOut exit transition
    cardElement.classList.add('deleting');
    
    // Wait for animation duration (match transition-normal: 0.25s)
    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        render();
        showToast('Task removed.', 'info');
    }, 250);
}

function startEditing(id, taskTextElement, contentWrapper) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Create editing input
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-edit-input';
    input.value = task.text;

    // Replace text span with input
    taskTextElement.replaceWith(input);
    input.focus();
    input.select();

    // Handle saving
    const saveEdit = () => {
        const newText = input.value.trim();
        if (newText && newText !== task.text) {
            task.text = newText;
            saveTasks();
            showToast('Task updated.', 'success');
        }
        render(); // Reload updates
    };

    input.addEventListener('blur', saveEdit);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveEdit();
        if (e.key === 'Escape') render(); // Cancel edit
    });
}

/* ==========================================================================
   FILTER & SEARCH HANDLERS
   ========================================================================== */

function handleSearch(e) {
    filters.searchQuery = e.target.value.trim().toLowerCase();
    
    // Toggle clean Clear button visibility
    if (filters.searchQuery) {
        DOM.searchClearBtn.style.display = 'block';
    } else {
        DOM.searchClearBtn.style.display = 'none';
    }
    
    render();
}

function clearSearch() {
    DOM.searchInput.value = '';
    filters.searchQuery = '';
    DOM.searchClearBtn.style.display = 'none';
    DOM.searchInput.focus();
    render();
}

function handleFilterClick(e, filterType, filterGroupContainer) {
    const clickedTab = e.target.closest('.filter-tab');
    if (!clickedTab) return;

    // Update active visual class on tabs
    filterGroupContainer.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
        tab.setAttribute('aria-selected', 'false');
    });
    clickedTab.classList.add('active');
    clickedTab.setAttribute('aria-selected', 'true');

    // Update Filter value
    filters[filterType] = clickedTab.getAttribute('data-filter');
    render();
}

/* ==========================================================================
   DYNAMIC RENDER & TEMPLATING
   ========================================================================== */

function render() {
    // 1. Clear current task items
    DOM.taskList.innerHTML = '';

    // 2. Filter & Sort list
    const filteredTasks = tasks.filter(task => {
        // Status filter
        if (filters.status === 'active' && task.completed) return false;
        if (filters.status === 'completed' && !task.completed) return false;

        // Category filter
        if (filters.category !== 'all' && task.category !== filters.category) return false;

        // Search Query filter
        if (filters.searchQuery) {
            return task.text.toLowerCase().includes(filters.searchQuery);
        }

        return true;
    });

    // Sort order: Incomplete first, then sort by newest first (descending timestamp)
    filteredTasks.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        return b.createdAt - a.createdAt;
    });

    // 3. Render items or Empty state
    if (filteredTasks.length === 0) {
        DOM.taskList.style.display = 'none';
        DOM.emptyState.style.display = 'flex';
        updateEmptyStateMessage();
    } else {
        DOM.taskList.style.display = 'flex';
        DOM.emptyState.style.display = 'none';

        filteredTasks.forEach(task => {
            const card = createTaskCard(task);
            DOM.taskList.appendChild(card);
        });
    }

    // 4. Update Stats Dashboard
    updateAnalytics();
}

// Factory helper to build modern DOM nodes for tasks (secure & avoids unescaped innerHTML bugs)
function createTaskCard(task) {
    const card = document.createElement('article');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;
    card.setAttribute('data-id', task.id);

    // Left elements (checkbox + meta info + text)
    const taskLeft = document.createElement('div');
    taskLeft.className = 'task-left';

    // Circular Custom Checkbox
    const checkboxContainer = document.createElement('label');
    checkboxContainer.className = 'checkbox-container';
    checkboxContainer.ariaLabel = `Mark task as ${task.completed ? 'active' : 'complete'}`;

    const nativeInput = document.createElement('input');
    nativeInput.type = 'checkbox';
    nativeInput.className = 'checkbox-native';
    nativeInput.checked = task.completed;
    nativeInput.addEventListener('change', () => toggleTaskComplete(task.id));

    const customCheckbox = document.createElement('span');
    customCheckbox.className = 'checkbox-custom';
    customCheckbox.innerHTML = ICONS.check;

    checkboxContainer.appendChild(nativeInput);
    checkboxContainer.appendChild(customCheckbox);

    // Text & Metadata Wrapper
    const taskContent = document.createElement('div');
    taskContent.className = 'task-content';

    const textGroup = document.createElement('div');
    textGroup.className = 'task-text-group';

    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.text;

    textGroup.appendChild(textSpan);

    // Metadata Row (Badges)
    const metaRow = document.createElement('div');
    metaRow.className = 'task-meta';

    // Category Badge
    const categoryInfo = CATEGORY_MAP[task.category];
    const categoryBadge = document.createElement('span');
    categoryBadge.className = `badge-category category-${task.category}`;
    categoryBadge.textContent = `${categoryInfo.emoji} ${categoryInfo.label}`;

    // Priority Badge
    const priorityBadge = document.createElement('span');
    priorityBadge.className = `badge-priority priority-${task.priority}`;
    
    // Priority Icon Color Dot
    let priorityDot = '🟢';
    if (task.priority === 'medium') priorityDot = '🟡';
    if (task.priority === 'high') priorityDot = '🔴';
    
    priorityBadge.textContent = `${priorityDot} ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}`;

    metaRow.appendChild(categoryBadge);
    metaRow.appendChild(priorityBadge);

    taskContent.appendChild(textGroup);
    taskContent.appendChild(metaRow);

    taskLeft.appendChild(checkboxContainer);
    taskLeft.appendChild(taskContent);

    // Right Actions (Edit, Delete)
    const taskActions = document.createElement('div');
    taskActions.className = 'task-actions';

    // Edit Button
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-action btn-edit';
    editBtn.innerHTML = ICONS.edit;
    editBtn.ariaLabel = 'Edit task';
    editBtn.addEventListener('click', () => startEditing(task.id, textSpan, taskContent));

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-action btn-delete';
    deleteBtn.innerHTML = ICONS.delete;
    deleteBtn.ariaLabel = 'Delete task';
    deleteBtn.addEventListener('click', () => deleteTask(task.id, card));

    // Completed task disables editing
    if (task.completed) {
        editBtn.style.opacity = '0.3';
        editBtn.style.pointerEvents = 'none';
    }

    taskActions.appendChild(editBtn);
    taskActions.appendChild(deleteBtn);

    // Assemble Card
    card.appendChild(taskLeft);
    card.appendChild(taskActions);

    return card;
}

// Customize empty state messages to match current active filters
function updateEmptyStateMessage() {
    const titleNode = DOM.emptyState.querySelector('.empty-title');
    const descNode = DOM.emptyState.querySelector('.empty-description');

    if (filters.searchQuery) {
        titleNode.textContent = 'No matching tasks found';
        descNode.textContent = `We couldn't find anything matching "${filters.searchQuery}". Try refining your search query.`;
    } else if (filters.category !== 'all' || filters.status !== 'all') {
        titleNode.textContent = 'No tasks matches filters';
        descNode.textContent = 'Try changing your status or category tabs to display other active tasks.';
    } else {
        titleNode.textContent = 'All tasks completed!';
        descNode.textContent = 'Enjoy your free time, or create a new task above to outline your plans.';
    }
}

// Compute dashboard percentages and values
function updateAnalytics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Update Text labels
    DOM.progressText.textContent = `${completed} of ${total} tasks completed`;
    DOM.progressPercent.textContent = `${percentage}%`;

    // Animate custom CSS width transition
    DOM.progressBar.style.width = `${percentage}%`;
}

/* ==========================================================================
   PREMIUM DYNAMIC TOAST NOTIFICATIONS
   ========================================================================== */

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose icon
    const icon = type === 'success' ? ICONS.toastSuccess : ICONS.toastInfo;
    
    toast.innerHTML = `
        ${icon}
        <span class="toast-message">${message}</span>
    `;

    DOM.notificationContainer.appendChild(toast);

    // Auto-remove animation trigger
    setTimeout(() => {
        toast.classList.add('removing');
        // Wait for CSS fade-out animation to complete before removing DOM element
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3000);
}
