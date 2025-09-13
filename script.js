class TodoApp {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.editingTaskId = null;
        
        this.initializeElements();
        this.bindEvents();
        this.loadTasks();
        this.render();
    }

    initializeElements() {
        this.taskForm = document.getElementById('taskForm');
        this.taskTitle = document.getElementById('taskTitle');
        this.taskPriority = document.getElementById('taskPriority');
        this.taskDate = document.getElementById('taskDate');
        this.taskTime = document.getElementById('taskTime');
        this.taskContainer = document.getElementById('taskContainer');
        this.emptyState = document.getElementById('emptyState');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.totalTasksElement = document.getElementById('totalTasks');
        this.pendingTasksElement = document.getElementById('pendingTasks');
        this.completedTasksElement = document.getElementById('completedTasks');
    }

    bindEvents() {
        this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));
        
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFilterChange(e));
        });
    }

    handleAddTask(e) {
        e.preventDefault();
        
        const title = this.taskTitle.value.trim();
        if (!title) return;

        const task = {
            id: Date.now().toString(),
            title: title,
            priority: this.taskPriority.value,
            date: this.taskDate.value,
            time: this.taskTime.value,
            completed: false,
            createdAt: new Date()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.render();
        this.resetForm();
    }

    handleFilterChange(e) {
        this.filterBtns.forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.render();
    }

    resetForm() {
        this.taskForm.reset();
        this.taskDate.value = '';
        this.taskTime.value = '';
    }

    createTaskElement(task) {
        const taskDiv = document.createElement('div');
        taskDiv.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskDiv.dataset.id = task.id;

        const datetime = this.formatDateTime(task.date, task.time);
        
        taskDiv.innerHTML = `
            <div class="task-header">
                <div class="task-title">${this.escapeHtml(task.title)}</div>
                <span class="task-priority priority-${task.priority}">${task.priority}</span>
            </div>
            ${datetime ? `<div class="task-datetime">📅 ${datetime}</div>` : ''}
            <div class="task-actions">
                ${task.completed 
                    ? '<button class="task-btn uncomplete-btn" onclick="app.toggleComplete(\'' + task.id + '\')">Mark Incomplete</button>'
                    : '<button class="task-btn complete-btn" onclick="app.toggleComplete(\'' + task.id + '\')">Complete</button>'
                }
                <button class="task-btn edit-btn" onclick="app.editTask('${task.id}')">Edit</button>
                <button class="task-btn delete-btn" onclick="app.deleteTask('${task.id}')">Delete</button>
            </div>
        `;

        return taskDiv;
    }

    formatDateTime(date, time) {
        if (!date && !time) return '';
        
        let result = '';
        if (date) {
            const dateObj = new Date(date);
            result += dateObj.toLocaleDateString('en-US', { 
                weekday: 'short', 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
            });
        }
        
        if (time) {
            if (result) result += ' at ';
            const [hours, minutes] = time.split(':');
            const timeObj = new Date();
            timeObj.setHours(parseInt(hours), parseInt(minutes));
            result += timeObj.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit',
                hour12: true 
            });
        }
        
        return result;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter(task => task.completed);
            case 'pending':
                return this.tasks.filter(task => !task.completed);
            case 'high':
                return this.tasks.filter(task => task.priority === 'high');
            default:
                return this.tasks;
        }
    }

    render() {
        this.updateStats();
        
        const filteredTasks = this.getFilteredTasks();
        
        if (filteredTasks.length === 0) {
            this.taskContainer.innerHTML = '<div class="empty-state"><h3>No tasks found</h3><p>Try adjusting your filter or add a new task.</p></div>';
            return;
        }

        this.taskContainer.innerHTML = '';
        filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            this.taskContainer.appendChild(taskElement);
        });
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;

        this.totalTasksElement.textContent = total;
        this.completedTasksElement.textContent = completed;
        this.pendingTasksElement.textContent = pending;
    }

    toggleComplete(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
        }
    }

    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.render();
        }
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const taskElement = document.querySelector(`[data-id="${taskId}"]`);
        
        // Remove existing edit form if any
        const existingForm = taskElement.querySelector('.edit-form');
        if (existingForm) {
            existingForm.remove();
            return;
        }

        const editForm = document.createElement('div');
        editForm.className = 'edit-form';
        editForm.innerHTML = `
            <input type="text" id="editTitle-${taskId}" value="${this.escapeHtml(task.title)}" placeholder="Task title" required>
            <select id="editPriority-${taskId}">
                <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
            </select>
            <input type="date" id="editDate-${taskId}" value="${task.date || ''}">
            <input type="time" id="editTime-${taskId}" value="${task.time || ''}">
            <div class="edit-form-actions">
                <button class="task-btn save-btn" onclick="app.saveEdit('${taskId}')">Save</button>
                <button class="task-btn cancel-btn" onclick="app.cancelEdit('${taskId}')">Cancel</button>
            </div>
        `;

        taskElement.appendChild(editForm);
        document.getElementById(`editTitle-${taskId}`).focus();
    }

    saveEdit(taskId) {
        const titleInput = document.getElementById(`editTitle-${taskId}`);
        const prioritySelect = document.getElementById(`editPriority-${taskId}`);
        const dateInput = document.getElementById(`editDate-${taskId}`);
        const timeInput = document.getElementById(`editTime-${taskId}`);

        const title = titleInput.value.trim();
        if (!title) {
            alert('Task title cannot be empty!');
            return;
        }

        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.title = title;
            task.priority = prioritySelect.value;
            task.date = dateInput.value;
            task.time = timeInput.value;
            
            this.saveTasks();
            this.render();
        }
    }

    cancelEdit(taskId) {
        const taskElement = document.querySelector(`[data-id="${taskId}"]`);
        const editForm = taskElement.querySelector('.edit-form');
        if (editForm) {
            editForm.remove();
        }
    }

    saveTasks() {
       
        console.log('Tasks saved:', this.tasks);
    }

    loadTasks() {
        
        this.tasks = [
            {
                id: '1',
                title: 'Welcome to your Todo App!',
                priority: 'medium',
                date: new Date().toISOString().split('T')[0],
                time: '09:00',
                completed: false,
                createdAt: new Date()
            },
            {
                id: '2',
                title: 'Complete the project documentation',
                priority: 'high',
                date: new Date().toISOString().split('T')[0],
                time: '14:00',
                completed: false,
                createdAt: new Date()
            }
        ];
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new TodoApp();
});