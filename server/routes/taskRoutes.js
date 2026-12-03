
const express = require("express");
const router = express.Router();

const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

// Protect all task routes
router.use(authMiddleware);

// GET all tasks for logged-in user
router.get("/", async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user.id });
        res.json(tasks);
    } catch (error) {
        res.status(500).json({
            message: "Error fetching tasks",
            error: error.message
        });
    }
});

// CREATE a new task
router.post("/", async (req, res) => {
    try {
        const task = await Task.create({
            ...req.body,
            user: req.user.id
        });

        res.status(201).json(task);
    } catch (error) {
        res.status(400).json({
            message: "Error creating task",
            error: error.message
        });
    }
});

// UPDATE a task
router.put("/:id", async (req, res) => {
    try {
        const updatedTask = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.json(updatedTask);

    } catch (error) {
        res.status(400).json({
            message: "Error updating task",
            error: error.message
        });
    }
});

// DELETE a task
router.delete("/:id", async (req, res) => {
    try {
        const deletedTask = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!deletedTask) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting task",
            error: error.message
        });
    }
});

module.exports = router;
