
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  // Edit task states
  const [editingId, setEditingId] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");

  const navigate = useNavigate();

  // Fetch all tasks
  const fetchTasks = async () => {
    try {
      const response = await API.get("/tasks");
      setTasks(response.data);
    } catch (err) {
      localStorage.removeItem("token");
      navigate("/");
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Add task
  const addTask = async (e) => {
    e.preventDefault();

    if (!title.trim()) return;

    try {
      await API.post("/tasks", {
        title: title.trim(),
      });

      setTitle("");
      setError("");
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to add task.");
    }
  };

  // Complete or undo task
  const toggleTask = async (task) => {
    try {
      await API.put(`/tasks/${task._id}`, {
        completed: !task.completed,
      });

      fetchTasks();
    } catch (err) {
      setError("Unable to update task.");
    }
  };

  // Start editing
  const startEdit = (task) => {
    setEditingId(task._id);
    setEditedTitle(task.title);
    setError("");
  };

  // Save edited task
  const saveEdit = async (id) => {
    if (!editedTitle.trim()) {
      setError("Task title cannot be empty.");
      return;
    }

    try {
      await API.put(`/tasks/${id}`, {
        title: editedTitle.trim(),
      });

      setEditingId(null);
      setEditedTitle("");
      setError("");

      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to edit task.");
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditedTitle("");
    setError("");
  };

  // Delete task
  const deleteTask = async (id) => {
    try {
      await API.delete(`/tasks/${id}`);
      setError("");
      fetchTasks();
    } catch (err) {
      setError("Unable to delete task.");
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <div className="dashboard">

      <header className="dashboard-header">
        <h1>TaskFlow</h1>
        <button onClick={logout}>Logout</button>
      </header>

      <main className="dashboard-content">

        <h2>My Tasks</h2>
        <p>Organize your day and stay productive.</p>

        {error && (
          <p className="error-message">{error}</p>
        )}

        {/* Add Task Form */}
        <form onSubmit={addTask} className="task-form">

          <input
            type="text"
            placeholder="Enter a new task..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <button type="submit">Add Task</button>

        </form>

        {/* Task List */}
        <div className="task-list">

          {tasks.length === 0 ? (
            <p>No tasks yet. Add your first task!</p>
          ) : (

            tasks.map((task) => (

              <div className="task-item" key={task._id}>

                {/* Edit Mode */}
                {editingId === task._id ? (

                  <>
                    <input
                      type="text"
                      value={editedTitle}
                      onChange={(e) =>
                        setEditedTitle(e.target.value)
                      }
                      autoFocus
                    />

                    <div>
                      <button
                        onClick={() => saveEdit(task._id)}
                      >
                        Save
                      </button>

                      <button onClick={cancelEdit}>
                        Cancel
                      </button>
                    </div>
                  </>

                ) : (

                  <>
                    {/* Task Title */}
                    <span
                      className={
                        task.completed ? "completed" : ""
                      }
                    >
                      {task.title}
                    </span>

                    {/* Task Actions */}
                    <div>

                      <button
                        onClick={() => startEdit(task)}
                        disabled={task.completed}
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => toggleTask(task)}
                      >
                        {task.completed ? "Undo" : "Complete"}
                      </button>

                      <button
                        onClick={() => deleteTask(task._id)}
                      >
                        Delete
                      </button>

                    </div>
                  </>

                )}

              </div>

            ))

          )}

        </div>

      </main>
    </div>
  );
}

export default Dashboard;
