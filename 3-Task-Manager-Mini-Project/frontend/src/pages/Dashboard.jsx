
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [activePage, setActivePage] = useState("Overview");
  const [tasks, setTasks] = useState([]);

  const [analytics, setAnalytics] = useState({
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    expiredTasks: 0,
    completionPercentage: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("newest");

  const emptyForm = {
    title: "",
    description: "",
    priority: "Medium",
    dueDate: ""
  };

  const [formData, setFormData] = useState(emptyForm);
  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      if (sort) params.sort = sort;

      const response = await API.get("/tasks", { params });
      setTasks(response.data);

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, dateFrom, dateTo, sort]);

  // Fetch analytics
  const fetchAnalytics = async () => {
    try {
      const response = await API.get("/tasks/analytics/summary");
      setAnalytics(response.data);
    } catch (err) {
      console.error("Analytics error:", err);
    }
  };

  // Initial loading
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
      return;
    }

    fetchTasks();
    fetchAnalytics();
  }, [navigate, fetchTasks]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Reset form
  const resetForm = () => {
    setFormData({ ...emptyForm });
    setEditingTask(null);
  };

  // Create or update task
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!formData.title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    try {
      setSaving(true);

      const taskData = {
        ...formData,
        title: formData.title.trim(),
        dueDate: formData.dueDate || null
      };

      if (editingTask) {
        await API.put(`/tasks/${editingTask._id}`, taskData);
        setMessage("Task updated successfully!");
      } else {
        await API.post("/tasks", taskData);
        setMessage("Task created successfully!");
      }

      resetForm();
      setActivePage("My Tasks");

      await fetchTasks();
      await fetchAnalytics();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save task."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit task
  const handleEdit = (task) => {
    if (task.isExpired) {
      setError("Expired tasks cannot be edited.");
      return;
    }

    setEditingTask(task);

    setFormData({
      title: task.title,
      description: task.description || "",
      priority: task.priority || "Medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : ""
    });

    setError("");
    setMessage("");
    setActivePage("Create Task");
  };

  // Delete task
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/tasks/${id}`);
      setMessage("Task deleted successfully!");

      await fetchTasks();
      await fetchAnalytics();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete task."
      );
    }
  };

  // Complete task
  const handleComplete = async (id) => {
    try {
      await API.patch(`/tasks/${id}/complete`);

      setMessage("Task completed successfully!");

      await fetchTasks();
      await fetchAnalytics();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to complete task."
      );
    }
  };

  // Undo completed task
  const handleUndo = async (id) => {
    try {
      await API.patch(`/tasks/${id}/undo`);

      setMessage("Task moved back to Pending!");

      await fetchTasks();
      await fetchAnalytics();

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to undo task."
      );
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "No due date";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  // Navigation
  const navigation = [
    { name: "Overview", icon: "◫" },
    { name: "My Tasks", icon: "▤" },
    { name: "Create Task", icon: "+" },
    { name: "Analytics", icon: "▥" }
  ];

  // Task card
  const TaskCard = ({ task }) => (
    <div className={`task-card ${task.isExpired ? "expired-task" : ""}`}>
      <div className="task-card-top">
        <div>
          <h3>{task.title}</h3>
          <p>{task.description || "No description added."}</p>
        </div>

        <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
          {task.priority || "Medium"}
        </span>
      </div>

      <div className="task-card-details">
        <span>Due: {formatDate(task.dueDate)}</span>

        <span
          className={`status-badge ${
            task.isExpired
              ? "expired"
              : task.status?.toLowerCase().replace(" ", "-")
          }`}
        >
          {task.isExpired ? "Expired" : task.status}
        </span>
      </div>

      <div className="task-actions">
        {task.status === "Completed" ? (
          <button
            className="undo-button"
            onClick={() => handleUndo(task._id)}
          >
            Undo
          </button>
        ) : !task.isExpired ? (
          <>
            <button
              className="complete-button"
              onClick={() => handleComplete(task._id)}
            >
              Complete
            </button>

            <button
              className="edit-button"
              onClick={() => handleEdit(task)}
            >
              Edit
            </button>
          </>
        ) : (
          <span className="expired-note">
            Editing and completion disabled
          </span>
        )}

        <button
          className="delete-button"
          onClick={() => handleDelete(task._id)}
        >
          Delete
        </button>
      </div>
    </div>
  );

  // Overview page
  const Overview = () => (
    <>
      <div className="welcome-section">
        <div>
          <h1>Good day, {user.name || "User"}!</h1>
          <p>Here's your task progress at a glance.</p>
        </div>
      </div>

      <div className="stats-container">
        <div className="stat-card">
          <span>Total Tasks</span>
          <h2>{analytics.totalTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Pending</span>
          <h2>{analytics.pendingTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Completed</span>
          <h2>{analytics.completedTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Expired</span>
          <h2>{analytics.expiredTasks}</h2>
        </div>
      </div>

      <div className="progress-section">
        <h2>Overall Progress</h2>

        <div className="progress-info">
          <span>Task Completion</span>
          <strong>{analytics.completionPercentage}%</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${analytics.completionPercentage}%`
            }}
          />
        </div>
      </div>

      <div className="section-heading">
        <h2>Recent Tasks</h2>

        <button onClick={() => setActivePage("My Tasks")}>
          View All
        </button>
      </div>

      <div className="tasks-list">
        {tasks.length === 0 ? (
          <p className="empty-state">No tasks available yet.</p>
        ) : (
          tasks.slice(0, 3).map((task) => (
            <TaskCard key={task._id} task={task} />
          ))
        )}
      </div>
    </>
  );

  // My Tasks page
  const MyTasks = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>My Tasks</h1>
          <p>Manage and organize all your tasks.</p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setActivePage("Create Task");
          }}
        >
          + Add New Task
        </button>
      </div>

      <div className="filter-section">
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Expired">Expired</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          title="Due date from"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          title="Due date to"
        />

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="dueDate">Due Date</option>
          <option value="priority-high">High Priority First</option>
          <option value="priority-low">Low Priority First</option>
        </select>

        <button
          className="clear-filter-button"
          onClick={() => {
            setSearch("");
            setStatusFilter("");
            setPriorityFilter("");
            setDateFrom("");
            setDateTo("");
            setSort("newest");
          }}
        >
          Clear Filters
        </button>
      </div>

      <div className="tasks-list">
        {loading ? (
          <p className="empty-state">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="empty-state">No matching tasks found.</p>
        ) : (
          tasks.map((task) => (
            <TaskCard key={task._id} task={task} />
          ))
        )}
      </div>
    </>
  );

  // Create Task page
  const CreateTask = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>{editingTask ? "Edit Task" : "Create New Task"}</h1>
          <p>
            {editingTask
              ? "Update your task details."
              : "Add a new task to your workspace."}
          </p>
        </div>
      </div>

      <form className="task-form" onSubmit={handleSubmit}>
        <label>Task Title</label>

        <input
          type="text"
          name="title"
          placeholder="Enter task title"
          value={formData.title}
          onChange={handleChange}
          required
        />

        <label>Description</label>

        <textarea
          name="description"
          placeholder="Enter task description"
          value={formData.description}
          onChange={handleChange}
          rows="4"
        />

        <label>Priority</label>

        <select
          name="priority"
          value={formData.priority}
          onChange={handleChange}
        >
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <label>Due Date</label>

        <input
          type="date"
          name="dueDate"
          value={formData.dueDate}
          onChange={handleChange}
        />

        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingTask
                ? "Update Task"
                : "Create Task"}
          </button>

          <button
            type="button"
            className="cancel-button"
            onClick={() => {
              resetForm();
              setActivePage("My Tasks");
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </>
  );

  // Analytics page
  const Analytics = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Task Analytics</h1>
          <p>Track your productivity and task performance.</p>
        </div>
      </div>

      <div className="stats-container">
        <div className="stat-card">
          <span>Total Tasks</span>
          <h2>{analytics.totalTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Pending</span>
          <h2>{analytics.pendingTasks}</h2>
        </div>

        <div className="stat-card">
          <span>In Progress</span>
          <h2>{analytics.inProgressTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Completed</span>
          <h2>{analytics.completedTasks}</h2>
        </div>

        <div className="stat-card">
          <span>Expired</span>
          <h2>{analytics.expiredTasks}</h2>
        </div>
      </div>

      <div className="progress-section">
        <h2>Completion Overview</h2>

        <div className="progress-info">
          <span>Overall Completion</span>
          <strong>{analytics.completionPercentage}%</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${analytics.completionPercentage}%`
            }}
          />
        </div>
      </div>

      <div className="tasks-list">
        <h2>All Tasks</h2>

        {tasks.map((task) => (
          <TaskCard key={task._id} task={task} />
        ))}
      </div>
    </>
  );

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand">
          <h2>TaskFlow</h2>
          <p>Plan. Focus. Achieve.</p>
        </div>

        <div className="sidebar-menu">
          <span className="sidebar-label">MENU</span>

          {navigation.map((item) => (
            <button
              key={item.name}
              className={
                activePage === item.name
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => {
                setError("");
                setMessage("");

                if (item.name === "Create Task") {
                  resetForm();
                }

                setActivePage(item.name);
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="profile-info">
            <div className="profile-avatar">
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user.name || "User"}</strong>
              <span>{user.email || ""}</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <span>Workspace / {activePage}</span>

          <span>
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric"
            })}
          </span>
        </header>

        <div className="dashboard-content">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {message && (
            <div className="success-message">
              {message}
            </div>
          )}

          {/* Call page functions directly to preserve input focus */}
          {activePage === "Overview" && Overview()}
          {activePage === "My Tasks" && MyTasks()}
          {activePage === "Create Task" && CreateTask()}
          {activePage === "Analytics" && Analytics()}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
