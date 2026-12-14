document.addEventListener("DOMContentLoaded", () => {
    const taskInput = document.getElementById("taskinput");
    const addTaskButton = document.getElementById("addtaskbutton");
    const todoList = document.getElementById("todo-list");

    let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

    tasks.forEach(task => rendertask(task));

    function addTask() {
        const taskText = taskInput.value.trim();
        if (taskText === "") return;

        const newTask = {
            id: Date.now(),
            text: taskText,
            completed: false
        };
        tasks.push(newTask);
        savetask();
        rendertask(newTask);
        taskInput.value = "";
        taskInput.focus();
    }

    addTaskButton.addEventListener("click", addTask);

    taskInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") addTask();
    });

    function rendertask(task) {
        const li = document.createElement("li");
        li.setAttribute("data-id", task.id);
        if (task.completed) li.classList.add("completed");

        const span = document.createElement("span");
        span.textContent = task.text;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        li.append(span, deleteButton);

        li.addEventListener("click", (event) => {
            if (event.target === deleteButton) return;
            task.completed = !task.completed;
            li.classList.toggle("completed", task.completed);
            savetask();
        });

        deleteButton.addEventListener("click", (event) => {
            event.stopPropagation();
            tasks = tasks.filter(existingTask => existingTask.id !== task.id);
            savetask();
            li.remove();
        });

        todoList.appendChild(li);
    }

    function savetask() {
        localStorage.setItem("tasks", JSON.stringify(tasks));
    }
});
