
const express = require("express");
const router = express.Router();

const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

// Get logged-in user's ID
const getUserId = (req) => {
  return req.user.id || req.user.userId || req.user._id;
};

// Check whether a task is expired
const isTaskExpired = (task) => {
  if (!task.dueDate || task.status === "Completed") {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(task.dueDate);
  dueDate.setHours(0, 0, 0, 0);

  return dueDate < today;
};

// Escape special characters in search text
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Apply authentication to all routes
router.use(authMiddleware);


// ==========================================
// 1. GET ALL TASKS - SEARCH, FILTER & SORT
// ==========================================

router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);

    const {
      search,
      status,
      priority,
      dateFrom,
      dateTo,
      sort
    } = req.query;

    const query = { user: userId };

    // Search by title or description
    if (search && search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(search.trim()),
        "i"
      );

      query.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
    }

    // Filter by priority
    if (priority && ["Low", "Medium", "High"].includes(priority)) {
      query.priority = priority;
    }

    // Filter by date
    if (dateFrom || dateTo) {
      query.dueDate = {};

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        query.dueDate.$gte = from;
      }

      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        query.dueDate.$lte = to;
      }
    }

    let tasks = await Task.find(query);

    // Calculate expiry
    tasks = tasks.map((task) => ({
      ...task.toObject(),
      isExpired: isTaskExpired(task)
    }));

    // Filter by status
    if (status === "Expired") {
      tasks = tasks.filter((task) => task.isExpired);
    } else if (
      status &&
      ["Pending", "In Progress", "Completed"].includes(status)
    ) {
      tasks = tasks.filter((task) => task.status === status);
    }

    // Sort tasks
    if (sort === "oldest") {
      tasks.sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
    } else if (sort === "dueDate") {
      tasks.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;

        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    } else if (sort === "priority-high") {
      const order = { High: 3, Medium: 2, Low: 1 };

      tasks.sort(
        (a, b) => order[b.priority] - order[a.priority]
      );
    } else if (sort === "priority-low") {
      const order = { High: 3, Medium: 2, Low: 1 };

      tasks.sort(
        (a, b) => order[a.priority] - order[b.priority]
      );
    } else {
      tasks.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    res.status(200).json(tasks);

  } catch (error) {
    console.error("Get Tasks Error:", error);

    res.status(500).json({
      message: "Unable to fetch tasks.",
      error: error.message
    });
  }
});


// ==========================================
// 2. CREATE NEW TASK
// ==========================================

router.post("/", async (req, res) => {
  try {
    const {
      title,
      description,
      status,
      priority,
      dueDate
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        message: "Task title is required."
      });
    }

    const task = new Task({
      title: title.trim(),
      description: description || "",
      status: status || "Pending",
      priority: priority || "Medium",
      dueDate: dueDate || null,
      user: getUserId(req)
    });

    await task.save();

    res.status(201).json({
      message: "Task created successfully!",
      task: {
        ...task.toObject(),
        isExpired: isTaskExpired(task)
      }
    });

  } catch (error) {
    console.error("Create Task Error:", error);

    res.status(400).json({
      message: error.message || "Unable to create task."
    });
  }
});


// ==========================================
// 3. UPDATE EXISTING TASK
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: getUserId(req)
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    if (isTaskExpired(task)) {
      return res.status(403).json({
        message: "Expired tasks cannot be edited."
      });
    }

    const {
      title,
      description,
      status,
      priority,
      dueDate
    } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          message: "Task title cannot be empty."
        });
      }

      task.title = title.trim();
    }

    if (description !== undefined) {
      task.description = description;
    }

    if (status !== undefined) {
      if (!["Pending", "In Progress", "Completed"].includes(status)) {
        return res.status(400).json({
          message: "Invalid task status."
        });
      }

      task.status = status;
    }

    if (priority !== undefined) {
      if (!["Low", "Medium", "High"].includes(priority)) {
        return res.status(400).json({
          message: "Invalid task priority."
        });
      }

      task.priority = priority;
    }

    if (dueDate !== undefined) {
      task.dueDate = dueDate || null;
    }

    await task.save();

    res.status(200).json({
      message: "Task updated successfully!",
      task: {
        ...task.toObject(),
        isExpired: isTaskExpired(task)
      }
    });

  } catch (error) {
    console.error("Update Task Error:", error);

    res.status(400).json({
      message: error.message || "Unable to update task."
    });
  }
});


// ==========================================
// 4. MARK TASK AS COMPLETED
// ==========================================

router.patch("/:id/complete", async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: getUserId(req)
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    if (isTaskExpired(task)) {
      return res.status(403).json({
        message: "Expired tasks cannot be completed."
      });
    }

    task.status = "Completed";

    await task.save();

    res.status(200).json({
      message: "Task marked as completed!",
      task
    });

  } catch (error) {
    console.error("Complete Task Error:", error);

    res.status(500).json({
      message: "Unable to complete task."
    });
  }
});


// ==========================================
// 5. UNDO COMPLETED TASK
// ==========================================

router.patch("/:id/undo", async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: getUserId(req)
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    if (task.status !== "Completed") {
      return res.status(400).json({
        message: "Only completed tasks can be undone."
      });
    }

    task.status = "Pending";

    await task.save();

    res.status(200).json({
      message: "Task completion undone successfully!",
      task,
      isExpired: isTaskExpired(task)
    });

  } catch (error) {
    console.error("Undo Task Error:", error);

    res.status(500).json({
      message: "Unable to undo task."
    });
  }
});


// ==========================================
// 6. DELETE TASK
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: getUserId(req)
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    res.status(200).json({
      message: "Task deleted successfully!"
    });

  } catch (error) {
    console.error("Delete Task Error:", error);

    res.status(500).json({
      message: "Unable to delete task."
    });
  }
});


// ==========================================
// 7. TASK ANALYTICS
// ==========================================

router.get("/analytics/summary", async (req, res) => {
  try {
    const tasks = await Task.find({
      user: getUserId(req)
    });

    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
      (task) => task.status === "Completed"
    ).length;

    const expiredTasks = tasks.filter(
      (task) => isTaskExpired(task)
    ).length;

    const pendingTasks = tasks.filter(
      (task) =>
        task.status === "Pending" &&
        !isTaskExpired(task)
    ).length;

    const inProgressTasks = tasks.filter(
      (task) =>
        task.status === "In Progress" &&
        !isTaskExpired(task)
    ).length;

    const completionPercentage =
      totalTasks === 0
        ? 0
        : Math.round(
            (completedTasks / totalTasks) * 100
          );

    res.status(200).json({
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      expiredTasks,
      completionPercentage
    });

  } catch (error) {
    console.error("Analytics Error:", error);

    res.status(500).json({
      message: "Unable to fetch task analytics."
    });
  }
});


module.exports = router;
