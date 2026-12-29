document.addEventListener("DOMContentLoaded", () => {
    const taskInput = document.getElementById("taskinput");
    const taskForm = document.getElementById("task-form");
    const todoList = document.getElementById("todo-list");
    const emptyState = document.getElementById("empty-state");
    const filterButtons = document.querySelectorAll(".filter-button");
    const viewButtons = document.querySelectorAll("[data-view]");
    const categoryButtons = document.querySelectorAll("[data-category]");
    const clearCompletedButton = document.getElementById("clear-completed");
    const shareButton = document.getElementById("share-button");
    const shareDialog = document.getElementById("share-dialog");
    const shareForm = document.getElementById("share-form");
    const copySummaryButton = document.getElementById("copy-summary");
    const copyStatus = document.getElementById("copy-status");
    const searchInput = document.getElementById("task-search");
    const dueDateInput = document.getElementById("task-due-date");

    let tasks = loadTasks();
    let currentFilter = "all";
    let currentView = "all";
    let currentCategory = null;
    const today = dateKey(new Date());

    document.getElementById("today-label").textContent = new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    }).format(new Date());
    dueDateInput.value = today;

    renderTasks();

    taskForm.addEventListener("submit", (event) => {
        event.preventDefault();
        addTask();
    });

    searchInput.addEventListener("input", renderTasks);

    function addTask() {
        const taskText = taskInput.value.trim();
        if (!taskText) {
            taskInput.focus();
            return;
        }

        tasks.push({
            id: Date.now(),
            text: taskText,
            completed: false,
            category: document.getElementById("task-category").value,
            priority: document.getElementById("task-priority").value,
            dueDate: dueDateInput.value,
            createdAt: new Date().toISOString(),
            starred: false
        });
        saveTasks();
        taskInput.value = "";
        taskInput.focus();
        renderTasks();
    }

    function renderTasks() {
        todoList.replaceChildren();
        const query = searchInput.value.trim().toLocaleLowerCase();
        const visibleTasks = tasks.filter((task) => {
            if (currentView === "today" && task.dueDate !== today) return false;
            if (currentView === "upcoming" && (!task.dueDate || task.dueDate <= today || task.completed)) return false;
            if (currentView === "completed" && !task.completed) return false;
            if (currentFilter === "active" && task.completed) return false;
            if (currentFilter === "completed" && !task.completed) return false;
            if (currentCategory && task.category !== currentCategory) return false;
            return !query || task.text.toLocaleLowerCase().includes(query);
        });

        visibleTasks.forEach(renderTask);

        const isEmpty = visibleTasks.length === 0;
        emptyState.classList.toggle("visible", isEmpty);
        emptyState.textContent = tasks.length === 0
            ? "No tasks yet. Add your first task above."
            : query || currentCategory || currentView !== "all" || currentFilter !== "all"
                ? "No tasks match these filters."
                : "No tasks in this view.";
        document.getElementById("visible-count").textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;
        updateCounts();
    }

    function renderTask(task) {
        const li = document.createElement("li");
        li.dataset.id = task.id;
        if (task.completed) li.classList.add("completed");

        const row = document.createElement("div");
        row.className = "task-row";

        const checkButton = document.createElement("button");
        checkButton.type = "button";
        checkButton.className = "check-button";
        checkButton.setAttribute("aria-label", task.completed ? "Mark task active" : "Mark task completed");
        checkButton.textContent = "✓";

        const content = document.createElement("div");
        content.className = "task-content";
        const span = document.createElement("span");
        span.className = "task-text";
        span.textContent = task.text;
        content.append(span);

        const meta = document.createElement("div");
        meta.className = "task-meta";
        if (task.category) {
            const category = document.createElement("span");
            category.className = `task-badge category-${String(task.category).toLowerCase()}`;
            category.textContent = task.category;
            meta.append(category);
        }
        if (task.priority) {
            const priority = document.createElement("span");
            priority.className = `task-badge priority-${String(task.priority).toLowerCase()}`;
            priority.textContent = `${task.priority} priority`;
            meta.append(priority);
        }
        if (task.dueDate) {
            const due = document.createElement("span");
            due.className = "task-badge";
            due.textContent = `Due ${formatDate(task.dueDate)}`;
            meta.append(due);
        }
        if (meta.childElementCount) content.append(meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const starButton = document.createElement("button");
        starButton.type = "button";
        starButton.className = `icon-button${task.starred ? " starred" : ""}`;
        starButton.setAttribute("aria-label", task.starred ? "Unstar task" : "Star task");
        starButton.setAttribute("aria-pressed", String(Boolean(task.starred)));
        starButton.title = task.starred ? "Unstar" : "Star";
        starButton.textContent = "★";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "icon-button";
        editButton.setAttribute("aria-label", "Edit task");
        editButton.title = "Edit";
        editButton.textContent = "✎";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "icon-button delete";
        deleteButton.setAttribute("aria-label", "Delete task");
        deleteButton.title = "Delete";
        deleteButton.textContent = "×";

        actions.append(starButton, editButton, deleteButton);
        row.append(checkButton, content, actions);
        li.append(row);

        checkButton.addEventListener("click", () => {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            saveTasks();
            renderTasks();
        });

        starButton.addEventListener("click", () => {
            task.starred = !task.starred;
            saveTasks();
            renderTasks();
        });
        editButton.addEventListener("click", () => startEditing(li, task, span));
        deleteButton.addEventListener("click", () => {
            tasks = tasks.filter(existingTask => existingTask.id !== task.id);
            saveTasks();
            renderTasks();
        });

        todoList.appendChild(li);
    }

    function startEditing(li, task, originalSpan) {
        const input = document.createElement("input");
        input.className = "edit-input";
        input.value = task.text;
        input.maxLength = 200;
        input.setAttribute("aria-label", "Edit task description");

        const content = originalSpan.parentElement;
        content.replaceChild(input, originalSpan);
        li.querySelector(".task-actions").hidden = true;
        input.focus();
        input.select();

        let finished = false;
        const finishEditing = (save) => {
            if (finished) return;
            finished = true;
            const newText = input.value.trim();
            if (save && newText) {
                task.text = newText;
                saveTasks();
            }
            renderTasks();
        };

        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") finishEditing(true);
            if (event.key === "Escape") finishEditing(false);
        });
        input.addEventListener("blur", () => finishEditing(true));
    }

    function updateCounts() {
        const completed = tasks.filter(task => task.completed).length;
        const active = tasks.length - completed;
        document.getElementById("total-count").textContent = tasks.length;
        document.getElementById("active-count").textContent = active;
        document.getElementById("completed-count").textContent = completed;
        document.getElementById("nav-all").textContent = tasks.length;
        document.getElementById("nav-today").textContent = tasks.filter(task => task.dueDate === today).length;
        document.getElementById("nav-upcoming").textContent = tasks.filter(task => task.dueDate > today && !task.completed).length;
        document.getElementById("nav-completed").textContent = completed;

        const completedToday = tasks.filter(task => task.completed && task.completedAt && dateKey(new Date(task.completedAt)) === today).length;
        const todayTasks = tasks.filter(task => task.dueDate === today || (task.completedAt && dateKey(new Date(task.completedAt)) === today)).length;
        const percentage = todayTasks ? Math.round((completedToday / todayTasks) * 100) : 0;
        document.getElementById("progress-percent").textContent = `${percentage}%`;
        document.getElementById("progress-ring").style.setProperty("--progress", `${percentage}%`);
        document.getElementById("progress-ring").setAttribute("aria-label", `${percentage}% completed today`);
        document.getElementById("today-progress-copy").textContent = `${completedToday} ${completedToday === 1 ? "task" : "tasks"}`;
        document.getElementById("progress-description").textContent = todayTasks
            ? `${completedToday} of ${todayTasks} due today completed.`
            : "A little progress adds up.";

        renderWeeklyChart();
        document.getElementById("status-message").innerHTML = tasks.length === 0
            ? "Make space for what matters. Add a task to get started."
            : active === 0
                ? "<strong>Everything is complete.</strong> Take a moment to enjoy the progress."
                : `<strong>${active} ${active === 1 ? "task" : "tasks"} left.</strong> Keep your focus on one thing at a time.`;
    }

    function renderWeeklyChart() {
        const chart = document.getElementById("weekly-chart");
        chart.replaceChildren();
        const days = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
            const day = new Date();
            day.setHours(0, 0, 0, 0);
            day.setDate(day.getDate() - offset);
            const key = dateKey(day);
            const count = tasks.filter(task => task.completedAt && dateKey(new Date(task.completedAt)) === key).length;
            days.push({ date: day, key, count });
        }
        const maxCount = Math.max(1, ...days.map(day => day.count));
        days.forEach(({ date, count }) => {
            const item = document.createElement("div");
            item.className = "chart-day";
            const countLabel = document.createElement("span");
            countLabel.className = "chart-count";
            countLabel.textContent = count;
            const track = document.createElement("div");
            track.className = "chart-track";
            const bar = document.createElement("span");
            bar.className = "chart-bar";
            bar.style.height = `${Math.max(4, (count / maxCount) * 100)}%`;
            bar.setAttribute("aria-hidden", "true");
            track.append(bar);
            const label = document.createElement("span");
            label.className = "chart-label";
            label.textContent = new Intl.DateTimeFormat("en", { weekday: "short" }).format(date);
            item.append(countLabel, track, label);
            chart.append(item);
        });
        document.getElementById("weekly-chart-description").textContent = days
            .map(({ date, count }) => `${new Intl.DateTimeFormat("en", { weekday: "long" }).format(date)}: ${count} completed`)
            .join("; ");
    }

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter;
            filterButtons.forEach(item => {
                const isActive = item === button;
                item.classList.toggle("active", isActive);
                item.setAttribute("aria-pressed", String(isActive));
            });
            renderTasks();
        });
    });

    viewButtons.forEach((button) => {
        button.addEventListener("click", () => {
            currentView = button.dataset.view;
            currentCategory = null;
            currentFilter = "all";
            setActiveStatusFilter("all");
            categoryButtons.forEach(item => {
                item.classList.remove("active");
                item.setAttribute("aria-pressed", "false");
            });
            viewButtons.forEach(item => {
                const isActive = item === button;
                item.classList.toggle("active", isActive);
                item.setAttribute("aria-current", isActive ? "page" : "false");
            });
            updateListTitle();
            renderTasks();
        });
    });

    categoryButtons.forEach((button) => {
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
            currentCategory = currentCategory === button.dataset.category ? null : button.dataset.category;
            currentView = "all";
            viewButtons.forEach(item => {
                const isActive = item.dataset.view === "all" && !currentCategory;
                item.classList.toggle("active", isActive);
                item.setAttribute("aria-current", isActive ? "page" : "false");
            });
            categoryButtons.forEach(item => {
                const isActive = item.dataset.category === currentCategory;
                item.classList.toggle("active", isActive);
                item.setAttribute("aria-pressed", String(isActive));
            });
            updateListTitle();
            renderTasks();
        });
    });

    function setActiveStatusFilter(filter) {
        filterButtons.forEach(button => {
            const isActive = button.dataset.filter === filter;
            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });
    }

    function updateListTitle() {
        const title = currentCategory || ({
            all: "All Tasks",
            today: "Today",
            upcoming: "Upcoming",
            completed: "Completed"
        })[currentView];
        document.getElementById("list-title").textContent = title;
    }

    clearCompletedButton.addEventListener("click", () => {
        if (!tasks.some(task => task.completed)) return;
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        renderTasks();
    });

    function saveTasks() {
        localStorage.setItem("tasks", JSON.stringify(tasks));
    }

    function loadTasks() {
        try {
            const storedTasks = JSON.parse(localStorage.getItem("tasks"));
            if (!Array.isArray(storedTasks)) return [];
            return storedTasks.filter(task => task && typeof task === "object" && typeof task.text === "string")
                .map(task => ({ ...task, completed: Boolean(task.completed) }));
        } catch {
            return [];
        }
    }

    function dateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    }

    function formatDate(key) {
        const [year, month, day] = key.split("-").map(Number);
        return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
    }

    shareButton.addEventListener("click", () => {
        copyStatus.textContent = "";
        const savedDetails = loadSubmissionDetails();
        document.getElementById("student-name").value = savedDetails.studentName || "";
        document.getElementById("instructor-email").value = savedDetails.instructorEmail || "";
        document.getElementById("course-name").value = savedDetails.courseName || "";
        document.getElementById("assignment-name").value = savedDetails.assignmentName || "";
        shareDialog.showModal();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && shareDialog.open) {
            event.preventDefault();
            shareDialog.close();
        }
    });

    shareForm.addEventListener("submit", (event) => {
        event.preventDefault();
        window.location.href = `mailto:${getInstructorEmail()}?subject=${encodeURIComponent(getEmailSubject())}&body=${encodeURIComponent(getSubmissionMessage())}`;
        shareDialog.close();
    });

    copySummaryButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(getSubmissionMessage());
            copyStatus.textContent = "Submission message copied.";
        } catch {
            copyStatus.textContent = "Copy unavailable. Use Open email instead.";
        }
    });

    ["student-name", "instructor-email", "course-name", "assignment-name"].forEach((id) => {
        document.getElementById(id).addEventListener("input", saveSubmissionDetails);
    });

    function loadSubmissionDetails() {
        try {
            return JSON.parse(localStorage.getItem("submissionDetails") || "{}");
        } catch {
            return {};
        }
    }

    function saveSubmissionDetails() {
        localStorage.setItem("submissionDetails", JSON.stringify({
            studentName: document.getElementById("student-name").value.trim(),
            instructorEmail: document.getElementById("instructor-email").value.trim(),
            courseName: document.getElementById("course-name").value.trim(),
            assignmentName: document.getElementById("assignment-name").value.trim()
        }));
    }

    function getInstructorEmail() {
        return document.getElementById("instructor-email").value.trim();
    }

    function getEmailSubject() {
        const assignment = document.getElementById("assignment-name").value.trim();
        const course = document.getElementById("course-name").value.trim();
        return [assignment || "To-Do App Submission", course].filter(Boolean).join(" - ");
    }

    function getSubmissionMessage() {
        const studentName = document.getElementById("student-name").value.trim() || "[Student Name]";
        const course = document.getElementById("course-name").value.trim() || "[Course Name]";
        const assignment = document.getElementById("assignment-name").value.trim() || "[Assignment Title]";
        return `Dear Instructor,\n\nPlease find my ${assignment} submission for ${course}.\n\nProject: Taskly - A dark, responsive To-Do workspace\n\nThe application allows users to add, edit, complete, filter, star, search, and delete tasks. It includes due dates, categories, priorities, task counts, local storage persistence, a weekly progress chart, and a clear-completed action.\n\nStudent: ${studentName}\n\nThank you.\n\nRegards,\n${studentName}`;
    }
});
