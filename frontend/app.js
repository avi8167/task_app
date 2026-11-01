
const API = "http://127.0.0.1:8000";

let token = localStorage.getItem("access_token");
let tasks = [];
let editingTaskId = null;

// API REQUEST FUNCTION
async function apiRequest(endpoint, method = "GET", body = null) {

    const headers = {};

    if (body !== null) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(API + endpoint, {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    });

    if (response.status === 204) return null;

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Something went wrong");
    }

    return data;
}

// TAB SWITCHING
document.getElementById("loginTab").onclick = () => {
    document.getElementById("loginForm").classList.remove("hidden");
    document.getElementById("registerForm").classList.add("hidden");

    document.getElementById("loginTab").classList.add("active");
    document.getElementById("registerTab").classList.remove("active");
};

document.getElementById("registerTab").onclick = () => {
    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("loginForm").classList.add("hidden");

    document.getElementById("registerTab").classList.add("active");
    document.getElementById("loginTab").classList.remove("active");
};

// LOGIN
document.getElementById("loginForm").addEventListener("submit", async (e) => {

    e.preventDefault();

    const formData = new FormData(e.target);

    const body = {
        username: formData.get("username"),
        password: formData.get("password")
    };

    try {

        const result = await apiRequest(
            "/user/login",
            "POST",
            body
        );

        // Expected response: { access_token: "..." }
        token = result.access_token || result.token;

        if (!token) {
            throw new Error("Access token missing in login response");
        }

        localStorage.setItem("access_token", token);

        await authenticateUser();

    } catch (error) {
        document.getElementById("authMessage").textContent = error.message;
    }
});

// REGISTER
document.getElementById("registerForm").addEventListener("submit", async (e) => {

    e.preventDefault();

    const formData = new FormData(e.target);

    const body = {
        name: formData.get("name"),
        username: formData.get("username"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        password: formData.get("password")
    };

    try {

        await apiRequest(
            "/user/register",
            "POST",
            body
        );

        alert("Registration successful. Please login.");

        document.getElementById("loginTab").click();

        e.target.reset();

    } catch (error) {
        document.getElementById("authMessage").textContent = error.message;
    }
});

// AUTHENTICATION CHECK
async function authenticateUser() {

    try {

        const user = await apiRequest("/user/is_auth");

        document.getElementById("authSection").classList.add("hidden");
        document.getElementById("dashboard").classList.remove("hidden");

        document.getElementById("logoutBtn").classList.remove("hidden");

        document.getElementById("welcomeText").textContent =
            `Welcome, ${user.name}`;

        await loadTasks();

    } catch (error) {

        logout();

        document.getElementById("authMessage").textContent =
            "Please login again.";

    }
}

// LOAD TASKS
async function loadTasks() {

    try {

        tasks = await apiRequest("/tasks/all_tasks");

        renderTasks();

    } catch (error) {
        alert(error.message);
    }
}

// CREATE / UPDATE TASK
document.getElementById("createTaskForm").addEventListener("submit", async (e) => {

    e.preventDefault();

    const formData = new FormData(e.target);

    const body = {
        title: formData.get("title"),
        description: formData.get("description"),
        is_completed: formData.has("is_completed")
    };

    try {

        if (editingTaskId !== null) {

            await apiRequest(
                `/tasks/update_task/${editingTaskId}`,
                "PUT",
                body
            );

            alert("Task updated successfully");

        } else {

            await apiRequest(
                "/tasks/create",
                "POST",
                body
            );

            alert("Task created successfully");
        }

        editingTaskId = null;

        e.target.reset();

        document.getElementById("formTitle").textContent = "Create New Task";
        document.getElementById("saveBtn").textContent = "Create Task";
        document.getElementById("cancelEdit").classList.add("hidden");

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
});

// DISPLAY TASKS
function renderTasks() {

    const taskList = document.getElementById("taskList");

    taskList.innerHTML = "";

    const search = document.getElementById("searchTask").value.toLowerCase();

    const filter = document.getElementById("filterTask").value;

    const filteredTasks = tasks.filter(task => {

        const matchesSearch = task.title.toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "completed" && task.is_completed) ||
            (filter === "pending" && !task.is_completed);

        return matchesSearch && matchesFilter;
    });

    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(task => task.is_completed).length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(task => !task.is_completed).length;

    filteredTasks.forEach(task => {

        const card = document.createElement("div");

        card.className = `task-card ${task.is_completed ? "completed" : ""}`;

        const info = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "";

        info.append(title, description);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.onclick = () => editTask(task);

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task.id);

        actions.append(editButton, deleteButton);

        card.append(info, actions);

        taskList.appendChild(card);
    });

    if (filteredTasks.length === 0) {
        taskList.textContent = "No tasks found.";
    }
}

// EDIT TASK
function editTask(task) {

    editingTaskId = task.id;

    const form = document.getElementById("createTaskForm");

    form.elements.title.value = task.title;
    form.elements.description.value = task.description || "";
    form.elements.is_completed.checked = task.is_completed;

    document.getElementById("formTitle").textContent = "Update Task";
    document.getElementById("saveBtn").textContent = "Update Task";
    document.getElementById("cancelEdit").classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// CANCEL EDIT
document.getElementById("cancelEdit").onclick = () => {

    editingTaskId = null;

    document.getElementById("createTaskForm").reset();

    document.getElementById("formTitle").textContent = "Create New Task";
    document.getElementById("saveBtn").textContent = "Create Task";
    document.getElementById("cancelEdit").classList.add("hidden");
};

// DELETE TASK
async function deleteTask(taskId) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {

        await apiRequest(
            `/tasks/delete_task/${taskId}`,
            "DELETE"
        );

        alert("Task deleted successfully");

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}

// SEARCH AND FILTER
document.getElementById("searchTask").addEventListener("input", renderTasks);

document.getElementById("filterTask").addEventListener("change", renderTasks);

// LOGOUT
function logout() {

    token = null;
    tasks = [];

    localStorage.removeItem("access_token");

    document.getElementById("dashboard").classList.add("hidden");
    document.getElementById("authSection").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.add("hidden");
}

document.getElementById("logoutBtn").onclick = logout;

// INITIALIZE APPLICATION
if (token) {
    authenticateUser();
}
