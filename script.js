document.addEventListener("DOMContentLoaded", () => {
    const taskInput = document.getElementById("taskinput");
    const taskForm = document.getElementById("task-form");
    const todoList = document.getElementById("todo-list");
    const emptyState = document.getElementById("empty-state");
    const filterButtons = document.querySelectorAll(".filter-button");
    const clearCompletedButton = document.getElementById("clear-completed");
    const shareButton = document.getElementById("share-button");
    const shareDialog = document.getElementById("share-dialog");
    const shareForm = document.getElementById("share-form");
    const copySummaryButton = document.getElementById("copy-summary");
    const copyStatus = document.getElementById("copy-status");

    let tasks = loadTasks();
    let currentFilter = "all";

    document.getElementById("today-label").textContent = new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric"
    }).format(new Date());

    renderTasks();

    function addTask() {
        const taskText = taskInput.value.trim();
        if (!taskText) {
            taskInput.focus();
            return;
        }

        const newTask = {
            id: Date.now(),
            text: taskText,
            completed: false
        };
        tasks.push(newTask);
        saveTasks();
        taskInput.value = "";
        taskInput.focus();
        renderTasks();
    }

    taskForm.addEventListener("submit", (event) => {
        event.preventDefault();
        addTask();
    });

    function renderTasks() {
        todoList.replaceChildren();
        const visibleTasks = tasks.filter((task) => {
            if (currentFilter === "active") return !task.completed;
            if (currentFilter === "completed") return task.completed;
            return true;
        });

        visibleTasks.forEach(renderTask);

        const isEmpty = visibleTasks.length === 0;
        emptyState.classList.toggle("visible", isEmpty);
        emptyState.textContent = tasks.length === 0
            ? "No tasks yet. Add your first task above."
            : "No tasks in this view.";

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

        const span = document.createElement("span");
        span.className = "task-text";
        span.textContent = task.text;

        const actions = document.createElement("div");
        actions.className = "task-actions";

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

        actions.append(editButton, deleteButton);
        row.append(checkButton, span, actions);
        li.append(row);

        checkButton.addEventListener("click", () => {
            task.completed = !task.completed;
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
        const row = li.querySelector(".task-row");
        const input = document.createElement("input");
        input.className = "edit-input";
        input.value = task.text;
        input.maxLength = 200;
        input.setAttribute("aria-label", "Edit task description");

        row.replaceChild(input, originalSpan);
        row.querySelector(".task-actions").hidden = true;
        input.focus();
        input.select();

        const finishEditing = (save) => {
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
        input.addEventListener("blur", () => finishEditing(true), { once: true });
    }

    function updateCounts() {
        const completed = tasks.filter(task => task.completed).length;
        document.getElementById("total-count").textContent = tasks.length;
        document.getElementById("active-count").textContent = tasks.length - completed;
        document.getElementById("completed-count").textContent = completed;
    }

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter;
            filterButtons.forEach(item => item.classList.toggle("active", item === button));
            renderTasks();
        });
    });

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
            return Array.isArray(storedTasks) ? storedTasks : [];
        } catch {
            return [];
        }
    }

    shareButton.addEventListener("click", () => {
        copyStatus.textContent = "";
        const savedDetails = JSON.parse(localStorage.getItem("submissionDetails") || "{}");
        document.getElementById("student-name").value = savedDetails.studentName || "";
        document.getElementById("instructor-email").value = savedDetails.instructorEmail || "";
        document.getElementById("course-name").value = savedDetails.courseName || "";
        document.getElementById("assignment-name").value = savedDetails.assignmentName || "";
        shareDialog.showModal();
    });

    shareForm.addEventListener("submit", (event) => {
        event.preventDefault();
        window.location.href = `mailto:${getInstructorEmail()}?subject=${encodeURIComponent(getEmailSubject())}&body=${encodeURIComponent(getSubmissionMessage())}`;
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
        return `Dear Instructor,\n\nPlease find my ${assignment} submission for ${course}.\n\nProject: Taskly - A polished To-Do application\n\nThe application allows users to add, edit, complete, filter, and delete tasks. It includes task counts, local storage persistence, a responsive interface, and a clear-completed action.\n\nStudent: ${studentName}\n\nThank you.\n\nRegards,\n${studentName}`;
    }
});

